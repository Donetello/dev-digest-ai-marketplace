# Releases

Each plugin has its own version, tag and changelog. A change of the catalog site or docs releases nothing.

## Versions

The version lives only in `plugins/<plugin>/.claude-plugin/plugin.json`. Prompts are behaviour, so SemVer applies to what
a user or another plugin notices:

| Bump | When | Example |
|---|---|---|
| patch | wording, fixes, less context; same behaviour | a duplicated paragraph removed, evals unchanged |
| minor | new or stricter behaviour that existing use survives | `spec-creator` refuses to finish without acceptance criteria |
| major | a component is removed or renamed; an output format others read changes; a new permission is required; the minimum Claude Code version goes up | a column removed from the verifier's matrix |

Users get an update only when the version changes: updates are found by comparing versions.

## Tags

`<plugin>--v<version>`, for example `sdd-engineering--v1.0.0`. Dependency ranges are resolved against these tags in this
repository, so the names are not a matter of taste. A tag is **immutable**: it points forever at the commit that passed CI.
Never use `--force`, never move one.

## Release

1. The pull request with the new version and changelog is merged, and CI is green on `main`.
2. Evals of the plugin were run on that commit; the scores are in the pull request.
3. Replace `Unreleased` in `CHANGELOG.md` with the date (as part of the pull request, not after the tag).
4. From a clean checkout of `main`, dependencies first:

   ```bash
   claude plugin tag ./plugins/engineering-paved-path --dry-run
   claude plugin tag ./plugins/engineering-paved-path --push
   ```

   then the same for `research-tools`, `architecture-review`, `sdd-engineering`. Tag only the plugins that changed.
5. Check that the tag points at the commit that passed: `git rev-parse sdd-engineering--v1.0.0^{commit}`.
6. Publish the catalog again, so that it shows the version as released: `gh workflow run pages.yml`.
7. Install it in another project and run the smoke test below.
8. When it has proved itself, move the stable channel.

If a consumer is tagged before its dependency, the range has no tag to resolve to. For a plugin inside this repository the
installer then takes the current copy instead of failing, which hides the mistake.

## Update

The catalog and the plugin are updated separately:

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then `/reload-plugins` or a new session. `claude plugin list` shows the version that is active.

## Channels

Claude Code has no built-in "stable" and "latest". A channel is a marketplace of its own, and the two need different names:

| Channel | Marketplace name | Add it with | Content |
|---|---|---|---|
| current | `dev-digest-ai-marketplace` | `https://github.com/Donetello/dev-digest-ai-marketplace.git` | `main` |
| stable | `dev-digest-ai-marketplace-stable` | `https://github.com/Donetello/dev-digest-ai-marketplace.git#stable` | the last verified release of each plugin |

Always give the HTTPS address. With the short `owner/repo` the versions of dependencies are looked up over SSH; without an
SSH key for GitHub that fails with a warning, and the dependency is copied from `main` instead of its release. Seen with
Claude Code 2.1.358 on 2026-12-26.

The stable catalog is the `.claude-plugin/marketplace.json` on the branch `stable`. It lists **all four** plugins, because
a dependency is looked up in the marketplace of the plugin that declares it. Each entry is pinned to a release:

```json
{
  "name": "sdd-engineering",
  "source": {
    "source": "git-subdir",
    "url": "https://github.com/Donetello/dev-digest-ai-marketplace.git",
    "path": "plugins/sdd-engineering",
    "ref": "sdd-engineering--v1.0.0",
    "sha": "<40-character commit SHA of that tag>"
  }
}
```

The branch shares no history with `main` and holds nothing but this catalog and a README. To move the channel, change `ref`
and `sha` of the released plugins in one commit on `stable`, check it with `claude plugin validate . --strict`, install from it
and run the smoke test. Moving it back is a new commit too, never a force push. The workflows do not run on this branch.

| Date | Commit on `stable` | sdd-engineering | the three others | Checked |
|---|---|---|---|---|
| 2026-12-26 | `3be7d80` | 1.0.0 | 1.0.0 | installed from GitHub in an empty configuration: no errors, files equal to the tags; smoke test 2 of 2 on the tag |

With both fields set, `sha` decides what is installed and `ref` tells the reader what it is.

**Dependencies are less pinned than they look.** A range such as `^1.0.0` resolves to the highest matching tag, so the
stable `sdd-engineering` may receive a newer `1.x` of a dependency than the stable entry names. After installing, compare
the versions in `claude plugin list` with the stable catalog. If a dependency must stay fixed, that has to be solved in the
range of a new consumer release.

## Go back to a verified version

There is no rollback command. Going back means changing the channel:

