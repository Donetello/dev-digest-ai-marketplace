# Cost baseline

What one short run of the SDD workflow costs, one optimisation, and whether quality survived it.

> **Result:** one optimisation was measured. It made no measurable difference: the median cost is 5% lower, which is within the
> spread of the baseline. A number appears here only together with the run it comes from.

## Scenario

Fixed; changing it starts a new baseline. One small feature, in two steps, each an eval case of `sdd-engineering` with the
tag `cost`:

| Step | Case | Starts from | Produces |
|---|---|---|---|
| 1 | `spec-without-implementation-details` | a request with all answers in it | `spec.md` |
| 2 | `plan-from-approved-spec` | a prepared approved spec and the execution mode | `plan.md` |

Step 2 does not use the spec of step 1, so that a longer spec in one run does not change the cost of the plan. **A workflow**
is run N of both cases together. Implementation is not part of the scenario: its cost depends on the feature, not on the
prompts.

## Protocol

1. Commit the plugin. Record the SHA; no local changes. Wait five minutes after any other run of these agents, so that every
   set starts with a cold cache.
2. Run from the root of the repository, always with the same models, runs and concurrency:

   ```bash
   claude plugin eval . --eval-dir plugins/sdd-engineering/evals --tag cost --runs 5 -j 2 \
     --model claude-opus-5-6 --judge-model claude-haiku-5-5 --ablation none \
     --scaffold --allow-tools Write Edit --no-publish --trust-plugin --keep-temp --output-dir <folder>
   ```

   `--model` sets the main session. The agents keep the model from their own frontmatter (`opus`; `sonnet` for `researcher`).
3. Read the numbers before the temp folder is cleaned:
   `node scripts/eval-metrics.mjs <folder>/aggregate-result.json --out docs/cost/<name>.json`. Cost, latency and score come
   from the eval result; tokens and calls from the session transcripts, nested subagents included. The judge's cost is left out.
4. Do not discard runs, except for infrastructure failures (rate limit, network): count and list those separately, and repeat
   the whole set.
5. Change **one thing**. Same model, same routing, same eval set, same Claude Code version.
6. Repeat steps 1 to 4 and compare.

Cost is what Claude Code reports, computed from list prices. It is an estimate, not an invoice, and it is not what a
subscription is charged.

**Cost per successful workflow** = total cost of all runs / number of runs that passed the quality gate. Failed runs are
paid for too, so a cheaper run that fails more often is not cheaper.

## Quality gate

- Every deterministic grader passes in every run.
- The pass rate is not lower than in the baseline.
- No new critical error: an invented requirement; a spec without acceptance criteria; a plan that misses a criterion; a
  question to the user that the agent answered itself; a file written outside the documented place.
- The negative cases still pass: an unrelated request does not start the workflow.

The optimisation is **accepted** if the gate is green and cost or latency went down by more than the spread of the baseline
runs. If the difference is within the spread, the result is "no measurable difference", and that is what gets written.

## Baseline

The author's email was replaced in all commits before the first push. The SHAs in this file are the ones after that; the
content of each commit is the one that was measured.

| Field | Value |
|---|---|
| Plugin and commit SHA | `sdd-engineering`, a commit before the release of 1.0.0, `f12615c8c55bd5126998e35b33de2ebf2957a2c8` |
| Models | main session and SDD agents `claude-opus-5-6`, `researcher` `claude-sonnet-5-6`, judge `claude-haiku-5-5` |
| Claude Code version | 2.1.358, Windows 11 |
| Date, cases x runs | 2026-12-26, 2 x 5, two at a time, cold cache |
| Raw numbers | [cost/baseline.json](cost/baseline.json) |

| Metric, one workflow | Median | Min - max |
|---|---|---|
| Input tokens | 36 | 36 - 38 |
| Output tokens | 23 850 | 22 544 - 25 000 |
| Cache write tokens | 81 091 | 77 838 - 114 941 |
| Cache read tokens | 296 689 | 274 165 - 299 671 |
| API calls | 17 | 17 - 18 |
| Tool calls | 32 | 31 - 36 |
| Cost per run, USD | 1.022 | 0.981 - 1.164 |
| Latency, s (both steps added) | 212 | 202 - 223 |

| Step | Median cost, USD | Min - max | Median latency, s | Passed |
|---|---|---|---|---|
| request to spec | 0.651 | 0.584 - 0.741 | 143 | 5 of 5 |
| approved spec to plan | 0.398 | 0.371 - 0.423 | 72 | 5 of 5 |

Pass rate: 5 of 5. Critical errors: none. Infrastructure failures: none.
**Cost per successful workflow: $1.046** ($5.232 / 5).

The first run is the most expensive one: runs share the cached start of an agent's prompt, which lives for five minutes, and
the first one has to write it (10 400 tokens for the planner, 16 900 for `spec-creator`). The other four lie between $0.98
and $1.07.

