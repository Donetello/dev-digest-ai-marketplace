# Catalog site

A static site for finding a plugin or a skill, reading its documentation, seeing what it depends on, and copying the install
command. Installing stays in the CLI.

**Out of scope for the first version:** a backend, accounts, ratings, comments, download counters, analytics, old versions
of the documentation.

## Build

`scripts/build-index.mjs` (Node, no network) reads the repository and writes `site/public/`. `site/` is React, TypeScript
and Vite; it reads only the generated JSON. GitHub Pages serves `site/dist` under `/dev-digest-ai-marketplace/`, so Vite's
`base` is set and data is fetched relative to it.

```bash
npm run build:index
cd site && npm ci && npm run build && npm run preview
```

Generated files are not committed. The pull request workflow builds index and site; `pages.yml` builds them again after a
merge to `main` and publishes. Pushing a release tag does not start it: run it by hand after a release, otherwise the site
keeps saying "not released".

The build **fails** when: a marketplace entry has no manifest; the names differ; README, CHANGELOG or COMPATIBILITY is
missing; the changelog has no section for the current version; frontmatter has no `name` or `description`; two artifacts get
the same ID; a dependency is not in the catalog; the manifests do not name one common `repository`. It
never writes a partial index. The same input gives the same output, except `generatedAt` and `commit`.

Sources: `.claude-plugin/marketplace.json`; per plugin `plugin.json`, the three documents, the frontmatter and text of
`skills/*/SKILL.md` and `agents/*.md`; the git tags `<plugin>--v*`, which say what is released. Dates come from the changelog.

## Data

### `index.json`

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-01-01T00:00:00Z",
  "commit": "<sha>",
  "marketplace": { "name": "dev-digest-ai-marketplace", "repo": "Donetello/dev-digest-ai-marketplace", "owner": "Donetello" },
  "plugins": [
    {
      "name": "sdd-engineering",
      "version": "1.0.0",
      "released": false,
      "description": "...",
      "owner": "Donetello",
      "license": "MIT",
      "keywords": ["sdd"],
      "path": "plugins/sdd-engineering",
      "install": "/plugin install sdd-engineering@dev-digest-ai-marketplace",
      "minClaudeCode": "2.1.110",
      "dependencies": [{ "name": "research-tools", "range": "^1.0.0" }],
      "dependents": [],
      "artifacts": ["sdd-engineering--skill--run-plan"],
      "bodies": {
        "readme": "bodies/sdd-engineering/readme.md",
        "changelog": "bodies/sdd-engineering/changelog.md",
        "compatibility": "bodies/sdd-engineering/compatibility.md"
      }
    }
  ],
  "artifacts": [
    {
      "id": "sdd-engineering--skill--run-plan",
      "kind": "skill",
      "name": "run-plan",
      "fullName": "sdd-engineering:run-plan",
      "plugin": "sdd-engineering",
      "description": "...",
      "manualOnly": false,
      "model": null,
      "tools": null,
      "path": "plugins/sdd-engineering/skills/run-plan/SKILL.md",
      "body": "bodies/sdd-engineering/skill--run-plan.md"
    }
  ]
}
```

- `kind` is `skill` or `agent`; the ID is `<plugin>--<kind>--<name>`.
- `released` is true when the tag `<name>--v<version>` exists. CI therefore checks out with tags.
- `minClaudeCode` is the version in the "Claude Code" row of `COMPATIBILITY.md`, without `>=`; `null` if it has none.
- `manualOnly` mirrors `disable-model-invocation`; `model` and `tools` (an array) are set for agents that declare them.
- `dependents` is computed from the other manifests.
- Plugins keep the order of the marketplace; artifacts are sorted by ID.

### `releases.json`

Newest first; an entry per `## [X.Y.Z] - <date or Unreleased>` section of each changelog.

```json
[{ "plugin": "sdd-engineering", "version": "1.0.0", "date": null, "tag": null, "notes": "<markdown of the section>" }]
```

`date` is `null` for `Unreleased`, `tag` is `null` when the tag does not exist. Unreleased entries come first.

### `stats.json`

Counts of the catalog content, not of usage; `releases` counts the tagged versions: `{ "plugins": 0, "skills": 0, "agents": 0, "releases": 0 }`

### `bodies/`

The markdown of each document and artifact, without frontmatter, as separate files so that the index stays small.
Relative links are rewritten to `https://github.com/<repo>/blob/<commit>/<path>`; links inside a page (`#...`) stay.

## Routes

Hash routing, because Pages has no rewrite rules.

| Route | Shows |
|---|---|
| `#/` | what this is, the counts, all plugins as cards (name, version, description, numbers of skills and agents) |
| `#/search?q=<text>` | results over plugins and artifacts; the query is in the URL |
| `#/plugin/<name>` | plugin page; `?doc=changelog` or `?doc=compatibility` shows that document instead of the README |
| `#/artifact/<id>` | one skill or agent: description, plugin, full name, model and tools, text |
| `#/whats-new` | `releases.json` |
| `#/getting-started` | add the marketplace, install, check, update, go back to stable |
| anything else, unknown name or ID | "Not found" with a link to the start page and the search |

## Search

MiniSearch in the browser. One document per plugin and per artifact:

| Field | Boost |
|---|---|
| `name`, `fullName` | 5 |
| `keywords` | 3 |
| `description` | 2 |
| `body` (README, or the text of the skill or agent) | 1 |

Prefix search on, fuzzy 0.2. The bodies are loaded when the search is used for the first time; until then the other fields
are searched. A result shows its kind, name, plugin and description. An empty query lists everything. No results: say so
and offer to clear the query. A skill must be found by its name and by a phrase from its text.

## Plugin page

- Name, version, "not released" when `released` is false, owner, licence, minimum Claude Code version, link to the source.
- The install command with **Copy install**. It copies exactly `install`, confirms in text, and leaves the text selectable
  when the clipboard is refused.
- Dependencies with their ranges and dependents, each a link.
- Skills and agents with descriptions, each a link.
- README, Changelog, Compatibility.

Version and dependencies come from `index.json` and nowhere else.

## Untrusted content

Everything from the repository is treated as untrusted. Markdown goes through `marked` and the result **always** through
DOMPurify before it reaches the page, in one component that is the only user of `dangerouslySetInnerHTML`. No `iframe`,
`style`, `form` or event handlers survive; links allow only `https:`, `mailto:` and `#`; external links get
`rel="noopener noreferrer"`. Images become links, because loading them would
be a request to another server. A test feeds it `<img src=x onerror=...>`, a `javascript:` link and a `<script>`.
Descriptions and names are rendered as text.

## Quality

- States: loading, failed to load with Retry, empty, not found. A failed body does not take the page down.
- Keyboard works everywhere, focus is visible, contrast is at least 4.5:1, changes of results and "Copied" are announced,
  the page works at 320 px width.
- Light and dark follow the system.
- No request leaves the site's own origin; a Content-Security-Policy in the built page enforces it.

## Done when

- Every plugin and every skill inside it is found by search.
- Version and dependencies on the page equal the manifest.
- **Copy install** copies a command that works.
- The sanitising test passes.
- A pull request that breaks the index fails its workflow.
