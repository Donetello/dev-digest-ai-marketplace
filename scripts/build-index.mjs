// Builds the data of the catalog site from the repository. No dependencies, no network. See docs/SITE-SPEC.md.
//   node scripts/build-index.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCUMENTS = { readme: 'README.md', changelog: 'CHANGELOG.md', compatibility: 'COMPATIBILITY.md' };
const VERSION = /^\d+\.\d+\.\d+$/;

/** Splits a markdown file into its frontmatter fields (one-line and block scalars) and its text. */
export function parseFrontmatter(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return { fields: {}, body: text };
  const fields = {};
  const lines = match[1].split('\n');
  for (let i = 0; i < lines.length; i++) {
    const [, key, raw] = lines[i].match(/^([A-Za-z][\w-]*):(?:\s+(.*))?$/) ?? [];
    if (!key) continue;
    let value = (raw ?? '').trim();
    const nested = [];
    while (i + 1 < lines.length && /^(\s|- )/.test(lines[i + 1])) nested.push(lines[++i].trim());
    if (/^[>|][+-]?$/.test(value)) value = nested.join(value[0] === '|' ? '\n' : ' ').trim();
    else if (value === '' && nested.every((l) => l.startsWith('- '))) value = nested.map((l) => l.slice(2)).join(', ');
    else if (nested.length) value = [value, ...nested].join(' ');
    if (/^".*"$/s.test(value)) value = JSON.parse(value);
    else if (/^'.*'$/s.test(value)) value = value.slice(1, -1).replace(/''/g, "'");
    fields[key] = value;
  }
  return { fields, body: text.slice(match[0].length).trimStart() };
}

/** Relative links would point into the site: make them point at the file on GitHub. Code is left alone. */
export function rewriteLinks(markdown, fromFile, { repo, commit, isDirectory = () => false }) {
  const absolute = (link) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(link)) return link;
    const [path, hash] = link.split(/(?=#)/);
    const target = posix.normalize(path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(fromFile), path));
    if (target.startsWith('..')) throw new Error(`${fromFile}: link "${link}" leaves the repository`);
    return `https://github.com/${repo}/${isDirectory(target) ? 'tree' : 'blob'}/${commit}/${target}${hash ?? ''}`;
  };
  const token = /^[ \t]*(`{3,}|~{3,})[\s\S]*?(?:^[ \t]*\1[^\n]*$|$(?![\s\S]))|(`+)(?!`)(?:(?!\n\n)[\s\S])*?(?<!`)\2(?!`)|(\]\()([^)\s]+)|^(\[[^\]\n]+\]:[ \t]+)(\S+)/gm;
  return markdown.replace(token, (all, fence, tick, open, link, ref, refLink) => {
    if (open) return open + absolute(link);
    if (ref) return ref + absolute(refLink);
    return all;
  });
}

/** The `## [X.Y.Z] - date` sections of a changelog. */
export function parseChangelog(markdown) {
  const heading = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2}|Unreleased)[ \t]*$/gm;
  const found = [...markdown.matchAll(heading)];
  return found.map((m, i) => ({
    version: m[1],
    date: m[2] === 'Unreleased' ? null : m[2],
    notes: markdown.slice(m.index + m[0].length, found[i + 1]?.index).trim(),
  }));
}

const compareVersions = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Reads the repository and returns every output file as { path: content }. Throws one error that names all problems, so
 * nothing is written unless the whole index is good.
 */
