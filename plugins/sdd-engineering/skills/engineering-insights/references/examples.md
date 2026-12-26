# Good and bad entries

## Good - Recurring Errors & Fixes
```
- **Migration script does nothing on Windows and exits 0** · 2026-03-04 · confirmed
  The API answers 500 because the tables are missing. Cause: the guard `import.meta.url === \`file://${process.argv[1]}\``
  never matches on Windows (`file:///D:/...` vs `file://D:\...`). Compare with `pathToFileURL(process.argv[1]).href`.
  Evidence: src/db/migrate.ts.
```
Exact symptom, root cause, fix, evidence; one finding.

## Good - What Doesn't Work
```
- **Trusting the exit code of the migration script** · 2026-03-04 · confirmed
  It is 0 even when nothing ran (see Recurring Errors & Fixes). List the tables instead.
```
A dead end and a way to notice it.

## Good - Open Questions
```
- **Should the two copies of the API types be merged?** · 2026-03-10 · open
  They already differ in three files. Next step: compare them type by type and see which side is newer.
```

## Bad - do not write
- "Use async/await carefully." - generic, no evidence.
- "The server uses Fastify." - the README and the code say so.
- "Fixed a typo in the README." - trivial.
- A key, a token, a path inside somebody's home folder - secret or personal.
- A second entry about the same migration bug - extend the first one with an `Update` line.

## Where it goes
- Found while working on the API, but the setup script has the same bug: the root journal, with a pointer in the API's one.
- A quirk of one package: the journal of that package, if it has one; otherwise the root.
