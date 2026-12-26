---
name: engineering-insights
description: Keeps a project's INSIGHTS.md journal of non-obvious findings - dead ends, recurring errors and fixes, tool and OS quirks, unwritten conventions, open questions. Use when the user asks to record, read or clean up insights, or when the repository already has an INSIGHTS.md and the finished task produced a significant finding that is not in it. Not for every task, not for repositories without an INSIGHTS.md unless the user asks, and not for facts already in the code or its documentation.
---

# Engineering insights

An `INSIGHTS.md` holds what cost somebody time and cannot be read from the code. It lies in the repository root, and in a
package or module folder when the project keeps one there. The project's own instructions about the journal come first;
this skill fills in what they leave open.

**No `INSIGHTS.md` in the repository:** ask the user before creating the first one, and say where it would go. Then use
[references/insights-template.md](references/insights-template.md).

## 1. Reading

1. Pick the files: the module the task is about, and the root one when the task crosses modules.
2. List the entry titles first (`grep -nE '^- \*\*' <file>`), then open the entries that touch the task. Do not read the
   whole journal "to be safe".
3. An entry is dated: check it against the code before you rest a decision on it.
4. Say in one line which entries you take into account, or that none is relevant.

## 2. What counts

| What happened | Section |
|---|---|
| A non-obvious approach worked | `What Works` |
| An approach or hypothesis failed: dead end, antipattern | `What Doesn't Work` - the most valuable one |
| A convention or decision missing from code and docs | `Codebase Patterns` |
| A quirk of a dependency, tool, version or OS | `Tool & Library Notes` |
| The same error a second time, plus its fix | `Recurring Errors & Fixes` |
| Something could not be resolved or confirmed | `Open Questions` |
| A significant block of work finished | `Session Notes` (dated, only if significant) |

If it fits two sections, pick the one a future reader would search first; never write it twice. Write only if ALL are true:

- **Significant:** it would have prevented a wrong change, a dead end, or roughly ten minutes of rediscovery.
- **New:** it is not in the journal, the agent instructions, the README, or obvious from the code.
- **Concrete:** you can state symptom, cause and action, with evidence.

Never: typos, formatting, routine edits, generic advice, secrets, personal data, absolute paths of one machine. **If nothing
passes, write nothing** - that is the normal result of routine work. One task gives at most five entries.

## 3. Writing

1. Read the target file again: it may have changed, and you have to look for duplicates.
2. The finding is already there: do not add a second entry. Comment on the first one (below), if you have something new.
3. Route by module: the nearest `INSIGHTS.md` to the files concerned; what crosses modules goes to the root; a cause in A
   with a symptom in B is written in A, with a one-line pointer in B.
4. Add the entry under the right heading. **Never overwrite, reorder, reformat or remove existing text**:
   - use Edit as a pure insertion: the new text contains the old text unchanged, plus your addition;
   - a template placeholder (`_..._`) may be replaced by the first real entry;
   - never use Write on an existing journal, nor the shell.
5. Verify: the entry count (`grep -c '^- \*\*' <file>`) grew only by what you added.
6. Tell the user in one line what was recorded and where.

### Entry format

```
- **<short title>** · YYYY-MM-DD · confirmed|suspected
  Symptom -> cause -> what to do. Evidence: <file path / command / error text>.
  Update YYYY-MM-DD: <only when new evidence or a correction exists>
```

One finding per entry, one to three lines, readable without context. Entries follow the language and the headings the file
already uses; code and error text stay as they are. Good and bad ones: [references/examples.md](references/examples.md).

### Commenting on an entry

Add `Update YYYY-MM-DD: ...` directly under an entry you relied on when your work confirmed it in a new context, narrowed or
extended it, refuted it (say why, keep the original), or answered an open question. No comment if you merely read it.

## 4. Keeping it healthy

Past about 150 entries, or when one section bloats, tell the user and suggest
[references/consolidation.md](references/consolidation.md). Do not prune on your own.
