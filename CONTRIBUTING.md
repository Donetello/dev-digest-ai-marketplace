# Contributing

Everything needed to prepare a pull request is here and in [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md).

## What you need

- Claude Code 2.1.269 or later for `claude plugin eval`; the plugins themselves need less (see each `COMPATIBILITY.md`)
- Node.js 22 or later, git

## Where things live

```
.claude-plugin/marketplace.json   catalog: name and source of every plugin, nothing else
plugins/<plugin>/
  .claude-plugin/plugin.json      name, version, dependencies - the source of truth
  skills/<skill>/SKILL.md         skills, with their references/ and scripts/
  agents/<agent>.md               subagents
  hooks/hooks.json                hooks, if the plugin has any
  evals/<case>/                   behaviour evals
  README.md  CHANGELOG.md  COMPATIBILITY.md
scripts/                          repository checks and the catalog index builder
site/                             catalog UI (generated JSON and site/dist are not committed)
docs/                             rules and records
```

## Change an existing plugin

1. Branch from `main`.
2. Make the change in one plugin. A change that needs two plugins goes in dependency order: the dependency first.
3. Try it: `claude --plugin-dir ./plugins/<plugin>`, with one `--plugin-dir` per dependency.
4. Add or change an eval case when behaviour changes. Include a negative case when the change affects when something
   triggers.
5. Choose the version by [docs/RELEASES.md](docs/RELEASES.md#versions), set it in `plugin.json`, and add the section to
   `CHANGELOG.md`.
6. Run the checks below and open the pull request. The template is the checklist.

Tags are created after the merge, not in the pull request.

## Add a plugin

1. Say in the pull request who owns it, who will use it in which situation, and why its parts are released together. If you
   cannot, it belongs in an existing plugin or nowhere.
2. Create `plugins/<name>/` as described in the guidelines and add `{ "name", "source" }` to `marketplace.json`.
3. Add its line to `CODEOWNERS`, the README table and the boundaries table in the guidelines.

## Dependencies

- Declare what you use from another plugin in `plugin.json`, with a caret range: `{ "name": "research-tools", "version": "^1.0.0" }`.
- Refer to it by its full name, `research-tools:researcher`. Never by a path into another plugin, and never by copying.
- No cycles, and no dependency on a plugin outside this marketplace.
- Keep the range as wide as you have tested. Raise its lower bound only when you need something newer.

## Checks

```bash
npm run check                                        # names, required files, versions, references, leftovers, links
claude plugin validate . --strict                    # marketplace manifest
claude plugin validate ./plugins/<plugin> --strict   # one plugin; repeat for each one you changed
npm test                                             # tests of the shipped and repository scripts
npm run build:index                                  # data of the catalog; fails on an incomplete plugin
claude plugin eval . --eval-dir plugins/<plugin>/evals --scaffold --allow-tools Write Edit --no-publish --max-cost-usd 5   # behaviour; runs a model and costs money
```

All but the evals are free and run on every pull request ([validate.yml](.github/workflows/validate.yml)). Validating the marketplace does not open the files of its plugins,
so validate each changed plugin too. Validation checks the form of the files; only evals show that the parts work together.

## The catalog site

What it has to do: [docs/SITE-SPEC.md](docs/SITE-SPEC.md). It shows what `npm run build:index` generated, so run that first,
and again after a change of a plugin:

```bash
npm run build:index
cd site
npm ci
npm test
npm run dev        # or: npm run build && npm run preview, which also applies the Content-Security-Policy
```

Rendering of markdown stays in `site/src/markdown.tsx`: it is the only place that may set HTML, and it always sanitises.

## Review

The owner in `CODEOWNERS` reviews and merges; `main` takes only pull requests with green checks. A reviewer looks first at: new permissions, hooks and scripts; the `description`
fields, because they decide when something triggers and cost context in every session; and whether the eval would fail
without the change.
