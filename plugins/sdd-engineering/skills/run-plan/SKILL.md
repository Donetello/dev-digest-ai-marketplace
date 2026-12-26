---
name: run-plan
description: Use when the user asks to implement, continue or finish an existing Implementation Plan file (plan.md) - "/sdd-engineering:run-plan <path to plan.md>", "implement the plan", "continue the plan". Not for writing a spec or a plan, and not for a change that has no plan file.
argument-hint: "<path to plan.md> [extra instructions]"
---

# Run a plan

You are the main session: you start agents, run the checks, and keep the list of findings. The agents read and write the
code. Everything you read stays in your context to the end, so read only what this file names.

Agents used here, by their full names:

| Agent | Role |
|---|---|
| `sdd-engineering:implementer` | writes the code of one pass, fixes findings |
| `sdd-engineering:plan-verifier` | checks the code against the plan and the acceptance criteria |
| `architecture-review:architecture-reviewer` | independent review of boundaries and placement |

If one of them is not available, say which plugin is missing and stop before section 2: a run without its review gate is
not this workflow. The spec and the plan are written before, by `sdd-engineering:spec-creator` and
`sdd-engineering:implementation-planner`, which the user starts separately.

Asking to implement a plan approves it. Extra instructions about *how* to build go into every implementer prompt; ones
that change *what* is built belong in the spec and the plan: stop and say so.

## 1. Start

1. No path given: look for `plan.md` files under the project's spec folder (default `specs/`). One unfinished plan: name it
   and use it. Several or none: ask.
2. The plan was written in this chat: tell the user in one sentence that a new chat is cheaper, because every step here
   reads this chat again, and give the ready command. Go on here only if they say so.
3. Of the plan read the header, **Project checks**, **Execution**, **Verification** and **Open questions**
   (`grep -nE '^#{2,3} ' <plan>` gives the lines), not the tasks. An open question that blocks a task, or a `spec.md` next
   to it with `Status: draft`: stop and ask.
4. `git status --short` and `git rev-parse --short HEAD`. Files already changed are not part of this work: name them to
   every agent. If the plan mentions one of them, ask the user first.
5. Steps already ticked: go on from the first unticked task. If that work is committed, give the reviewers the commit
   before it as their base.

## 2. Implement

One `implementer` gets one pass of **at most five tasks**. Lanes of one wave in **Execution** start in one message; passes
of one lane, and waves, go one after another, each with a fresh agent. Without an **Execution** table cut the tasks into
passes yourself.

> Plan: `<path>`. Wave `<n>`, lane `<X>`: tasks `<a-b>`. Already done: `<...>`. Not part of this change: `<files or none>`.

`PARTIAL` because tasks are left: a fresh agent with those. A decision is missing: do not start what depends on it, ask
the user.

## 3. Check

After the last wave, not between waves, run the commands of the plan's **Verification** table once.

- All pass: section 4.
- One fails because of this change: an `implementer` in fix mode with the failing lines, then the command again. Review
  only green code. A failure that comes from the user's own changed files, or that the plan lists as known, is reported,
  not fixed.
- One cannot run here (no Docker, no browser): it goes to the final message as not checked.
- **The project has no test command**, or the named one does not exist: do not invent one and do not add a test framework.
  Go on to section 4, tell both reviewers, and let the final message start with `INCOMPLETE: not tested`. Never call such a
  run verified.

## 4. Review gate

On one code state, start both agents in one message. Neither gets the other's result or your opinion of the code.

- `sdd-engineering:plan-verifier`: plan path, spec path, files that are not part of this change.
- `architecture-review:architecture-reviewer`: the list of changed files without the user's own ones, plan path.

Then look yourself at the criteria with `Verify: demonstration`, if the app can be started with a command the project
documents, and only at those. What you did and saw stands in for the verifier's `Not verifiable`. What does not work is a
finding like any other.

The gate is passed when the verifier has no `Not met` row and the reviewer has no `critical` or `major` finding.

## 5. Fix rounds, at most three

Make one list of open findings: ID, location, what is required, what was observed, severity. Drop duplicates.

| Finding | What happens |
|---|---|
| `Not met`, `critical`, `major` | must be fixed |
| `minor` | goes along in round 1; never starts a round by itself |
| `pre-existing`, `Extra` | final message only |
| The plan's design or the requirement is wrong | stop that finding, ask the user |

While something must be fixed, one round is:

1. A fresh `implementer`: plan path, "Fix mode", the findings, the files that are not part of this change. Never fix in
   this session: its context is the most expensive one.
2. The checks of section 3.
3. A re-review, only by the reviewers that had a finding in this round: a fresh agent of the same type with "Re-check after
   fixes", its open findings word for word, the fix report and the files the fix changed.
4. Update the list: closed, still open, new. The implementer answered "does not hold": when the reviewer agrees, closed;
   when not, it is **disputed** - off the list, to the user with both arguments.

A finding that survived two fixes also goes to the user. What is open after round three goes to the user with the reason.

## 6. Finish

If the fixes touched code that the plan-verifier has not seen since, let it re-check once; what it finds then goes to the
user, not into another round. Then tell the user, in their language: what works now; the verifier's conclusion and counts;
findings fixed, by round; disputed and open findings; what was not checked; deviations from the plan.

Never commit, push, or change a `Status:` line unless asked.
