// PreToolUse hook. Two agents of this plugin write exactly one kind of file; this keeps them to it:
//   sdd-engineering:spec-creator            spec.md, ui.md
//   sdd-engineering:implementation-planner  plan.md, plan-<suffix>.md
// Only inside the project. Every other agent and the main session pass untouched. Agent frontmatter `hooks` are ignored for
// plugin agents, which is why this is a plugin hook that looks at `agent_type`.
// It covers the file tools, not the shell: there the agent prompts and the user's permission mode are the protection.
// Unreadable input passes, so that a change in the hook format can never block a user's work.
import { readFileSync } from 'node:fs';
import { basename, isAbsolute, relative, resolve } from 'node:path';

const ALLOWED = {
  'sdd-engineering:spec-creator': { file: /^(?:spec|ui)\.md$/, text: 'spec.md and ui.md' },
  'sdd-engineering:implementation-planner': { file: /^plan(?:-[\w.-]+)?\.md$/, text: 'plan.md or plan-<suffix>.md' },
};

const inside = (root, path) => {
  const rel = relative(root, path);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
};

function reasonToBlock(input, projectDir) {
  const rule = Object.hasOwn(ALLOWED, input?.agent_type ?? '') ? ALLOWED[input.agent_type] : null;
  if (!rule) return null;
  const cwd = input.cwd || process.cwd();
  const path = resolve(cwd, String(input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? ''));
  const roots = [cwd, projectDir].filter(Boolean).map((r) => resolve(r));
  if (roots.some((r) => inside(r, path)) && rule.file.test(basename(path))) return null;
  return `[${input.agent_type}] may only write ${rule.text} inside the project, not "${path}". ` +
    'Do not use another tool to get around this: name what is missing in your final message.';
}

let input = null;
try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { /* see above: unreadable input passes */ }
const reason = reasonToBlock(input, process.env.CLAUDE_PROJECT_DIR);
if (reason) {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
}
