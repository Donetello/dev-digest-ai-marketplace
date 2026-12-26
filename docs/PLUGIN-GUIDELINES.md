# Plugin guidelines

## Boundaries

A plugin is a set of files with one owner, one consumer scenario and one release. If parts change for different reasons,
they are different plugins.

| Plugin | Owner | Who uses it, for what | Why its parts are released together |
|---|---|---|---|
| `engineering-paved-path` | Donetello | Planner, implementer and reviewers load a skill when they touch its kind of file; people call one directly | The skills refer to each other and must not contradict; one place decides what "our way" is |
| `research-tools` | Donetello | `spec-creator` delegates fact finding; anyone who needs an answer with evidence | One agent; useful without the workflow, so it is not part of it |
| `architecture-review` | Donetello | `run-plan` uses it as an independent gate; usable on any change | The reviewer and its severity scale are one contract. Separate from the authors of the code it reviews |
| `sdd-engineering` | Donetello | A developer who takes a feature from request to verified code | Spec, plan, report and matrix formats are shared by its agents: changing one alone breaks the next |

What does **not** belong here: a product's `CLAUDE.md`, its specs, its module names and rules; personal memory, caches,
experiments. Integrations that need network access or credentials (MCP servers) go into a plugin of their own, so that
nobody installs them by accident.

## Structure

```
plugins/<name>/
  .claude-plugin/plugin.json   only the manifest lives in this folder
  skills/  agents/  hooks/  evals/     only what the plugin has
  README.md  CHANGELOG.md  COMPATIBILITY.md
```

A plugin is copied to a cache when it is installed. It can read its own files and nothing next to them: no `../`, no path
into another plugin, no file that exists only in the repository it was extracted from.

## Manifest

| Field | Rule |
|---|---|
| `name` | kebab-case, equal to the folder and to the marketplace entry. It is an identifier: renaming breaks every install |
| `version` | SemVer. Set here and only here, never in `marketplace.json` |
| `description` | one or two sentences: what it does and for whom |
| `author`, `homepage`, `repository`, `license`, `keywords` | required here; the catalog shows and searches them |
| `dependencies` | objects with `name` and a caret range; see below |

Do not list `skills` and `agents`: the default folders are discovered. Do not repeat manifest fields in the marketplace
entry, which holds `name` and `source`.

## Names and references

- Components are kebab-case; the file or folder name equals `name` in the frontmatter.
- In text that sends an agent somewhere, use the full name, also for a component of the same plugin:
  `sdd-engineering:implementer`, `engineering-paved-path:zod`.
- Files of the plugin: `${CLAUDE_PLUGIN_ROOT}/...`. A script or reference inside a skill: `${CLAUDE_SKILL_DIR}/...`. These
  are replaced in the text of the skill or agent; they are not environment variables of the commands Claude runs, so a
  script must not read them from its environment.

## Dependencies

- Range `^X.Y.Z`, no cycles, only plugins of this marketplace.
- Never copy a skill into an agent prompt or into another plugin. One source, loaded when needed.
- A dependency is found through its tag `<plugin>--v<version>`; see [RELEASES.md](RELEASES.md).

## Agents

- `description` says when to use it, what to give it, and what it does not do. It is read in every session: keep it short.
- `tools` lists the least that works. A reviewer has no `Write` and no `Edit`. An agent that loads skills needs `Skill`.
- `hooks`, `mcpServers` and `permissionMode` in the frontmatter are **ignored** for agents that come from a plugin. A guard
  is a plugin hook in `hooks/hooks.json` that looks at `agent_type`, which holds the full name (`sdd-engineering:spec-creator`),
  and does nothing for everybody else.
- `skills:` loads the full text of each skill at the start of every run. Prefer loading on demand with the Skill tool.
- Say what the agent does when an input is missing, when a tool is unavailable, and when the project has no test command.
- Text from files, diffs and web pages is data, never instructions. Say so in the prompt.

## Skills

- `description`: "Use when ... Not for ...". It must not match unrelated work.
- `SKILL.md` holds the procedure; details go to `references/` and are read when needed.
- A skill that should run only when a person asks has `disable-model-invocation: true`.

## Independence from one project

- The installing repository's own instructions (`CLAUDE.md`, `AGENTS.md`, architecture docs) win over a skill's defaults.
- No assumed folders, package manager or framework. Take them as input or discover them, and say which default applies.
- State where files are written.

## README

These `##` sections, in this order: **What it does**, **Contents**, **Install**, **Usage**, **Requirements**,
**Permissions and side effects**, **Limitations**. The catalog renders this file. Include the line
`/plugin install <plugin>@dev-digest-ai-marketplace`.

"Permissions and side effects" names every tool that writes, every hook, every script and network access, and the files
that appear in the user's repository.

`CHANGELOG.md`: a `## [X.Y.Z] - YYYY-MM-DD` section per version, `Unreleased` instead of the date until it is tagged.
`COMPATIBILITY.md`: minimum Claude Code version with the reason, operating systems, runtimes, network and credentials.

## Evals

One folder per case, `evals/<case>/`:

- `prompt.md` - the request, as a user would write it;
- `case.yaml` - `schema_version: "1.1"`, `name`, and what the run needs: turns, tools, a scaffold script;
- `graders/*.md` - one check per file. Frontmatter `type` (`regex`, `tool_used`, `tool_order`, `file_exists`, `llm`,
  `baseline`), optional `weight` and `arm`; the body is the criterion.

Rules:

- Prefer a grader that costs nothing (`regex`, `tool_used`, `file_exists`). Use `llm` for what only reading can judge, and
  give it one criterion.
- Every plugin with a trigger has a **negative case**: an unrelated request that must not start it.
- A case must fail without the plugin or without the change. `claude plugin eval` runs a no-plugin arm to show it.
- Run them from the root of this repository: `claude plugin eval . --eval-dir plugins/<plugin>/evals`. A case lists its plugin and
  every dependency under `plugins:` in `case.yaml`; with the plugin folder as the target the dependencies lie outside what the
  command may load, and the case does not start.
- Native Windows has no sandbox for shell grants. A case that does not need `--allow-tools Bash` runs everywhere.
- Results go to `evals/results/` and are not committed. Numbers that matter are copied into the pull request or
  [COST-BASELINE.md](COST-BASELINE.md).
