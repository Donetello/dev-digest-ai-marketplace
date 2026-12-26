# dev-digest-ai-marketplace

A Claude Code plugin marketplace: a Spec-Driven Development workflow and the skills and agents it stands on, extracted
from the DevDigest project so that any repository can install them.

## Plugins

| Plugin | What you get | Depends on |
|---|---|---|
| [sdd-engineering](plugins/sdd-engineering/README.md) | spec -> plan -> implementation -> review gate, plus a retro and an insights journal | the three below |
| [engineering-paved-path](plugins/engineering-paved-path/README.md) | engineering skills: React, structure of React and Next.js code, Fastify, architecture, Drizzle, PostgreSQL, Zod, TypeScript, testing, security, Mermaid | - |
| [research-tools](plugins/research-tools/README.md) | `researcher`, a read-only research agent that answers with evidence | - |
| [architecture-review](plugins/architecture-review/README.md) | `architecture-reviewer`, an independent review of boundaries and placement | engineering-paved-path |

## Install

In a terminal, in the project that should use the workflow:

```bash
claude plugin marketplace add https://github.com/Donetello/dev-digest-ai-marketplace.git --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

or inside a session: `/plugin install sdd-engineering@dev-digest-ai-marketplace`.

Use the HTTPS address, not the short `owner/repo`: with the short form Claude Code looks up the released versions of the
dependencies over SSH, and without an SSH key for GitHub it installs the current state of `main` instead.

The dependencies are installed with it. Then start a new session or run `/reload-plugins`, and check:

```bash
claude plugin list --json
```

No plugin should have an `errors` field. `--scope project` writes to `.claude/settings.json`, so the team gets the same
setup; leave it out to install for yourself only.

Remove local copies of the same agents and skills from `.claude/` first. Otherwise you cannot tell which copy answered.

Updating, the stable channel and going back to an earlier version: [docs/RELEASES.md](docs/RELEASES.md).

## Catalog

Search plugins and skills, read them and copy the install command:
<https://donetello.github.io/dev-digest-ai-marketplace/>. To run it from a checkout, see [CONTRIBUTING.md](CONTRIBUTING.md#the-catalog-site).

## Try it from a checkout

```bash
claude \
  --plugin-dir ./plugins/engineering-paved-path \
  --plugin-dir ./plugins/research-tools \
  --plugin-dir ./plugins/architecture-review \
  --plugin-dir ./plugins/sdd-engineering
```

## Documents

| Read | When |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | you want to change something here |
| [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md) | you write or review a plugin |
| [docs/RELEASES.md](docs/RELEASES.md) | you release, update or roll back |
| [docs/SECURITY.md](docs/SECURITY.md) | you review risk, or something went wrong |
| [docs/SITE-SPEC.md](docs/SITE-SPEC.md) | you work on the catalog site |
| [docs/COST-BASELINE.md](docs/COST-BASELINE.md) | you measure or optimise the cost of the workflow |

## Licence

MIT, see [LICENSE](LICENSE). Some skills come from other authors under their own licences:
[THIRD-PARTY-NOTICES.md](plugins/engineering-paved-path/THIRD-PARTY-NOTICES.md).
