# Compatibility

| Requirement | Version | Why |
|---|---|---|
| Claude Code | >=2.1.110 | first version that installs dependencies declared in `plugin.json` |
| `engineering-paved-path` | ^1.0.0 | rules for the plan and the code |
| `research-tools` | ^1.0.0 | `researcher` for the spec |
| `architecture-review` | ^1.0.0 | the review gate |
| Node.js | >=20 | the write-scope hook and the retro script; without `node` on the PATH every file edit shows a hook error |
| git | any recent | the state of the change is read from git |
| Network, credentials | none | |

Checked with Claude Code 2.1.358 on Windows 11. macOS and Linux are expected to work and have not been checked yet.

## Newer features, only if you use them

| Feature | Claude Code |
|---|---|
| `claude plugin install` reports a version conflict of dependencies as `range-conflict` | 2.1.113 |
| Version ranges are honoured when the marketplace was added as a local folder with a git repository | 2.1.196 |
| `claude plugin update` also installs dependencies that a new version added | 2.1.319 |
| `claude plugin eval`, to run the evals of this plugin | 2.1.269 |

Evals that grant a shell need an OS sandbox, which native Windows does not have. The cases shipped here do not need one.
