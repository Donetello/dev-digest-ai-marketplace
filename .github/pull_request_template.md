## What changes and for whom

<!-- One plugin per pull request where possible. Name the plugin and the user who notices the change. -->

## Version

- Plugin and version: `<plugin>` `<old>` -> `<new>` (or "no release: docs, site or CI only")
- SemVer reason (docs/RELEASES.md): patch / minor / major because ...

## Checklist

- [ ] `npm run check` and `npm run build:index` pass
- [ ] `claude plugin validate . --strict` and `claude plugin validate ./plugins/<plugin> --strict` pass
- [ ] `npm test` passes for every script I changed
- [ ] Changed behaviour has an eval case, and the evals were run (command in CONTRIBUTING.md) (paste the scores), or the reason it was not
- [ ] `version` in `plugin.json` and `CHANGELOG.md` agree; README and COMPATIBILITY are still true
- [ ] New tools, hooks, scripts, network access or dependencies are named under "Permissions and side effects"
- [ ] No secrets, personal data, absolute paths or names of a product's own modules
- [ ] Third-party content: origin and licence are in `THIRD-PARTY-NOTICES.md`

## Eval result

<!-- cases, runs, score, model, commit SHA -->
