# Layers — where does this code go?

Paths are the default layout from `SKILL.md`, relative to the backend package. If the repository uses other names, map them to
the rings first.

## Rings

| Ring | Paths | Knows about |
|---|---|---|
| Domain | `src/modules/<name>/domain.ts` (or `domain/**`); a separate pure core package, if there is one | nothing outside itself (+ `zod`, shared contract types) |
| Application | `modules/<name>/service.ts`, `ports.ts`, other use-case files; `platform/ports.ts`; pure helpers in `platform/` | domain |
| Infrastructure | `modules/<name>/repository.ts` (or `repository/**`), `src/adapters/**`, `src/db/**` | application ports, domain, its own libraries |
| Presentation | `modules/<name>/routes.ts`, `schemas.ts`, `modules/_shared/**` | application, domain |
| Composition root | `src/container.ts`, `src/app.ts`, `src/server.ts`, `modules/index.ts` | everything |

A package of contracts shared with clients holds wire types. Import from it; do not add to it for a backend-only need (use
`platform/ports.ts` or the module's `ports.ts`).

## Decision table

| You are writing… | File |
|---|---|
| A type that describes a business thing (Note, Order, Invoice) | `domain.ts` |
| A limit, a status transition, a score formula, a validation that needs no I/O | `domain.ts` (pure function or constant) |
| "Load X, check rule, write Y, notify Z" | `service.ts` |
| An interface the service calls to reach the database | `ports.ts` (`<Name>Repo`) |
| An interface implemented by an adapter (any external system: HTTP, SDK, filesystem) | `platform/ports.ts`, even with one consumer: `adapters/` does not import `modules/` |
| An env var, a default, a feature flag | `platform/config.ts`; secrets are read in the composition root and passed to the adapter |
| A database query, a join, a row lock, a row → domain mapper | `repository.ts` |
| An HTTP call, SDK call, child process, filesystem access | `src/adapters/<thing>/` behind a port |
| A Zod schema for params/body/response, a domain → DTO mapper | `schemas.ts` |
| Reading `req`, setting a status code, choosing a rate limit | `routes.ts` |
| `new` of a repository or adapter, reading a secret to build a client | `src/container.ts` |
| A pure function used by several modules | `platform/<topic>.ts` |
| Pure logic that must not know about the backend at all | the core package, if there is one; otherwise `domain.ts` |

## Import matrix (row may import column)

| | domain | ports | service | repository | schemas | routes | adapters | db / ORM | web framework | container |
|---|---|---|---|---|---|---|---|---|---|---|
| **domain** | ✓ | – | – | – | – | – | – | – | – | – |
| **ports** | ✓ | ✓ (+ `platform/ports`) | – | – | – | – | – | – | – | – |
| **service** | ✓ | ✓ | ✓ | – | – | – | – | – | – | – |
| **repository** | ✓ | ✓ | – | ✓ | – | – | – | ✓ | – | – |
| **schemas** | ✓ | – | – | – | ✓ | – | – | – | – | – |
| **routes** | ✓ | ✓ | ✓ | – | ✓ | ✓ | – | – | ✓ | ✓ |
| **adapters** | – | `platform/ports` | – | – | – | – | ✓ | – | – | – |
| **container** | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | – | ✓ |

Type-only imports count: `import type { Db }` in a service is still a dependency on infrastructure.

## Who checks what

| Rule | How |
|---|---|
| Everything in the import matrix | The repository's boundary check, if it has one; otherwise by reading ([enforcement.md](enforcement.md)) |
| Logic placement inside a file (thin handlers, decisions out of repositories, `new` only in the container) | Review — see "Import rules do not catch these" in `SKILL.md` |

## Cross-module needs

A module never imports a sibling. When `orders` needs customer data:

1. The owning module exposes a port type (in its `ports.ts`, or `platform/ports.ts` when shared).
2. `container.ts` exposes the implementation as a getter typed as that port.
3. The consumer lists it in its `<Name>Deps`.
