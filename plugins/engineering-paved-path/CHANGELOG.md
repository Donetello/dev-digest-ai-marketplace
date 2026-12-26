# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [1.0.0] - 2026-12-26

### Added

- Twelve skills extracted from DevDigest: `react-best-practices`, `react-testing-library`, `unit-testing`,
  `frontend-ui-architecture`, `fastify-best-practices`, `onion-architecture`, `drizzle-orm-patterns`,
  `postgresql-table-design`, `zod`, `typescript-expert`, `security`, `mermaid-diagram`.
- `onion-architecture`: an example dependency-cruiser configuration to adapt, instead of a check bound to one repository.
- `THIRD-PARTY-NOTICES.md` with the origin and licence of every skill.

### Changed compared with DevDigest

- The repository's own rules and names come before the defaults of a skill.
- `onion-architecture` and `unit-testing` no longer assume folders, packages or helpers of one product.
- Shorter descriptions that say when a skill does not apply.
- `react-best-practices` no longer sets a line or prop limit, which contradicted `frontend-ui-architecture`.
- `drizzle-orm-patterns` no longer pre-approves tools through `allowed-tools`.
- `typescript-expert` no longer sends the reader to agents that are not part of this plugin, and ships without
  `ts_diagnostic.py`, which reported success when its commands had failed.
- `next-best-practices` is not included: its origin publishes no licence.
