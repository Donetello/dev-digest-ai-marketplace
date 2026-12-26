# frontend-ui-architecture

**Version:** 1.0.0. Sources read: 2026-12-06.

A decision procedure for where code lives in a React / Next.js (App Router) project and how it is split. Architecture and code
organisation only. This README is for people maintaining the skill: where the rules come from, where sources disagree, what was
not verified. The agent does not need it to work.

## Main decisions

1. **Project convention first.** An existing, consistent convention outweighs any rule here. Defaults apply only where the
   project is silent.
2. **The import graph matters more than folder names.** `shared -> features -> app`, no imports between siblings.
3. **Placement ladder.** Code lives at the lowest level all its consumers can reach and moves up only with a second real
   consumer.
4. **Hook test.** A function that calls no hooks is not a hook.
5. **Split by responsibility.** No source gives a line or prop limit, so the skill does not invent one.
6. **Version-specific Next.js APIs are not retold.** The skill points to the docs of the installed version.

Rules marked **(default)** in the reference files are this skill's own synthesis where sources disagree or are silent, not a
quotation. The most visible ones: the thin `page.tsx`, the `lib`/`utils`/`helpers` vocabulary, where Server Actions live in a
feature structure.

## Limits of the evidence

- Pages were read through a summarising tool. **Wording was not compared word for word**; check the original before quoting.
  This matters most for bulletproof-react, whose folder tree and ESLint config were reconstructed.
- Configs marked *(assembled)* in `references/enforcement.md` were put together from documented options, not copied. Test them
  on the current version of the tool.
- Statements about Next.js versions (16.x, `proxy.ts` instead of `middleware.ts`, no linting in `next build`) come from notes
  of 2026-12-06 and were not checked again.
- Not read: Dan Abramov's Medium post on container/presentational components (HTTP 403), patterns.dev, the upstream docs of
  `eslint-plugin-import` for `no-restricted-paths`, the TanStack Query docs.

## Where sources disagree and what the skill chose

| Question | Position A | Position B | The skill |
|---|---|---|---|
| Grouping at scale | By feature: bulletproof-react, Redux, Wieruch, FSD | By function even at scale: Comeau | Existing convention; feature-based only for new or unstructured code |
| Names of feature subfolders | Technical (`components`, `hooks`): bulletproof-react | By purpose (`ui`, `api`, `model`): FSD | Pick one vocabulary and state it |
| What a "feature" is | A broad domain module: bulletproof-react | Only a reusable interaction: FSD | Define it explicitly |
| Cross-imports | Forbidden: bulletproof-react, Wieruch | Forbidden except `@x` for entities: FSD | Forbidden by default |
| UI of one page | In the page slice or segment `_components`: FSD, bulletproof nextjs-app | Do not nest features in route folders: Wieruch | Route-private UI in `_components/`, reused UI in `features/` |
| Barrel files | Avoid: bulletproof-react, TkDodo, Vercel | Required public API per slice: FSD; fine per component: Comeau | No catch-all barrels, no `export *`; at most one index per feature, a separate one for the server |
| Global constants | One `src/constants.ts`: Comeau | By purpose: FSD | By purpose |
| Meaning of `lib` | Wrappers of third-party libraries: bulletproof-react, Wieruch | Focused internal libraries: FSD | State the vocabulary |
| File casing | kebab-case: bulletproof-react, Wieruch, Next.js examples | PascalCase for components: Comeau, Airbnb; snake_case: Google | Existing convention, otherwise kebab-case |
| Exports | No default exports: Google | Default in Next.js examples | Named, except where the framework needs a default |
| Aliases | Always `@/*`: bulletproof-react | Relative inside a project: Google | Relative inside a feature, `@/` between modules |
| When to split a component | Design the hierarchy up front: react.dev | Only when it hurts: Dodds | Start from the hierarchy, then use the triggers |
| Boolean props | Avoid: Vercel | No inversion of control for a single use case: Dodds | Keep the reservation |
| A hook per request | Yes: bulletproof-react, TkDodo 2020 | `queryOptions` factory: TkDodo 2024 | `queryOptions` for v5; mention the alternative |
| Depth of layers | Action, then data access layer: Next.js | Five layers with a DI container: nextjs-clean-architecture | Two by default |
| Where auth is checked | In the data access function: Next.js | Controllers and use cases: nextjs-clean-architecture | Data access layer; validation in the action or there |

