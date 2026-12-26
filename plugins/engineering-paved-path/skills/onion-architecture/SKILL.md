---
name: onion-architecture
description: "Use when adding or changing backend code in a layered TypeScript service - a new endpoint, feature module, service, repository, port, adapter or domain rule; when deciding which file a piece of backend logic belongs in; when reviewing a backend change for structure. Symptoms: a service imports a repository, the ORM, the web framework or the DI container; a route handler queries the database; a repository returns raw table rows; a port interface sits next to its implementation; a service returns an HTTP DTO. Not for frontend code, database table design, or how to use a framework API."
metadata:
  tags: onion-architecture, clean-architecture, ports-and-adapters, fastify, drizzle, zod, dependency-injection, backend, layers
---

# Onion Architecture (backend)

## Step 0 - Follow the repository first

Read the repository's own architecture docs (`CLAUDE.md`, `AGENTS.md`, `ARCHITECTURE.md`, ADRs, package READMEs), its lint or
dependency rules, and one or two existing modules. Use its folder and file names.

- The layout below is the **default where the repository is silent**. `<backend>` is the backend package, for example
  `server`, `apps/api` or the repository root.
- Where the repository uses other names (`usecases/`, `infra/`, `controllers/`), map them to the rings and keep its names.
  The rule stays the same; the file names do not matter.
- Where the repository's written convention contradicts a rule here, the repository wins. Say so in one line.
- Do not introduce this layout into a repository that has a different, consistent one. Propose it separately.

Examples use Fastify, Drizzle and Zod. With another stack read "web framework", "ORM", "validation library".

## The one rule

Source dependencies point **inward only**:

```
routes.ts ──► service.ts ──► domain.ts ◄── repository.ts / adapters/**
(presentation) (application)  (domain)      (infrastructure)
                   │                              ▲
                   └──► ports.ts ◄── implements ──┘      container.ts wires everything
```

An inner file never imports an outer one — **not even for a type**. Inner rings own the interfaces; outer rings implement them.

## A module is exactly these files

`<backend>/src/modules/<name>/` — flat files, the role is in the name.

| File | Ring | Contains | May import |
|---|---|---|---|
| `domain.ts` | Domain | Entity types, invariants, limits, pure functions. No I/O, no async infrastructure. | other domain files of the same module, `zod`, type-only shared contracts, a pure core package if there is one |
| `ports.ts` | Application | Interfaces the service needs: the repository port, `<Name>Deps`, a narrow `Log` type. Speaks domain types only. (A port implemented by an **adapter** goes to `platform/ports.ts` — adapters do not import modules.) | `domain.ts`, `platform/ports.ts`, shared contracts |
| `service.ts` (+ other use-case files) | Application | Use cases: orchestrates ports, applies domain rules, owns the transaction boundary, throws application errors. Returns **domain types**. | `domain.ts`, `ports.ts`, `platform/*` (not the container) |
| `repository.ts` | Infrastructure | The only place with the ORM. `implements` the port from `ports.ts`; maps table rows ⇄ domain types inside the file. | `ports.ts`, `domain.ts`, the ORM, `db/**` |
| `schemas.ts` | Presentation | Request/response schemas, DTO types, `to<Name>Dto(domain)` mappers. | `domain.ts`, `zod`, shared contracts |
| `routes.ts` | Presentation | Web-framework plugin: schema → request context → one service call → DTO. No branching on business rules, no queries. | `service.ts`, `schemas.ts`, `_shared`, the web framework, the container (to hand it to the service) |

"Shared contracts" is the repository's package of wire types shared with clients, if it has one.

Outside the module:

- `src/container.ts` — composition root. The **only** place that does `new <Repository>(…)` / `new <Adapter>(…)`. Exposes each as a getter **typed as the port**.
- `src/adapters/<thing>/` — implementation of an external-service port (`fetch`, SDKs, `fs`, child processes live only here). The port type lives in `platform/ports.ts`; its test double lives with the repository's other fakes.
- `src/platform/config.ts` — every new env var. Secrets are read in the composition root.
- A separate pure core package, if the repository has one — innermost ring: pure logic, no SDKs, I/O arrives as an injected port.