export function buildIndex(root, { commit, tags, generatedAt }) {
  const problems = [];
  const fail = (text) => { problems.push(text); };
  const stop = () => { if (problems.length) throw new Error(problems.join('\n')); };
  const read = (path) => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
  const readJson = (path) => {
    try { return JSON.parse(read(path)); } catch (e) { fail(`${path}: ${e.code === 'ENOENT' ? 'missing' : e.message}`); return null; }
  };
  const list = (path, keep) => (existsSync(join(root, path)) ? readdirSync(join(root, path), { withFileTypes: true }).filter(keep).map((e) => e.name).sort(byText) : []);
  const isDirectory = (path) => existsSync(join(root, path)) && statSync(join(root, path)).isDirectory();

  const marketplace = readJson('.claude-plugin/marketplace.json');
  stop();

  const sources = [];
  for (const entry of marketplace.plugins ?? []) {
    if (typeof entry.source !== 'string') { fail(`marketplace.json: "${entry.name}" is not a folder of this repository`); continue; }
    const path = posix.normalize(entry.source).replace(/\/$/, '');
    const manifest = readJson(`${path}/.claude-plugin/plugin.json`);
    if (!manifest) continue;
    if (manifest.name !== entry.name) fail(`${path}: plugin.json says "${manifest.name}", marketplace.json says "${entry.name}"`);
    if (!VERSION.test(manifest.version ?? '')) fail(`${path}: version "${manifest.version}" is not MAJOR.MINOR.PATCH`);
    if (!manifest.description) fail(`${path}: plugin.json has no description`);
    for (const file of Object.values(DOCUMENTS)) if (!existsSync(join(root, path, file))) fail(`${path}/${file}: missing`);
    if (sources.some((s) => s.manifest.name === manifest.name)) fail(`marketplace.json: "${manifest.name}" is listed twice`);
    sources.push({ path, manifest });
  }
  const names = new Set(sources.map((s) => s.manifest.name));
  for (const { path, manifest } of sources) {
    for (const d of manifest.dependencies ?? []) if (!names.has(d.name)) fail(`${path}: dependency "${d.name}" is not in the catalog`);
  }
  const repos = new Set(sources.map((s) => s.manifest.repository?.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1]));
  if (repos.size !== 1 || repos.has(undefined)) fail('every plugin.json needs the same "repository": https://github.com/<owner>/<repo>');
  stop();

  const repo = [...repos][0];
  const files = {};
  const text = (markdown, path) => rewriteLinks(markdown, path, { repo, commit, isDirectory });
  const artifacts = [];
  const releases = [];

  const plugins = sources.map(({ path, manifest }) => {
    const { name, version } = manifest;
    const bodies = {};
    for (const [key, file] of Object.entries(DOCUMENTS)) {
      bodies[key] = `bodies/${name}/${key}.md`;
      files[bodies[key]] = text(read(`${path}/${file}`), `${path}/${file}`);
    }
    const sections = parseChangelog(read(`${path}/CHANGELOG.md`));
    if (!sections.some((s) => s.version === version)) fail(`${path}/CHANGELOG.md: no section "## [${version}] - <date or Unreleased>"`);
    for (const s of sections) {
      const tag = `${name}--v${s.version}`;
      releases.push({ plugin: name, version: s.version, date: s.date, tag: tags.includes(tag) ? tag : null, notes: text(s.notes, `${path}/CHANGELOG.md`) });
    }

    const own = [
      ...list(`${path}/skills`, (e) => e.isDirectory()).map((n) => ['skill', `${path}/skills/${n}/SKILL.md`]),
      ...list(`${path}/agents`, (e) => e.isFile() && e.name.endsWith('.md')).map((n) => ['agent', `${path}/agents/${n}`]),
    ].flatMap(([kind, file]) => {
      if (!existsSync(join(root, file))) { fail(`${file}: missing`); return []; }
      let parsed;
      try { parsed = parseFrontmatter(read(file)); } catch (e) { fail(`${file}: ${e.message}`); return []; }
      const { fields, body } = parsed;
      const missing = ['name', 'description'].filter((k) => !fields[k]);
      if (missing.length) { fail(`${file}: frontmatter has no ${missing.join(' and no ')}`); return []; }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.name)) { fail(`${file}: name "${fields.name}" is not kebab-case`); return []; }
      const id = `${name}--${kind}--${fields.name}`;
      if (artifacts.some((a) => a.id === id)) { fail(`${file}: a second ${kind} called "${name}:${fields.name}"`); return []; }
      const bodyPath = `bodies/${name}/${kind}--${fields.name}.md`;
      files[bodyPath] = text(body, file);
      artifacts.push({
        id, kind, name: fields.name, fullName: `${name}:${fields.name}`, plugin: name, description: fields.description,
        manualOnly: fields['disable-model-invocation'] === 'true',
        model: (kind === 'agent' && fields.model) || null,
        tools: kind === 'agent' && fields.tools ? fields.tools.replace(/^\[|\]$/g, '').split(',').map((t) => t.trim()).filter(Boolean) : null,
        path: file, body: bodyPath,
      });
      return [id];
    });

    return {
      name, version, released: tags.includes(`${name}--v${version}`), description: manifest.description,
      owner: manifest.author?.name ?? marketplace.owner?.name ?? null, license: manifest.license ?? null, keywords: manifest.keywords ?? [],
      path, install: `/plugin install ${name}@${marketplace.name}`,
      minClaudeCode: read(`${path}/COMPATIBILITY.md`).match(/^\|\s*Claude Code\s*\|\s*>=\s*(\d+\.\d+\.\d+)/m)?.[1] ?? null,
      dependencies: (manifest.dependencies ?? []).map((d) => ({ name: d.name, range: d.version ?? null })),
      dependents: sources.filter((s) => s.manifest.dependencies?.some((d) => d.name === name)).map((s) => s.manifest.name),
      artifacts: own.sort(byText), bodies,
    };
  });
  stop();

  artifacts.sort((a, b) => byText(a.id, b.id));
  releases.sort((a, b) => (a.date === null) !== (b.date === null) ? (a.date === null ? -1 : 1)
    : byText(b.date ?? '', a.date ?? '') || byText(a.plugin, b.plugin) || compareVersions(b.version, a.version));

  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  files['index.json'] = json({
    schemaVersion: 1, generatedAt, commit,
    marketplace: { name: marketplace.name, repo, owner: marketplace.owner?.name ?? null }, plugins, artifacts,
  });
  files['releases.json'] = json(releases);
  const count = (kind) => artifacts.filter((a) => a.kind === kind).length;
  files['stats.json'] = json({ plugins: plugins.length, skills: count('skill'), agents: count('agent'), releases: releases.filter((r) => r.tag).length });
  return files;
}

/** Replaces the generated files; anything else in the folder (favicon) stays. */
export function writeFiles(dir, files) {
  rmSync(join(dir, 'bodies'), { recursive: true, force: true });
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  try {
    const files = buildIndex(root, {
      commit: git('rev-parse', 'HEAD'),
      tags: git('tag', '--list', '*--v*').split(/\r?\n/).filter(Boolean),
      generatedAt: new Date().toISOString(),
    });
    writeFiles(join(root, 'site/public'), files);
    const stats = JSON.parse(files['stats.json']);
    console.log(`OK: ${stats.plugins} plugins, ${stats.skills} skills, ${stats.agents} agents, ${stats.releases} tagged releases -> site/public`);
  } catch (e) {
    console.error(`Index not written:\n${e.message}`);
    process.exit(1);
  }
}
