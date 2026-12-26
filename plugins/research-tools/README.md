# research-tools

A read-only research agent. Give it one concrete question, get back an answer in which every conclusion carries its proof.

## What it does

`researcher` works in two modes: **repository** (where something lives, how a flow works, what calls what, whether something
exists) and **external** (library and API documentation, versions, known issues, comparisons). It separates what it confirmed
from what it inferred, and always lists what it looked for and did not find. A topic without a question comes back as
clarifying questions instead of a report.

## Contents

| Component | Full name | Use it when |
|---|---|---|
| agent | `research-tools:researcher` | a decision depends on a fact that would take wide reading to establish |

## Install

```text
/plugin install research-tools@dev-digest-ai-marketplace
```

It is also installed as a dependency of `sdd-engineering`, whose spec-creator delegates discovery to it.

## Usage

> Use research-tools:researcher: where is the order total computed, and which tests pin it? Scope: `src/`. I need the
> location and the callers, to decide where to add a discount.

A good task has a question that could be answered wrongly, a scope, and what you will do with the answer.

## Requirements

Claude Code, see [COMPATIBILITY.md](COMPATIBILITY.md). No runtime, no credentials.

## Permissions and side effects

- Tools: Read, Grep, Glob, Bash, WebSearch, WebFetch. No Write or Edit.
- Bash is for looking. That is a rule of the prompt, not a sandbox: your permission mode decides what may run.
- External mode sends search queries and opens public pages. The agent is told never to put code, names or data of your
  project into them.
- Writes nothing.

## Limitations

- It does not start servers, databases or Docker, so it cannot confirm behaviour that needs them.
- Without web access external questions come back under "Not found".