A module too small for a rule today still gets `ports.ts` + `service.ts`; `domain.ts` appears with the first type or rule.

## Writing backend code

1. **Name the ring of every file you will touch or create** before writing it (table above; unsure → [references/layers.md](references/layers.md)).
2. **Write inward-out:** `domain.ts` → `ports.ts` → `service.ts` → `repository.ts` → `container.ts` getter → `schemas.ts` → `routes.ts`.
3. **Wire through structural typing:** the service takes `deps: <Name>Deps`; the route passes the container, which satisfies it: `new NotesService(container, app.log)`. The service file never mentions the container type.
4. **Test by ring:** domain + service — hermetic unit test with an in-memory port built from **domain types**; repository — integration test on a real database; routes — in-process HTTP injection (`app.inject` in Fastify).
5. **Check the boundaries:**
   - The repository has its own check (dependency-cruiser, ESLint import zones, Nx tags, an architecture test, a CI script): run it and read its output. The work is done when it reports no new violations.
   - It has none: walk the changed imports against the matrix in [references/layers.md](references/layers.md) and report plainly that **boundaries were checked by reading only**. Do not install a tool or add a config on your own; propose the example in [references/enforcement.md](references/enforcement.md).

Full worked module (every file, the container getter, the test): [references/example-module.md](references/example-module.md).
Practices per tool (Fastify, Zod, Drizzle, DI, adapters, tests): [references/tooling.md](references/tooling.md).

## When a boundary is violated

The fix is always to **move code to the ring it belongs to**. Rule files and any baseline of known violations describe the
architecture — they are not edited to make a change pass.

| Violation | Move |
|---|---|
| Something other than the repository touches the database | Query → a method on the repository port. A row type (`$inferSelect`) → a domain type in `domain.ts`, mapped inside `repository.ts`. |
| The application ring imports a repository | Declare the interface in `ports.ts`; the service imports that; `container.ts` constructs the class. |
| A route calls a repository | Add the use case to `service.ts` (create the service if the module has none) and call it from the handler. |
| The container is used as a service locator | Declare `<Name>Deps` in `ports.ts` listing exactly what is used; type the constructor with it. |
| The web framework leaks out of presentation | Pass plain values (tenant id, user id, input). For logging declare `Log` in `ports.ts`. |
| A service imports HTTP schemas or returns a DTO | Service returns the domain type; `routes.ts` maps it with `to<Name>Dto`. |
| The domain imports an outer ring or a framework | The dependency is not domain: move that code out to `service.ts`, or put an interface in `ports.ts`. |
| A module imports an adapter | Declare the port in `platform/ports.ts`; the container supplies the adapter. |
| A module imports a sibling module | Expose a port, wire it in the container, list it in the consumer's `<Name>Deps`. |
| The core package does I/O or imports an SDK | Keep the SDK/I-O in a backend adapter behind a port; pass it in. |

## Existing code

Older modules may predate these rules. When a task touches such a file:

- Code you add follows the rule, even if the neighbouring lines do not — unless the repository's docs say otherwise.
- A new use case in a legacy module goes in its own file with its own narrow `Deps`; the legacy caller passes the dependencies to it. The new file never imports the container.
- You do not have to convert the whole module; if you do, follow [references/migration.md](references/migration.md).
- In a review, separate what this change introduced from what was already there.

## Import rules do not catch these — check yourself

- A handler with an `if` on business state, a loop over rows, or two service calls glued together → that is a use case; it goes to `service.ts`.
- `new SomethingRepository(` or `new SomethingAdapter(` anywhere but the composition root (and tests).
- A repository method that decides something (limits, status transitions) → the decision goes to `domain.ts` / `service.ts`; the repository only reads and writes.
- An in-memory test double shaped like a table row instead of a domain type → the port leaks persistence.
- A pure function parked in `adapters/` because an adapter uses it → move it to the module's `domain.ts` (or `platform/` if several modules need it).

Sources and further reading: [references/sources.md](references/sources.md).