```bash
claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace --scope project --prune -y
claude plugin marketplace add https://github.com/Donetello/dev-digest-ai-marketplace.git#stable --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
claude plugin list --json
```

`--prune` also removes the dependencies that were installed only for this plugin; without it two copies of each stay
installed. Then `/reload-plugins` or a new session, and run the smoke test.

To return to the current channel, do the same the other way round, after the fixed version is released.

**What happens to your data.** These plugins keep nothing in the plugin data folder. Specs, plans, the retro ledger and
`INSIGHTS.md` are files in your repository: uninstalling does not touch them, and going back does not undo them. Files
written by a newer version may use a newer format; the changelog says so when that is the case. Code that the workflow
changed is restored with git, not with a plugin version.

**A bad release** is repaired by a higher version, not by moving its tag; the stable channel stays on, or returns to, the
last good release. For a dangerous one follow [SECURITY.md](SECURITY.md#a-dangerous-release).

### Smoke test

In the project where the plugin is installed:

1. `claude plugin list --json` has no `errors` for the four plugins, and the versions are the expected ones.
   A dependency resolved from a tag is listed with a suffix, for example `1.0.0-c8ad6583e1f8`; compare the part before it.
2. The agents `sdd-engineering:spec-creator`, `research-tools:researcher` and
   `architecture-review:architecture-reviewer` are offered.
3. The smoke cases pass on the same version. The cases load the dependencies from this repository, so they run in a checkout
   of the release, not against the installed copy:

   ```bash
   git switch --detach sdd-engineering--v1.0.0
   claude plugin eval . --eval-dir plugins/sdd-engineering/evals --tag smoke --runs 1 --ablation none \
     --scaffold --trust-plugin --no-publish
   ```

   `--trust-plugin` says that you trust this code; without it the command asks, and stops where it cannot ask. Two cases, $0.29
   on 2026-12-26.
4. In the project itself, ask for a spec of a small feature: `sdd-engineering:spec-creator` answers with questions.

### Rehearsal log

Record each rehearsal: date, versions before and after, the commands used, the smoke result, what surprised you.

| Date | From -> to | Smoke test | Notes |
|---|---|---|---|
| 2026-12-26 | sdd-engineering 1.0.0 -> 1.1.0, current channel | seven evals once and the new one twice on 1.1.0 before the release, all passed | "Update" commands, in a worktree of another repository. The three dependencies stayed at 1.0.0; settings, specs and code of the project unchanged. A spec request with a requirement nobody can check yet gave `Unfinished: US-3 ...` and no offer to approve |
| 2026-12-26 | sdd-engineering 1.1.0 -> 1.0.0, `stable` at `3be7d80` | 2 of 2 on the tag `sdd-engineering--v1.0.0`, $0.28 | "Go back" commands, same project. No errors; all installed files equal the 1.0.0 tags; the agents are offered; specs and code unchanged. Step 4 of the smoke test was not repeated: 1.0.0 had written a spec, a plan and the code of a feature there the same day |

What the rehearsal showed:

- `marketplace add` leaves the current channel in `extraKnownMarketplaces` of `.claude/settings.json`. It does no harm: only
  the plugins of the stable channel are enabled.
- A spec written by 1.1.0 keeps its `Unfinished:` line, which 1.0.0 does not know. Such a spec is still `Status: draft`, and
  1.0.0 plans only from an approved one.

## When dependencies do not resolve

| Seen in | Message or type | Meaning |
|---|---|---|
| `claude plugin list --json`, `errorDetails[].type` | `dependency-unsatisfied` | the dependency is not installed or is disabled |
| the same | `dependency-version-unsatisfied` | installed, but outside the range |
| `claude plugin install` | `has conflicting version requirements` | no version satisfies all ranges |
| `claude plugin install` | `Looking up the released versions of ... failed` | the marketplace was added in the short form and SSH to GitHub does not work: remove it and add the HTTPS address |
| `claude plugin install` | `has no git tag satisfying` | the tag is missing or named differently |

## Repository settings

Set on 2026-12-26. Nobody can bypass the rulesets, the maintainer included.

| Where | Rule |
|---|---|
| tags `*--v*` | no update, no deletion; new tags can be created |
| `main` | changes only through a pull request with green `plugins` and `site` (the jobs of `validate`); no force push, no deletion |
| `stable` | no force push, no deletion; a direct push of a new commit is allowed, that is how the channel moves |
| Security | private vulnerability reporting is on |
| Pages | the source is "GitHub Actions" |

An approval is not required: the repository has one maintainer, and GitHub does not let the author approve their own pull
request. With a second maintainer, turn on one approval and the review from code owners in the ruleset of `main`.

Look at the rules: `gh api repos/Donetello/dev-digest-ai-marketplace/rulesets`.
