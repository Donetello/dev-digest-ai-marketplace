# architecture-review

An independent, read-only review of a change against the architecture rules your repository has written down.

## What it does

`architecture-reviewer` finds the rules of the repository (agent instructions, architecture documents, ADRs, boundary rules in
lint or dependency checks), runs the boundary checks that exist, and reads the changed code for what tools cannot see: layers,
placement, import direction, protected paths, weakened checks. Every finding names the rule, the place, the evidence, whether
the change introduced it, and a severity. It gives direction, never a patch.

## Contents

| Component | Full name | Use it when |
|---|---|---|
| agent | `architecture-review:architecture-reviewer` | a change is implemented and somebody who did not write it should check its structure |

## Install

```text
/plugin install architecture-review@dev-digest-ai-marketplace
```

Installs `engineering-paved-path` with it. It is a dependency of `sdd-engineering`, where it is one half of the review gate.

## Usage

> Use architecture-review:architecture-reviewer on my uncommitted changes.

> Use architecture-review:architecture-reviewer on everything since `origin/main`; the plan is `specs/2026-01-15-export/plan.md`.

After fixes give it its open findings and the fix report: it then checks only those and the fixed files.

## Requirements

- Claude Code, see [COMPATIBILITY.md](COMPATIBILITY.md), and a git repository.
- Best with written rules. Without them the agent says so, judges by the neighbouring code and reports nothing above `minor`.

## Permissions and side effects

- Tools: Read, Grep, Glob, Bash, Skill. No Write or Edit.
- Bash runs git for reading and the checks your repository names, with your rights. The prompt forbids fixing, installing and
  baseline updates; your permission mode is what enforces it.
- Loads at most two skills of `engineering-paved-path`, and only where your rules are silent.
- Writes nothing.

## Limitations

- Does not review security, style, performance or behaviour.
- Its skills cover layered TypeScript backends and React / Next.js. Elsewhere it judges by your repository's rules only.
- A repository without boundary checks is checked by reading only, and the report says so.
