# Enforcing the boundaries with a tool

**First choice: the check the repository already has.** Look for a dependency-cruiser config, `no-restricted-paths` or
`boundaries` rules in the ESLint config, Nx tags, an architecture test, or a CI step. Run that and read its output. Do not
add a second one beside it.

**No check in the repository:** compare the changed imports with the matrix in [layers.md](layers.md) and say in the report
that boundaries were checked by reading only. Adding a tool is the owner's decision: propose it, do not install it as a side
effect of another task.

## Example: dependency-cruiser

[../templates/depcruise.onion.example.cjs](../templates/depcruise.onion.example.cjs) is an **example to adapt**, not a config
that fits every repository. All paths and package names are constants at the top of the file.

1. Add `dependency-cruiser` as a dev dependency of the backend package (with the owner's agreement).
2. Copy the example next to the backend's `tsconfig.json`, for example as `depcruise.onion.cjs`.
3. Change the constants: source root, module folder, adapters, db, the container file, the ORM and web-framework packages. Set
   `CORE` if a separate pure package exists, and add that folder to the command.
4. Run it from the backend root:

   ```
   npx depcruise src --config depcruise.onion.cjs
   ```

5. **Prove that it sees violations.** Add a forbidden import on purpose (a service importing `./repository.js`), check that the
   run fails, and remove it. A wrong path constant matches nothing and the check passes silently.
6. Run it in CI.

What each rule means and where the code should move: the table "When a boundary is violated" in [../SKILL.md](../SKILL.md).

| Rule in the example | Row in the table |
|---|---|
| `only-repository-touches-db` | Something other than the repository touches the database |
| `application-does-not-import-repository` | The application ring imports a repository |
| `routes-call-services-only` | A route calls a repository |
| `container-is-not-a-service-locator` | The container is used as a service locator |
| `http-framework-stays-in-presentation` | The web framework leaks out of presentation |
| `schemas-are-presentation` | A service imports HTTP schemas or returns a DTO |
| `domain-is-pure`, `domain-no-frameworks` | The domain imports an outer ring or a framework |
| `modules-do-not-import-adapters`, `outer-code-does-not-import-modules` | A module imports an adapter |
| `no-sibling-modules` | A module imports a sibling module |
| `core-is-pure`, `core-no-io` (only with `CORE`) | The core package does I/O or imports an SDK |

## Adopting it in a repository with old violations

Freeze the existing violations once and fail only on new ones. dependency-cruiser supports this itself: write a baseline with
`depcruise-baseline` and run with `--ignore-known`. The baseline may only shrink; a change that adds an entry to it is a
weakened check and needs the owner's decision.

## What no import rule sees

Logic in the wrong file: a handler that decides, a repository that enforces a limit, `new` outside the composition root. Use the
list "Import rules do not catch these" in [../SKILL.md](../SKILL.md).
