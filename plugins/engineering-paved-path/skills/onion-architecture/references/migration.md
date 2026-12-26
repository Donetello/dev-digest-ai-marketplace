# Converting an existing module

Use when a task asks to bring a module in line, or when you choose to while working in it. One module per change; keep
behaviour identical (no API or schema changes in the same change).

List the module's current departures first: with the repository's boundary check, or by comparing its imports with the matrix
in [layers.md](layers.md).

## Order (each step leaves tests green)

1. **Domain types.** Create `domain.ts`. For every table-row type the service or helpers use, write the domain type the
   business needs. Move pure rules and constants out of helpers, constants files and the service into it.
2. **Port.** Create `ports.ts` with `<Name>Repo` (the methods the service already calls, retyped to domain types) and
   `<Name>Deps` (exactly the container members the service reads — grep `this.container.`), plus `Log` if it logs.
3. **Repository.** Add `implements <Name>Repo`; map rows → domain in private functions; stop exporting row types.
   If the service opened transactions or passed a database handle or `tx`, add a callback-style port method instead.
4. **Container.** Add a getter typed as the port (and a test override, if the container has them). Remove
   `new <Name>Repository(` from the service and routes.
5. **Service.** Constructor takes `deps: <Name>Deps` (+ `log?: Log`). Replace `this.container.x` with `this.deps.x`,
   drop imports of the container, the repository, `db/**` and the web framework. Return domain types.
6. **Presentation.** Move DTO mappers (`to<Name>Dto`) to `schemas.ts`; call them in `routes.ts`. A module whose routes
   talked to a repository gets a `service.ts` with one method per use case.
7. **Tests.** Service tests switch to in-memory ports built from domain types; SQL assertions move to integration tests.
8. **Shrink the baseline.** If the repository freezes known violations, remove the fixed ones; the count must go down. Then run
   the repository's type check, lint and tests.

## Which module first

Smallest blast radius first: a module few others import, with one repository and a clear row → DTO mapping. Leave the modules
everyone depends on for last.

## Shared repositories

When other modules already use a repository through the container, keep the getter name, change its type to the port, and let
consumers list it in their own `Deps`.
