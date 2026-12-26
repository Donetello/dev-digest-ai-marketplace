// Static checks that `claude plugin validate` does not make. No dependencies, read-only.
//   node scripts/check-plugins.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED = ['README.md', 'CHANGELOG.md', 'COMPATIBILITY.md'];
const README_SECTIONS = ['What it does', 'Contents', 'Install', 'Usage', 'Requirements', 'Permissions and side effects', 'Limitations'];
const FORBIDDEN = [
  ['product-specific name', /@devdigest\/|\breviewer-core\b|\bdev-?digest\b(?!-ai-marketplace)/i],
  ['absolute path', /\b[A-Za-z]:[\\/]+(?:Users|Privates)\b|\/(?:Users|home)\/[a-z][\w.-]*\//],
  ['secret', /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{20,}|\bgh[opusr]_[A-Za-z0-9]{20,}|\bgithub_pat_\w{20,}|\bAKIA[0-9A-Z]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
// Lines that have to name the origin of the code, or that test the detection itself.
const EXEMPT = /(?:^|\/)(?:THIRD-PARTY-NOTICES\.md|CHANGELOG\.md|[^/]+\.test\.mjs)$/;

const problems = [];
const report = (file, text) => problems.push(`${relative(ROOT, file).replace(/\\/g, '/')}: ${text}`);
const read = (file) => readFileSync(file, 'utf8');
const readJson = (file) => { try { return JSON.parse(read(file)); } catch (e) { report(file, `unreadable JSON (${e.message})`); return null; } };
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (['node_modules', 'results'].includes(e.name) ? [] : files(join(dir, e.name))) : [join(dir, e.name)]);
const folders = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : []);
const frontmatter = (file) => read(file).match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
const field = (fm, key) => fm.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim().replace(/^["']|["']$/g, '');

const marketplace = readJson(join(ROOT, '.claude-plugin/marketplace.json')) ?? { plugins: [] };
const plugins = new Map();
for (const entry of marketplace.plugins) {
  const dir = resolve(ROOT, entry.source);
  const manifest = join(dir, '.claude-plugin/plugin.json');
  if (!existsSync(manifest)) { report(manifest, `missing, but "${entry.name}" is listed in marketplace.json`); continue; }
  const json = readJson(manifest);
  if (!json) continue;
  if (json.name !== entry.name) report(manifest, `name "${json.name}" does not match the marketplace entry "${entry.name}"`);
  if (entry.version) report(join(ROOT, '.claude-plugin/marketplace.json'), `"${entry.name}" repeats version; plugin.json is the only place for it`);
  plugins.set(json.name, { dir, manifest, json });
}
for (const name of folders(join(ROOT, 'plugins'))) if (!plugins.has(name)) report(join(ROOT, 'plugins', name), 'not listed in marketplace.json');

// Components and what they are called from outside.
const components = new Set();
for (const [name, { dir }] of plugins) {
  for (const skill of folders(join(dir, 'skills'))) {
    const file = join(dir, 'skills', skill, 'SKILL.md');
    if (!existsSync(file)) { report(file, 'missing'); continue; }
    const fm = frontmatter(file);
    if (field(fm, 'name') !== skill) report(file, `name "${field(fm, 'name')}" does not match the folder`);
    if (!field(fm, 'description')) report(file, 'no description');
    components.add(`${name}:${skill}`);
  }
  const agents = join(dir, 'agents');
  for (const f of existsSync(agents) ? readdirSync(agents).filter((x) => x.endsWith('.md')) : []) {
    const fm = frontmatter(join(agents, f));
    if (`${field(fm, 'name')}.md` !== f) report(join(agents, f), `name "${field(fm, 'name')}" does not match the file`);
    for (const key of ['hooks', 'mcpServers', 'permissionMode']) {
      if (new RegExp(`^${key}:`, 'm').test(fm)) report(join(agents, f), `"${key}" is ignored in plugin agents; use the plugin's hooks/ or drop it`);
    }
    if (!field(fm, 'tools')) report(join(agents, f), 'no "tools": the agent would inherit every tool');
    components.add(`${name}:${field(fm, 'name')}`);
  }
}

const major = (v) => v.split('.')[0];
for (const [name, { dir, manifest, json }] of plugins) {
  if (!/^\d+\.\d+\.\d+$/.test(json.version ?? '')) report(manifest, `version "${json.version}" is not MAJOR.MINOR.PATCH`);
  for (const f of REQUIRED) if (!existsSync(join(dir, f))) report(join(dir, f), 'missing');
  if (existsSync(join(dir, 'CHANGELOG.md')) && !read(join(dir, 'CHANGELOG.md')).includes(`## [${json.version}]`)) report(join(dir, 'CHANGELOG.md'), `no section for ${json.version}`);
  if (existsSync(join(dir, 'README.md'))) {
    for (const s of README_SECTIONS) if (!new RegExp(`^## ${s}\\s*$`, 'm').test(read(join(dir, 'README.md')))) report(join(dir, 'README.md'), `no section "## ${s}"`);
  }
  const deps = new Map((json.dependencies ?? []).map((d) => [d.name, d.version]));
  for (const [dep, range] of deps) {
    const target = plugins.get(dep);
    if (!target) report(manifest, `dependency "${dep}" is not in this marketplace`);
    else if (!range?.startsWith('^') || major(range.slice(1)) !== major(target.json.version)) report(manifest, `dependency "${dep}" ${range} does not fit its current ${target.json.version}`);
  }
  const visit = (n, path) => {
    if (path.includes(n)) { report(manifest, `dependency cycle: ${[...path, n].join(' -> ')}`); return; }
    for (const d of plugins.get(n)?.json.dependencies ?? []) visit(d.name, [...path, n]);
  };
  visit(name, []);

  for (const file of files(dir)) {
    if (/\.(?:png|jpe?g|gif|webp|ico)$/i.test(file)) continue;
    const text = read(file);
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    text.split(/\r?\n/).forEach((line, i) => {
      if (EXEMPT.test(rel)) return;
      for (const [what, re] of FORBIDDEN) if (re.test(line)) report(file, `line ${i + 1}: ${what}: ${line.trim().slice(0, 100)}`);
    });
    // Every plugin:component that is mentioned exists and comes from this plugin or a declared dependency.
    for (const [ref, owner] of text.matchAll(new RegExp(`\\b(${[...plugins.keys()].join('|')}):[a-z][a-z0-9-]*`, 'g'))) {
      if (!components.has(ref)) report(file, `"${ref}" does not exist`);
      else if (owner !== name && !deps.has(owner) && !/README\.md$/.test(file)) report(file, `"${ref}" is used, but "${owner}" is not a dependency of "${name}"`);
    }
    if (file.endsWith('.md')) {
      const prose = text.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
      for (const [, link] of prose.matchAll(/\]\((?!https?:|mailto:|#)([^)\s#]+)(?:#[^)]*)?\)/g)) {
        if (!existsSync(resolve(dirname(file), decodeURIComponent(link)))) report(file, `broken link: ${link}`);
      }
    }
  }
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`OK: ${plugins.size} plugins, ${components.size} components`);
