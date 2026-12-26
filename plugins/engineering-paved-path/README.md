# engineering-paved-path

Twelve engineering skills for TypeScript repositories: where code goes, how to use the common tools, how to test and review.

## What it does

Adds skills that Claude loads when it touches their kind of file. Agents of other plugins load them by full name, for example
`engineering-paved-path:zod`; you can call most of them directly. Your repository's own rules come first: the skills fill in
where the repository is silent.

## Contents

Consumers are agents of `sdd-engineering` (`implementation-planner`, `implementer`, `spec-creator`) and of
`architecture-review` (`architecture-reviewer`). The planner picks skills by the technology a feature touches; the implementer
opens the ones the plan marks.

| Skill | Use it when | Consumer |
|---|---|---|
| `onion-architecture` | you add or review backend code and need to know which layer and file it belongs to | implementation-planner, implementer, architecture-reviewer |
| `frontend-ui-architecture` | you decide where React or Next.js code lives, or how to split a component | implementation-planner, implementer, architecture-reviewer |
| `react-best-practices` | you write or review the inside of React components and hooks | implementation-planner, implementer |
| `react-testing-library` | you write or fix tests that render React | implementation-planner, implementer |
| `unit-testing` | you write or fix plain unit tests | implementation-planner, implementer |
| `fastify-best-practices` | the code uses Fastify | implementation-planner, implementer |
| `drizzle-orm-patterns` | the code uses Drizzle ORM or Drizzle Kit | implementation-planner, implementer |
| `postgresql-table-design` | you design or change PostgreSQL tables | implementation-planner, implementer |
| `zod` | you define Zod schemas or parse untrusted input | implementation-planner, implementer |
| `typescript-expert` | the problem is the type system, the compiler or `tsconfig` | implementation-planner, implementer |
| `security` | the change touches auth, untrusted input, uploads, secrets or LLM output | spec-creator, implementation-planner, implementer |
| `mermaid-diagram` | a document needs a diagram | spec-creator |

Origins and licences of the skills taken from other authors: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Install

```text
/plugin install engineering-paved-path@dev-digest-ai-marketplace
```

`sdd-engineering` and `architecture-review` install it as a dependency.

## Usage

Ask for the work; the matching skill loads by its description:

> Add an endpoint that archives an order. Tell me which files you will create first.

Or call a skill yourself:

> /engineering-paved-path:onion-architecture review the structure of my uncommitted backend changes

> /engineering-paved-path:unit-testing cover `src/pricing.ts` with tests

## Requirements

- Claude Code, see [COMPATIBILITY.md](COMPATIBILITY.md).
- Node.js, only for the comment check of `unit-testing`.
- No dependencies on other plugins, no accounts, no keys.

## Permissions and side effects

- The skills are instructions. No agents, hooks or MCP servers, and no skill grants itself tools: every command and edit goes
  through your permission mode.
- One script: `skills/unit-testing/scripts/check-expect-comments.mjs`. It reads the test files you name and prints lines. It
  writes nothing and uses no network.
- One example configuration, `skills/onion-architecture/templates/depcruise.onion.example.cjs`. Nothing runs it until you copy
  it into your repository.
- The plugin itself uses no network. Some skills show commands that do when somebody runs them (`npm install`, `npx`).
- The descriptions of all twelve skills are in the context of every session. The full text of a skill is read only when it
  is used.

## Limitations

- Made for TypeScript and JavaScript. Elsewhere only `postgresql-table-design`, `security` and `mermaid-diagram` are useful.
- Examples assume a stack: Fastify, Drizzle and Zod in `onion-architecture`, Vitest in the testing skills, Express, MongoDB and
  JWT in `security`. The principle carries over; the code does not.
- Library knowledge ages. For version-specific questions the documentation of the installed version wins.
- `onion-architecture` does not check boundaries by itself. It uses your repository's check, or reads the imports and says so.
- No skill for the Next.js API itself. Structure and server/client boundaries are in `frontend-ui-architecture`; for the rest use
  the documentation of the installed version.
