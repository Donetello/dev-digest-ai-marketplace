# Consolidation

An agent-written log decays: near-duplicates multiply, and entries about refactored code become wrong. Run this when the user
asks, or suggest it when a file passes about 150 entries. The decision is the user's: propose, do not apply silently.

1. List candidates: entries that mention files, commands or versions that no longer exist. Verify each against the code.
2. Merge near-duplicates into one entry; keep the earliest date and refresh the evidence.
3. Answered `Open Questions` move to the matching section.
4. Promote stable rules that always apply to the project's agent instructions; keep the detail in the journal.
5. Trim `Session Notes` older than about three months to one line each, or drop them.
6. Move entries that are true but rarely needed to `INSIGHTS-archive.md` next to the file.
7. Where entries conflict or you are unsure, mark them `[REVIEW NEEDED]` instead of choosing.
8. The user commits the result separately, so that a bad consolidation can be rolled back.
