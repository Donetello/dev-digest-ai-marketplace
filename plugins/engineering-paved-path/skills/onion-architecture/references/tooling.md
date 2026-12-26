# Practices per tool

How each backend tool is used so that the dependency rule holds. The tools are examples of their kind; with another web
framework, ORM or validator the split is the same. Paths are the default layout from `SKILL.md`. Code for every point: [example-module.md](example-module.md).

## Fastify — presentation

- A module is an encapsulated plugin (`routes.ts`, registered in `modules/index.ts`). Encapsulation is the module boundary.
- A handler does four things: declare the schema, resolve the request context (tenant, user), call **one** service method, map to a DTO.
  Two service calls glued together in a handler are a missing use case.
- `FastifyRequest`, `FastifyReply`, `FastifyInstance` and `FastifyBaseLogger` stop at `routes.ts`. The service receives
  plain ids, parsed input, and a `Log` type declared in `ports.ts`.
- Declare the `response` schema with the DTO from `schemas.ts` (`response: { 200: NoteDto }`) — one definition
  validates the request and serialises the response.
- Status codes: the service throws application errors (`AppError`, `NotFoundError` in `platform/errors.ts`); one shared
  error handler turns them into the response envelope. The handler sets a code only for success variants (`201`).
- Rate limits, SSE wiring, headers — presentation; they stay in `routes.ts`.
- Route tests use `app.inject` with ports swapped in the container.

## Zod — the boundary contract

- Parse once at the edge: the route schema (for example through `fastify-type-provider-zod`) validates and narrows; the service trusts its
  input types and does not re-parse. Never hand-roll `Schema.parse(req.body)`.
- Request/response schemas and DTO types live in `schemas.ts` (module-local) or in the package of contracts shared
  with clients. Domain types are written by hand in `domain.ts`; they are not `z.infer` of an HTTP schema.
- `domain → DTO` mappers (`to<Name>Dto`) sit next to the schemas and are called from `routes.ts`.
- Shape rules (length, format, enum) → Zod at the edge. Rules that need state (limits, uniqueness, status transitions)
  → `domain.ts` + `service.ts`.
- Data from other untrusted edges (LLM output, webhook and third-party payloads) is parsed in the adapter, before it
  reaches a service.

## Drizzle / Postgres — infrastructure

- The ORM, the driver and `db/**` are imported only by `repository.ts`, `db/**` and
  `container.ts`.
- A repository class `implements` the port from `ports.ts`. Methods take and return domain types; `$inferSelect` rows
  are mapped by a private `to<Entity>(row)` inside the file.
- The repository reads and writes; it does not decide. "Count, compare with the limit, insert" = `count()` and
  `insert()` on the port + the comparison in the service.
- Transactions: the **service** owns the boundary, the **repository** owns the mechanics. Expose a port method that
  takes a callback (`withLockedPull(…, fn)`, `transaction(fn)`) and hands `fn` a transaction-bound sub-port. No `tx`
  object and no `Db` type cross into the service. Read-modify-write locks the row with `.for('update')` inside the
  repository.
- The table shape is not the domain model: a column rename changes `repository.ts` only.
- Database failures the business cares about (a unique-index conflict) are translated in the repository into what
  the port declares — a return value (`undefined`, `'conflict'`) or an error class defined in `domain.ts`. The
  service turns that into `AppError`. The repository does not import `platform/errors` and no Postgres error code
  reaches the service. Keep a unique index as the backstop for a rule the service also checks.
- Schema changes go through the repository's migration tool; do not hand-edit generated migrations.
- Repository tests run against a real database (for example with testcontainers).

## DI container — composition root

- `src/container.ts` is the only file that constructs repositories and adapters and the only one that reads secrets to
  build clients. Getters are typed as **ports**; tests replace them through constructor overrides.
- A service declares `<Name>Deps` in `ports.ts` — the exact getters/methods it uses — and takes `deps: <Name>Deps`.
  `routes.ts` passes the container; it matches structurally.
- A service that needs a dependency it does not have asks for a new member in its `Deps`, never for the whole container.
- Lazily-built, secret-dependent clients stay functions on the port (`mailer(): Promise<Mailer>`).
- Configuration: a new env var is parsed in `platform/config.ts` and reaches an adapter as a constructor argument from
  the container. Services do not read `process.env` or the config object for infrastructure settings.

## Adapters — infrastructure for external systems

A new external system is four pieces:

1. the port — in `platform/ports.ts` (`adapters/` does not import `modules/`, so an adapter cannot implement a
   module-local interface); it speaks plain or shared-contract types, not one module's domain types;
2. the adapter — `src/adapters/<thing>/<impl>.ts`, takes its secrets/URL as constructor arguments or a getter function;
3. a fake for tests — next to the repository's other fakes;
4. a getter in `container.ts` that tests can override.

- The adapter translates: it turns the external payload into port/domain types and external failures into errors the
  service understands. Business policy ("a failed notification never fails the order") is the service's.
- `fetch`, SDK clients, `child_process`, `fs` appear in `adapters/**` only. The transport (`fetch`, the two `fs` calls)
  is a constructor argument with the real one as default, so the adapter test needs no network or disk.
- An optional integration (no URL / no directory configured): the container getter returns `undefined`
  (`notifier(): Promise<Notifier | undefined>`), and the service skips. No no-op adapter class, no config check in the
  service.
- Best-effort side effects (notify, dump, audit) are a use case of their own in the module: it catches, logs through
  `Log`, and never rejects. Whether to `await` it is the caller's decision, stated in a comment.
- A pure function an adapter and a service both need lives inward (`domain.ts` or `platform/<topic>.ts`), and the
  adapter imports it — never the other way round.

## A pure core package — the innermost ring (only if the repository has one)

- Pure logic, a schema library at most, no SDKs. Every side effect is an injected port (for example an LLM provider).
- New capability that needs I/O → a port parameter, implemented by a backend adapter.
- Tests use a stub for the port; no network, no keys.

## Tests — one kind per ring

| Ring | Test | Doubles |
|---|---|---|
| domain | plain unit test | none |
| service | hermetic unit test | in-memory ports built from domain types |
| repository | integration test | real database |
| adapter | unit test with injected `fetch` / client / fs functions | fake transport |
| routes | in-process HTTP (`app.inject`) | ports swapped in the container |

A service test that needs Docker, or a double shaped like a table row, means a port is leaking infrastructure.
