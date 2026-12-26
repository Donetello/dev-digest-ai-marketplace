/**
 * EXAMPLE dependency-cruiser rules for an onion-layered TypeScript backend.
 * Copy it into your repository, change the constants below to your folders, and run it from the backend root:
 *
 *   npx depcruise src --config depcruise.onion.cjs
 *
 * It matches the default layout of the onion-architecture skill. Nothing here runs by itself.
 *
 * Rings (dependencies point inward only):
 *   presentation     modules/<name>/routes.ts, schemas.ts
 *   application      modules/<name>/service.ts, ports.ts, other use-case files; platform/ports.ts
 *   domain           modules/<name>/domain.ts | domain/**, optional CORE package
 *   infrastructure   modules/<name>/repository.ts | repository/**, adapters/**, db/**
 *   composition root container.ts, app.ts, server.ts, modules/index.ts
 */

// ---------------------------------------------------------------- adapt this
const SRC = '^src/'; // backend source root, relative to where depcruise runs
const MODULES = `${SRC}modules/`; // feature modules, one folder each
const SHARED = `${MODULES}_shared/`; // presentation helpers shared by all modules
const ADAPTERS = `${SRC}adapters/`; // HTTP clients, SDKs, file system
const DB = `${SRC}db/`; // schema, client, migrations
const PLATFORM = `${SRC}platform/`; // errors, config, cross-module ports
const CONTAINER = `${SRC}container\\.ts$`; // composition root
const DB_PACKAGES = 'node_modules/(drizzle-orm|postgres|pg)/'; // ORM and driver
const HTTP_PACKAGES = 'node_modules/(fastify|@fastify|fastify-[^/]+)/'; // web framework
const DOMAIN_MAY_USE = 'node_modules/zod/'; // npm packages the domain may import
const CORE = null; // a separate pure package if you have one, e.g. '^\\.\\./core/src/'
// ----------------------------------------------------------------------------

const MODULE = `${MODULES}[^/]+/`;
const DOMAIN = `${MODULE}domain(\\.ts$|/)`;
const REPOSITORY = `${MODULE}repository(\\.ts$|/)`;
const ROUTES = `${MODULE}routes\\.ts$`;
const SCHEMAS = `${MODULE}schemas\\.ts$`;
const INDEX = `${MODULE}index\\.ts$`; // a module's plugin entry, if you use one
const NPM = ['npm', 'npm-dev', 'npm-optional', 'npm-peer'];
const any = (...patterns) => patterns.join('|');

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domain-is-pure',
      severity: 'error',
      comment: 'Domain imports nothing from outer rings of any module.',
      from: { path: DOMAIN },
      to: { path: any(ADAPTERS, DB, CONTAINER, `${MODULE}(routes|schemas|service|repository|ports)`) },
    },
    {
      name: 'domain-no-frameworks',
      severity: 'error',
      comment: 'Domain uses no npm packages except the ones listed in DOMAIN_MAY_USE.',
      from: { path: DOMAIN },
      to: { dependencyTypes: NPM, pathNot: DOMAIN_MAY_USE },
    },
    {
      name: 'only-repository-touches-db',
      severity: 'error',
      comment: 'Inside a module only the repository imports the ORM, the driver or db/** - type imports included.',
      from: { path: MODULE, pathNot: REPOSITORY },
      to: { path: any(DB_PACKAGES, DB) },
    },
    {
      name: 'http-framework-stays-in-presentation',
      severity: 'error',
      comment: 'Only routes (and _shared) import the web framework. Services get plain values and a narrow logger type.',
      from: { path: MODULE, pathNot: any(ROUTES, INDEX, SHARED) },
      to: { path: HTTP_PACKAGES },
    },
    {
      name: 'container-is-not-a-service-locator',
      severity: 'error',
      comment: 'Only routes see the container. A service declares a narrow <Name>Deps interface.',
      from: { path: MODULE, pathNot: any(ROUTES, INDEX, SHARED) },
      to: { path: CONTAINER },
    },
    {
      name: 'routes-call-services-only',
      severity: 'error',
      comment: 'A route handler talks to a service, never to a repository.',
      from: { path: ROUTES },
      to: { path: REPOSITORY },
    },
    {
      name: 'application-does-not-import-repository',
      severity: 'error',
      comment: 'Use cases depend on the port in ports.ts, never on the repository - not even for a type.',
      from: { path: MODULE, pathNot: any(REPOSITORY, ROUTES, INDEX) },
      to: { path: REPOSITORY },
    },
    {
      name: 'schemas-are-presentation',
      severity: 'error',
      comment: 'Only routes import HTTP schemas and DTO mappers; services return domain types.',
      from: { path: MODULE, pathNot: any(ROUTES, SCHEMAS, SHARED) },
      to: { path: SCHEMAS },
    },
    {
      name: 'modules-do-not-import-adapters',
      severity: 'error',
      comment: 'A module reaches an external system through a port; the container supplies the adapter.',
      from: { path: MODULE },
      to: { path: ADAPTERS },
    },
    {
      name: 'no-sibling-modules',
      severity: 'error',
      comment: 'Modules do not import each other. Expose a port and wire it in the container.',
      from: { path: `${MODULES}([^/]+)/`, pathNot: SHARED },
      to: { path: MODULE, pathNot: any(`${MODULES}$1/`, SHARED) },
    },
    {
      name: 'outer-code-does-not-import-modules',
      severity: 'error',
      comment: 'platform, adapters and db know nothing about feature modules or the composition root.',
      from: { path: any(PLATFORM, ADAPTERS, DB) },
      to: { path: any(MODULES, CONTAINER) },
    },
    ...(CORE
      ? [
          {
            name: 'core-is-pure',
            severity: 'error',
            comment: 'The core package is the innermost ring: no SDKs.',
            from: { path: CORE },
            to: { dependencyTypes: NPM, pathNot: DOMAIN_MAY_USE },
          },
          {
            name: 'core-no-io',
            severity: 'error',
            comment: 'The core package does no I/O and never imports the backend.',
            from: { path: CORE },
            to: { path: any('^(node:)?(fs|child_process|net|http|https|dgram|worker_threads)(/|$)', SRC) },
          },
        ]
      : []),
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.(test|spec)\\.ts$' },
    tsPreCompilationDeps: true, // type-only imports count
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