### The first attempt

The same set was measured 16 minutes earlier on `3ae29e1`, with identical prompts
([cost/baseline-old-grader.json](cost/baseline-old-grader.json)): median $1.025 and 218 s, so the measurement repeats. It is
not the baseline, because only 3 of 5 passed and the grader `what-not-how` was at fault: it rejected two specs that only
named existing files as facts about the product. The grader was repaired in `f12615c` and checked on saved specs, three times
each: it accepts the five real ones (15 of 15; the old wording 9 of 15) and rejects two with a planted function or library (6
of 6).

### Where the money goes

Mean of the five runs, USD, from the transcripts; `researcher` ($0.04) is left out:

| Part | Output | Cache write | Cache read |
|---|---|---|---|
| spec: `spec-creator` | 0.215 | 0.181 | 0.027 |
| spec: main session | 0.039 | 0.145 | 0.008 |
| plan: `implementation-planner` | 0.134 | 0.083 | 0.011 |
| plan: main session | 0.034 | 0.125 | 0.008 |

## Optimisation

**First idea, dropped:** move templates and details out of the agent prompts, or remove what they say twice. A prompt is cheap
here: 2 500 tokens less in `spec-creator` save about 1% of a workflow, far below the spread, and both steps need the template
anyway.

**Candidate:** do not read a finished document again. In every run `spec-creator` reads the whole spec it has just written, and
then the main session reads the same spec, and later the plan, although it only has to pass on the agent's summary. The
calls right after these reads write up to $0.12 per workflow to the cache, 12%.

**Why it may work:** the text is already in the context of the agent that wrote it, and the owner reads the file, not the main
session. **Why it may not:** the second look may be what catches mistakes, so the quality gate decides; and part of the $0.12
is other text that is written to the cache in any case.

**Change:** `8d8c943dd21ccc5096fbfbb2855a82c428d2dc4e`, `agents/spec-creator.md` and `agents/implementation-planner.md`. The
self-check works on the text in the context, with `grep` for what is counted. The agent's last message asks the main session
to pass on the summary and not to open the file. Measured on 2026-12-26 with the same models, cases, runs, concurrency and
Claude Code version, cold cache. Raw numbers: [cost/after-no-rereading.json](cost/after-no-rereading.json).

| Metric (median) | Before | After | Difference | Before, min - max | After, min - max |
|---|---|---|---|---|---|
| Cost per run, USD | 1.022 | 0.971 | -0.051 (-5%) | 0.981 - 1.164 | 0.911 - 1.130 |
| Latency, s | 212 | 209 | -3 (-1%) | 202 - 223 | 203 - 215 |
| Input + cache tokens | 380 566 | 359 396 | -21 170 (-6%) | 374 563 - 389 144 | 349 375 - 364 692 |
| Output tokens | 23 850 | 23 712 | -138 (-1%) | 22 544 - 25 000 | 22 819 - 24 951 |
| API calls | 17 | 16 | -1 | 17 - 18 | 16 - 17 |
| Tool calls | 32 | 29 | -3 | 31 - 36 | 26 - 29 |
| Pass rate | 5 of 5 | 5 of 5 | none | | |
| Critical errors | 0 | 0 | none | | |
| **Cost per successful workflow** | $1.046 | $0.992 | -$0.054 (-5%) | | |

**Decision: not accepted as a saving - no measurable difference.** The rule above asks for more than the spread of the
baseline, $0.18 and 21 s; the difference is $0.05 and 3 s. A permutation test on the cost of the ten runs says the same (p = 0.30).

**What stays in the plugin:** the agents do not open their finished file again. The request to the main session was removed after
the measurement: it was mostly not followed, and the main session's look at the file is the only independent one before
the owner's. This final combination was not measured, and no saving is claimed for it.

**What the transcripts show:**

- `spec-creator` followed the change in 5 of 5 runs. Its cache writes fell from $0.150 - $0.174 to $0.113 - $0.139 in runs 2 to 5,
  about $0.04 per spec. This part of the effect is real, but small next to the variation of a whole workflow.
- The main session still opened the file in 7 of 10 runs: always for the spec, twice for the plan. In three of the five spec
  runs the agent left the request out of its message; in the other runs the main session mostly checked anyway. Where it did
  not, a plan step cost about $0.03 less.
- `implementation-planner` had not re-read its plan before the change either.
- No re-read led to a correction, in any of the twenty runs before and after.

**Quality:** all graders passed, the negative case `unrelated-request-stays-out` passed once on the changed plugin, and in
all ten specs every ID is defined, traced and has its `Verify:` line. Claude also read the requirements of the five new
specs and the three plans nobody opened again, and found no critical error. The cases `*-asks-before-writing`, `run-plan-without-tests`
and `verifier-rejects-false-tick` were not repeated.
