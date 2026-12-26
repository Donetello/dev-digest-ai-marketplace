# Security

A plugin is code and instructions that run with the rights of the person who installs it. Review it like code.

## Rules for every change

- **No secrets.** No keys, tokens, passwords, `.env` files or real customer data, also not in examples, evals or manifests.
  A plugin that needs a credential asks for it through `userConfig` and never stores it in a file here.
- **No absolute paths and no personal data.** They leak names and break on every other machine. Use the variables in
  [PLUGIN-GUIDELINES.md](PLUGIN-GUIDELINES.md#names-and-references).
- **Least access.** Read-only agents get no `Write` or `Edit`. Every added tool, hook, script or network call is named in
  the plugin's README and in the pull request.
- **Hooks and scripts:** plain readable source, no minified or downloaded code, no network unless that is the purpose, no
  writes outside the repository and documented output files. Input is untrusted: no `eval`, no command built from input.
- **Prompts that read foreign text** (diffs, issues, web pages, model output) say that it is data, not instructions.
- **A guard is not a sandbox.** A hook that checks a path or a command lowers the chance of a mistake. Do not describe it as
  protection against a hostile prompt.

`node scripts/check-plugins.mjs` looks for the common shapes of secrets and absolute paths. It does not replace reading.

## Third-party skills

Before adding or updating one: read all of it, scripts included; check the licence allows redistribution; record origin,
licence, copyright and local changes in `THIRD-PARTY-NOTICES.md`; copy it, never fetch it at run time. No licence means it
is not shipped.

## A dangerous release

Dangerous means: it leaks data, destroys files, runs something it should not, or carries a secret.

1. **Stop the spread.** If a good earlier version exists, make the plugin's entry in the current channel point at it, or
   remove the entry. Check that the stable channel does not point at the bad version; move it back if it does.
2. **Revoke first, clean later.** A published secret is compromised: revoke it now. Deleting the commit does not help.
3. **Fix forward.** Release a patch with a higher version. Do not move or reuse the bad tag: people who have that version
   get nothing new when only the tag moves. Delete the bad tag only if a dependency range can still resolve to it, and say
   so in the changelog.
4. **Tell users** in a GitHub security advisory: affected versions, what could have happened, the commands to update or to
   return to the stable channel ([RELEASES.md](RELEASES.md#go-back-to-a-verified-version)), and what to check on their side.
5. **Add the case** that would have caught it to the checks or evals.

## Report a problem

Use GitHub private vulnerability reporting: **Security** tab of the repository, **Report a vulnerability**. Do not open a
public issue. Include the plugin, its version and how to reproduce it. (Maintainer: this has to be enabled once in the
repository settings.)
