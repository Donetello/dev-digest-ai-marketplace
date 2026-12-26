import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildIndex, parseChangelog, parseFrontmatter, rewriteLinks } from './build-index.mjs';

const GIT = { commit: 'abc123', tags: [], generatedAt: '2026-01-01T00:00:00.000Z' };
const LINKS = { repo: 'o/r', commit: 'abc123' };

const manifest = (name, extra = {}) => ({ name, version: '1.0.0', description: `About ${name}`, repository: 'https://github.com/o/market', ...extra });
function repository(change = {}) {
  const files = {
    '.claude-plugin/marketplace.json': { name: 'market', owner: { name: 'Owner' }, plugins: [{ name: 'base', source: './plugins/base' }, { name: 'app', source: './plugins/app' }] },
    'plugins/base/.claude-plugin/plugin.json': manifest('base'),
    'plugins/base/skills/tidy/SKILL.md': '---\nname: tidy\ndescription: "Use when: tidying"\ndisable-model-invocation: true\n---\n\n# Tidy\n\nSee [more](references/more.md).\n',
    'plugins/app/.claude-plugin/plugin.json': manifest('app', { dependencies: [{ name: 'base', version: '^1.0.0' }] }),
    'plugins/app/agents/worker.md': '---\nname: worker\ndescription: Works - see: notes\nmodel: opus\ntools: Read, Grep\n---\n\nText\n',
  };
  for (const name of ['base', 'app']) {
    files[`plugins/${name}/README.md`] = `# ${name}\n`;
    files[`plugins/${name}/CHANGELOG.md`] = '# Changelog\n\n## [1.0.0] - Unreleased\n\n- First\n';
    files[`plugins/${name}/COMPATIBILITY.md`] = '| Requirement | Version |\n|---|---|\n| Claude Code | >=2.1.110 |\n';
  }
  Object.assign(files, change);
  const root = mkdtempSync(join(tmpdir(), 'index-'));
  for (const [path, content] of Object.entries(files)) {
    if (content === null) continue;
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content));
  }
  return root;
}
function build(change, git = GIT) {
  const root = repository(change);
  try { return buildIndex(root, git); } finally { rmSync(root, { recursive: true, force: true }); }
}

test('describes plugins and artifacts from their own files', () => {
  const index = JSON.parse(build()['index.json']);
  const [base, app] = index.plugins;
  assert.deepEqual(app.dependencies, [{ name: 'base', range: '^1.0.0' }]);
  assert.deepEqual(base.dependents, ['app']);
  assert.equal(app.install, '/plugin install app@market');
  assert.equal(app.minClaudeCode, '2.1.110');
  assert.equal(app.released, false);
  assert.deepEqual(index.artifacts.map((a) => a.id), ['app--agent--worker', 'base--skill--tidy']);
  const [worker, tidy] = index.artifacts;
  assert.deepEqual([worker.model, worker.tools, worker.description], ['opus', ['Read', 'Grep'], 'Works - see: notes']);
  assert.deepEqual([tidy.manualOnly, tidy.model, tidy.tools, tidy.description], [true, null, null, 'Use when: tidying']);
});

test('bodies have no frontmatter and their relative links point at the commit', () => {
  const body = build()['bodies/base/skill--tidy.md'];
  assert.equal(body, '# Tidy\n\nSee [more](https://github.com/o/market/blob/abc123/plugins/base/skills/tidy/references/more.md).\n');
});

test('a tag makes a version released; unreleased entries come first, then the newest', () => {
  const files = build(
    { 'plugins/app/CHANGELOG.md': '## [1.1.0] - Unreleased\n\n- New\n\n## [1.0.0] - 2026-02-01\n\n- First\n', 'plugins/base/CHANGELOG.md': '## [1.0.0] - 2026-01-01\n\n- First\n' },
    { ...GIT, tags: ['app--v1.0.0'] },
  );
  assert.deepEqual(JSON.parse(files['releases.json']).map((r) => [r.plugin, r.version, r.date, r.tag]), [
    ['app', '1.1.0', null, null], ['app', '1.0.0', '2026-02-01', 'app--v1.0.0'], ['base', '1.0.0', '2026-01-01', null],
  ]);
  assert.equal(JSON.parse(files['index.json']).plugins[1].released, true);
  assert.deepEqual(JSON.parse(files['stats.json']), { plugins: 2, skills: 1, agents: 1, releases: 1 });
});

