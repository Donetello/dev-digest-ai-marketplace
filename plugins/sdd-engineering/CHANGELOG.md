# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [1.1.0] - 2026-12-26

### Added

- `spec-creator` does not call a spec finished while a requirement has no acceptance criterion. It names the requirement in a
  new header line, `Unfinished:`, and asks the owner to say what will be checked or to take it out. A spec without open
  requirements says `Unfinished: none`. Specs written by 1.0.0 have no such line and stay valid.
- Eval `spec-unfinished-without-criterion`.

### Changed

- The install command uses the HTTPS address of the marketplace.

## [1.0.0] - 2026-12-26

### Added

- Agents `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`.
- Skills `run-plan` (in DevDigest: `implement`), `workflow-retro`, `engineering-insights`.
- Hook that keeps `spec-creator` and `implementation-planner` to the files they own.
- Behaviour evals, one of them negative.
- Behaviour for projects without a test command.
