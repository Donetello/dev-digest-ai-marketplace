# Compatibility

| Requirement | Version | Why |
|---|---|---|
| Claude Code | >=2.1.110 | first version that installs dependencies declared in `plugin.json` |
| `engineering-paved-path` | ^1.0.0 | skills for areas where the repository has no written rules |
| Operating system | any that Claude Code supports | no scripts |
| git | any recent | the change scope is read from git |
| Network, credentials | none | |

Checked with Claude Code 2.1.358 on Windows 11. macOS and Linux are expected to work and have not been checked yet.

## Newer features, only if you use them

| Feature | Claude Code |
|---|---|
| `claude plugin install` reports a version conflict of dependencies as `range-conflict` | 2.1.113 |
| Version ranges are honoured when the marketplace was added as a local folder with a git repository | 2.1.196 |
| `claude plugin update` also installs dependencies that a new version added | 2.1.319 |