test('the same input gives the same output', () => assert.deepEqual(build(), build()));

const skill = 'plugins/base/skills/tidy/SKILL.md';
for (const [what, change, message] of [
  ['an entry has no manifest', { 'plugins/app/.claude-plugin/plugin.json': null }, /plugin\.json: missing/],
  ['the names differ', { 'plugins/app/.claude-plugin/plugin.json': manifest('other') }, /says "other"/],
  ['a document is missing', { 'plugins/app/COMPATIBILITY.md': null }, /COMPATIBILITY\.md: missing/],
  ['frontmatter has no description', { [skill]: '---\nname: tidy\n---\n' }, /no description/],
  ['frontmatter has no name', { [skill]: '---\ndescription: x\n---\n' }, /no name/],
  ['an artifact is there twice', { 'plugins/base/skills/copy/SKILL.md': '---\nname: tidy\ndescription: x\n---\n' }, /second skill/],
  ['a dependency is not in the catalog', { 'plugins/app/.claude-plugin/plugin.json': manifest('app', { dependencies: [{ name: 'gone', version: '^1.0.0' }] }) }, /"gone" is not in the catalog/],
  ['the changelog has no section for the version', { 'plugins/app/CHANGELOG.md': '# Changelog\n' }, /no section/],
  ['a manifest is not JSON', { 'plugins/app/.claude-plugin/plugin.json': '{' }, /plugin\.json/],
]) test(`fails when ${what}`, () => assert.throws(() => build(change), message));

test('names every problem at once', () => {
  assert.throws(() => build({ 'plugins/app/README.md': null, 'plugins/base/README.md': null }), (e) => /app\/README/.test(e.message) && /base\/README/.test(e.message));
});

test('frontmatter: quotes, block text, lists and Windows line ends', () => {
  const { fields, body } = parseFrontmatter("---\r\na: 'it''s'\r\nb: >\r\n  one\r\n  two\r\nc:\r\n  - Read\r\n  - Grep\r\nd: \"x: \\\"y\\\"\"\r\n---\r\nText");
  assert.deepEqual(fields, { a: "it's", b: 'one two', c: 'Read, Grep', d: 'x: "y"' });
  assert.equal(body, 'Text');
});

test('links: code, anchors and full addresses stay as they are', () => {
  for (const same of ['[a](#x)', '[a](https://e.org/x)', '`[a](b.md)`', '```md\n[a](b.md)\n```', '[a](mailto:a@example.org)']) assert.equal(rewriteLinks(same, 'p/README.md', LINKS), same);
  assert.equal(rewriteLinks('[`a`](../b.md#c)', 'p/q/README.md', LINKS), '[`a`](https://github.com/o/r/blob/abc123/p/b.md#c)');
  assert.equal(rewriteLinks('[a]: b.md', 'p/README.md', LINKS), '[a]: https://github.com/o/r/blob/abc123/p/b.md');
  assert.match(rewriteLinks('[a](docs)', 'README.md', { ...LINKS, isDirectory: () => true }), /\/tree\//);
  assert.throws(() => rewriteLinks('[a](../../x.md)', 'p/README.md', LINKS), /leaves the repository/);
});

test('changelog: keeps the text of each section apart', () => {
  assert.deepEqual(parseChangelog('# C\n\n## [1.1.0] - Unreleased\n\n### Added\n\n- b\n\n## [1.0.0] - 2026-01-01\n- a\n').map((s) => s.notes), ['### Added\n\n- b', '- a']);
});

test('this repository: version and dependencies equal the manifests', () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  for (const plugin of JSON.parse(buildIndex(root, GIT)['index.json']).plugins) {
    const source = JSON.parse(readFileSync(join(root, plugin.path, '.claude-plugin/plugin.json'), 'utf8'));
    assert.equal(plugin.version, source.version);
    assert.deepEqual(plugin.dependencies, (source.dependencies ?? []).map((d) => ({ name: d.name, range: d.version })));
    assert.notEqual(plugin.minClaudeCode, null);
  }
});
