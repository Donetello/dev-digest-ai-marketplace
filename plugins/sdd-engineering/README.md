# sdd-engineering

Spec-Driven Development for Claude Code: a feature goes from a request to a spec, from the spec to a plan, from the plan to
code, and the code passes an independent review gate before you commit it.

## What it does

```text
request -> spec-creator -> spec.md -> [you approve] -> implementation-planner -> plan.md -> [you approve]
        -> run-plan: implementer passes -> project checks -> plan-verifier + architecture-reviewer -> fix rounds -> [you commit]
```

Each step reads the file of the step before, not the chat. You decide what the product does: the agents ask, they do not guess.

## Contents

| Component | Full name | Use it when |
|---|---|---|
| agent | `sdd-engineering:spec-creator` | a feature has no approved spec yet |
| agent | `sdd-engineering:implementation-planner` | requirements exist and more than one file will change |
| agent | `sdd-engineering:implementer` | started by `run-plan`: executes at most five tasks of a plan, or fixes findings |
| agent | `sdd-engineering:plan-verifier` | started by `run-plan`: checks code against plan and acceptance criteria, row by row |
| skill | `sdd-engineering:run-plan` | a plan is approved and should be built |
| skill | `sdd-engineering:workflow-retro` | manual only: look back at how a piece of work went and what it cost |
| skill | `sdd-engineering:engineering-insights` | the repository keeps `INSIGHTS.md` journals, or you want to start one |
| hook | `hooks/write-scope-guard.mjs` | automatic: keeps the spec and plan authors to their own file |

From the dependencies: `research-tools:researcher` (facts for the spec), `architecture-review:architecture-reviewer` (review
gate) and the skills of `engineering-paved-path` (rules for the plan and the code).

## Install

```text
/plugin marketplace add https://github.com/Donetello/dev-digest-ai-marketplace.git
/plugin install sdd-engineering@dev-digest-ai-marketplace
```

The three dependencies are installed with it. Remove local copies of the same agents and skills from `.claude/` first,
otherwise you cannot tell which one ran.

## Usage

1. "Prepare a spec for exporting orders to CSV." Answer the questions, read the draft, set `Status: approved`.
   A spec whose header names a requirement after `Unfinished:` is not ready for that: say what will be checked, or take the
   requirement out.
2. "Prepare the implementation plan for `specs/2026-01-15-order-export/spec.md`." Answer, choose single-agent or multi-agent.
3. In a new chat: `/sdd-engineering:run-plan specs/2026-01-15-order-export/plan.md`.
4. Review the diff and commit. Optionally `/sdd-engineering:workflow-retro`.

### Files the workflow writes

| File | Written by |
|---|---|
| `specs/<YYYY-MM-DD>-<feature>/spec.md`, `ui.md` | spec-creator |
| `specs/<YYYY-MM-DD>-<feature>/plan.md` | implementation-planner; the implementer ticks its checkboxes |
| your source and test files | implementer |
| `docs/retro/ledger.md` | workflow-retro |
| `INSIGHTS.md` | engineering-insights, after asking before the first one |

If the instructions of your repository (`CLAUDE.md`, `AGENTS.md`) name another folder for specs, that one is used.

### When the project has no test command

The planner looks in the instructions, manifests, `Makefile` and CI. If nothing is there it asks you: go on with checks by
reading, or make a test setup a task of the plan. Nobody invents a command or adds a framework quietly, and the final message
of `run-plan` starts with `INCOMPLETE: not tested`.

## Requirements

- Claude Code and Node.js, see [COMPATIBILITY.md](COMPATIBILITY.md).
- A git repository. Agent instructions with your commands and rules make every step better; without them the agents say what
  they assumed.

## Permissions and side effects

| Agent | Tools | Writes |
|---|---|---|
| spec-creator | Read, Grep, Glob, Bash, Write, Edit, Agent, Skill | only `spec.md`, `ui.md` (hook) |
| implementation-planner | Read, Grep, Glob, Bash, Write, Skill | only `plan.md`, `plan-<suffix>.md` (hook) |
| implementer | Read, Grep, Glob, Edit, Write, Bash, Skill | the files its tasks name |
| plan-verifier | Read, Grep, Glob, Bash | nothing |

- The hook covers the file tools. Shell commands are limited by the prompts and by your permission mode, not by a sandbox.
- Nobody commits, pushes or opens pull requests.
- `workflow-retro deep` reads this project's Claude Code transcripts on your machine; nothing is sent anywhere.
- No network access of its own, no credentials. The researcher may search the web.

## Limitations

- A full run starts several agents. For a one-file change ask for it directly.
- Security review is not part of the gate.
- Criteria that need a browser, a database or a real model stay `Not verifiable` unless you check them.
