import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const GUARD = fileURLToPath(new URL('./write-scope-guard.mjs', import.meta.url));
const ROOT = join(tmpdir(), 'project');
const SPEC = 'sdd-engineering:spec-creator';
const PLAN = 'sdd-engineering:implementation-planner';

const run = (stdin, projectDir = ROOT) =>
  spawnSync(process.execPath, [GUARD], { input: stdin, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir } });
const write = (agent_type, file_path, cwd = ROOT) =>
  run(JSON.stringify({ agent_type, cwd, tool_name: 'Write', tool_input: { file_path } })).status;

test('each agent may write its own kind of file', () => {
  assert.equal(write(SPEC, join(ROOT, 'specs/2026-01-01-export/spec.md')), 0);
  assert.equal(write(SPEC, 'specs/2026-01-01-export/ui.md'), 0);
  assert.equal(write(PLAN, join(ROOT, 'specs/2026-01-01-export/plan.md')), 0);
  assert.equal(write(PLAN, join(ROOT, 'docs/features/plan-api.md')), 0);
});

test('everything else is blocked for them', () => {
  assert.equal(write(SPEC, join(ROOT, 'specs/2026-01-01-export/plan.md')), 2);
  assert.equal(write(PLAN, join(ROOT, 'specs/2026-01-01-export/spec.md')), 2);
  assert.equal(write(PLAN, join(ROOT, 'src/index.ts')), 2);
  assert.equal(write(PLAN, join(ROOT, 'src/planner.md')), 2);
  assert.equal(write(SPEC, ''), 2);
});

test('paths outside the project are blocked, also when they climb out', () => {
  assert.equal(write(SPEC, join(tmpdir(), 'elsewhere', 'spec.md')), 2);
  assert.equal(write(SPEC, '../spec.md'), 2);
  assert.equal(write(SPEC, join(tmpdir(), 'project-copy', 'spec.md')), 2);
});

test('a project file is allowed when the agent works in a subfolder or a worktree', () => {
  assert.equal(write(SPEC, join(ROOT, 'specs/x/spec.md'), join(ROOT, 'packages/api')), 0);
  assert.equal(write(SPEC, 'specs/x/spec.md', join(tmpdir(), 'worktree')), 0);
});

test('other agents and the main session are not touched', () => {
  assert.equal(write('sdd-engineering:implementer', join(ROOT, 'src/index.ts')), 0);
  assert.equal(write(undefined, join(ROOT, 'src/index.ts')), 0);
  assert.equal(write('constructor', join(ROOT, 'src/index.ts')), 0);
});

test('unreadable input passes, a block explains itself', () => {
  assert.equal(run('').status, 0);
  assert.equal(run('not json').status, 0);
  const blocked = run(JSON.stringify({ agent_type: PLAN, cwd: ROOT, tool_input: { file_path: 'a.ts' } }));
  assert.match(blocked.stderr, /may only write plan\.md/);
});