## Sources

### React: project structure and placement

- [bulletproof-react: project-structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) — Alan Alickovic, undated
- [bulletproof-react: project-standards](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md) — Alan Alickovic, undated
- [bulletproof-react: components-and-styling](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md) — Alan Alickovic, undated
- [bulletproof-react: state-management](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md) — Alan Alickovic, undated
- [bulletproof-react: api-layer](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md) — Alan Alickovic, undated
- [bulletproof-react: apps/nextjs-app](https://github.com/alan2207/bulletproof-react/tree/master/apps/nextjs-app) — Alan Alickovic, undated
- [FSD: Overview](https://feature-sliced.design/docs/get-started/overview) — FSD core team, v2.1
- [FSD: Layers](https://feature-sliced.design/docs/reference/layers) — FSD core team, v2.1
- [FSD: Slices and segments](https://feature-sliced.design/docs/reference/slices-segments) — FSD core team, v2.1
- [FSD: Public API](https://feature-sliced.design/docs/reference/public-api) — FSD core team, v2.1
- [Legacy React docs: File Structure](https://legacy.reactjs.org/docs/faq-structure.html) — React team (Meta), undated
- [react.dev: Importing and Exporting Components](https://react.dev/learn/importing-and-exporting-components) — React team, undated
- [Colocation](https://kentcdodds.com/blog/colocation) — Kent C. Dodds, 2019-06-17
- [AHA Programming](https://kentcdodds.com/blog/aha-programming) — Kent C. Dodds, 2020-06-22
- [React Folder Structure in 5 Steps](https://www.robinwieruch.de/react-folder-structure/) — Robin Wieruch, 2026-05-05
- [Delightful React File/Directory Structure](https://www.joshwcomeau.com/react/file-structure/) — Josh W. Comeau, 2022-03-15, updated 2025-12-03
- [Redux Style Guide](https://redux.js.org/style-guide/) — Redux team (Mark Erikson), undated
- [Please Stop Using Barrel Files](https://tkdodo.eu/blog/please-stop-using-barrel-files) — Dominik Dorfmeister (TkDodo), 2024-07-26
- [TypeScript Handbook: Enums](https://www.typescriptlang.org/docs/handbook/enums.html) — TypeScript team, undated
- [Airbnb React/JSX Style Guide](https://github.com/airbnb/javascript/tree/master/react) — Airbnb, undated
- [react-file-structure.surge.sh](https://react-file-structure.surge.sh/) — author not stated, undated

### React: component design, state, business logic

- [Thinking in React](https://react.dev/learn/thinking-in-react) — React team, undated
- [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure) — React team, undated
- [Sharing State Between Components](https://react.dev/learn/sharing-state-between-components) — React team, undated
- [Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks) — React team, undated
- [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) — React team, undated
- [Keeping Components Pure](https://react.dev/learn/keeping-components-pure) — React team, undated
- [Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context) — React team, undated
- [Using TypeScript](https://react.dev/learn/typescript) — React team, undated
- [When to break up a component](https://kentcdodds.com/blog/when-to-break-up-a-component-into-multiple-components) — Kent C. Dodds, 2019-07-19
- [Application State Management with React](https://kentcdodds.com/blog/application-state-management-with-react) — Kent C. Dodds, 2020-07-21
- [Inversion of Control](https://kentcdodds.com/blog/inversion-of-control) — Kent C. Dodds, 2019-11-18
- [Compound Components with React Hooks](https://kentcdodds.com/blog/compound-components-with-react-hooks) — Kent C. Dodds, 2019-02-18
- [Modularizing React Applications](https://martinfowler.com/articles/modularizing-react-apps.html) — Juntao Qiu, 2023-02-16
- [Headless Component](https://martinfowler.com/articles/headless-component.html) — Juntao Qiu, 2023-11-07
- [Clean Architecture on Frontend](https://bespoyasov.me/blog/clean-architecture-on-frontend/) — Alex Bespoyasov, 2021-09-02
- [Presentational and Container Components](https://medium.com/@dan_abramov/smart-and-dumb-components-7ca2f9a7c7d0) — Dan Abramov, 2015, updated 2019
- [Practical React Query](https://tkdodo.eu/blog/practical-react-query) — TkDodo, 2020-11-16, updated 2023-10-21
- [Effective React Query Keys](https://tkdodo.eu/blog/effective-react-query-keys) — TkDodo, 2021-06-13, updated 2022-04-23
- [The Query Options API](https://tkdodo.eu/blog/the-query-options-api) — TkDodo, 2024-01-17
- [Zustand and React Context](https://tkdodo.eu/blog/zustand-and-react-context) — TkDodo, 2024-04-14
- [Component composition is great btw](https://tkdodo.eu/blog/component-composition-is-great-btw) — TkDodo, 2024-09-21
- [Vercel composition-patterns: AGENTS.md](https://raw.githubusercontent.com/vercel-labs/agent-skills/main/skills/composition-patterns/AGENTS.md) — Vercel Engineering, v1.0.0, January 2026

### Next.js App Router

- [Project structure](https://nextjs.org/docs/app/getting-started/project-structure) — Next.js docs (Vercel), 2026-07-21
- [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) — Next.js docs, 2026-11-25
- [Server and Client boundary](https://nextjs.org/docs/app/guides/server-and-client-boundary) — Next.js docs, 2026-10-05
- [Data Security](https://nextjs.org/docs/app/guides/data-security) — Next.js docs, 2026-11-11
- [Mutating Data](https://nextjs.org/docs/app/getting-started/mutating-data) — Next.js docs, 2026-10-14
- [Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend) — Next.js docs, 2026-12-04
- [Authentication](https://nextjs.org/docs/app/guides/authentication) — Next.js docs, 2026-12-03
- [proxy file convention](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) — Next.js docs, 2026-12-01
- [Caching](https://nextjs.org/docs/app/getting-started/caching) — Next.js docs, 2026-12-03
- [Production checklist](https://nextjs.org/docs/app/guides/production-checklist) — Next.js docs, 2026-11-25
- [Next.js blog](https://nextjs.org/blog) — Next.js, 2026-12-02
- [Next.js 16](https://nextjs.org/blog/next-16) — Jimmy Lai, Josh Story, Sebastian Markbåge, Tim Neutkens, 2025-10-21
- [How to Think About Security in Next.js](https://nextjs.org/blog/security-nextjs-server-components-actions) — Sebastian Markbåge, 2023-10-23
- [react.dev: 'use server'](https://react.dev/reference/rsc/use-server) — React docs, undated
- [What Does "use client" Do?](https://overreacted.io/what-does-use-client-do/) — Dan Abramov, 2025-04-25
- [FSD: Usage with Next.js](https://feature-sliced.design/docs/guides/tech/with-nextjs) — FSD docs, v2.1
- [nextjs-clean-architecture](https://github.com/nikolovlazar/nextjs-clean-architecture) — Lazar Nikolov, undated
- [Vercel rule: bundle-barrel-imports](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/rules/bundle-barrel-imports.md) — Vercel Labs, undated
- [shadcn/ui: Next.js installation](https://ui.shadcn.com/docs/installation/next) — shadcn, undated
- [t3-env: Next.js](https://env.t3.gg/docs/nextjs) — T3 OSS, undated

### Enforcement tools and style guides

- [JS Boundaries: quick start](https://www.jsboundaries.dev/docs/quick-start/) — Javier Brea, v7.4.5
- [eslint-plugin-boundaries README](https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/README.md) — Javier Brea, v7.4.5
- [Steiger README](https://github.com/feature-sliced/steiger/blob/master/README.md) — feature-sliced, beta
- [dependency-cruiser: rules reference](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md) — Sander Verweij, undated
- [Nx: Enforce Module Boundaries](https://nx.dev/docs/features/enforce-module-boundaries) — Nx, undated
- [eslint-plugin-check-file README](https://github.com/dukeluo/eslint-plugin-check-file/blob/main/README.md) — Huan Luo (dukeluo), v3+
- [check-file: filename-naming-convention](https://github.com/dukeluo/eslint-plugin-check-file/blob/main/docs/rules/filename-naming-convention.md) — Huan Luo, undated
- [Biome: noRestrictedImports](https://biomejs.dev/linter/rules/no-restricted-imports/) — Biome, since v1.6.0
- [Biome: noPrivateImports](https://biomejs.dev/linter/rules/no-private-imports/) — Biome, since v2.0.0
- [Biome: useFilenamingConvention](https://biomejs.dev/linter/rules/use-filenaming-convention/) — Biome, since v1.5.0
- [eslint-plugin-import: order](https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/order.md) — import-js, undated
- [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html) — Google, undated
