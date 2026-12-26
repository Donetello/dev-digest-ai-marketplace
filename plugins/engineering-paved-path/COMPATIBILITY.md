# Compatibility

| Requirement | Version | Why |
|---|---|---|
| Claude Code | >=2.1.110 | minimum of this marketplace: first version that installs dependencies declared in `plugin.json` |
| Operating system | any that Claude Code supports | the skills are text; the one script is plain Node.js |
| Node.js | any supported release | only for `unit-testing/scripts/check-expect-comments.mjs`; no npm packages |
| Python | not needed | |
| Network, credentials | none | |

Checked with Claude Code 2.1.358 and Node.js 24 on Windows 11. macOS and Linux are expected to work and have not been checked
yet. Some shell examples inside the skills use POSIX tools (`grep`, `head`).

## Library versions the skills were written for

| Skill | Version | Stated where |
|---|---|---|
| `frontend-ui-architecture` | React 19, Next.js 16 | references |
| `react-best-practices` | React 19; 18 where marked | skill text |
| `zod` | Zod 4 | metadata of the original skill |
| `typescript-expert` | TypeScript 5 | skill text |
| `security` | OWASP Top 10:2025, ASVS 5.0; examples in React 19, Express 5, Mongoose 8 | skill text |
| `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `react-testing-library`, `unit-testing`, `mermaid-diagram` | not stated | |
| `onion-architecture` example configuration | dependency-cruiser; tested with 17.4 | this file |
