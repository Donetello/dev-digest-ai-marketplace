# Cost baseline

What one short run of the SDD workflow costs, one optimisation, and whether quality survived it.

> **Status:** the baseline is measured, the optimisation is not made yet. A number appears here only together with the run it
> comes from.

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

| Field | Value |
|---|---|
| Plugin and commit SHA | `sdd-engineering` 1.0.0 (untagged), `58d93b1b9730dd030676063d450d21c6b55a9cc0` |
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

The same set was measured 16 minutes earlier on `84f20a6`, with identical prompts
([cost/baseline-old-grader.json](cost/baseline-old-grader.json)): median $1.025 and 218 s, so the measurement repeats. It is
not the baseline, because only 3 of 5 passed and the grader `what-not-how` was at fault: it rejected two specs that only
named existing files as facts about the product. The grader was repaired in `58d93b1` and checked on saved specs, three times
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

**Change (commit, files):** not made yet.

| Metric (median) | Before | After | Difference | Spread of the baseline |
|---|---|---|---|---|
| Cost per run, USD | 1.022 | not measured yet | | 0.981 - 1.164 |
| Latency, s | 212 | not measured yet | | 202 - 223 |
| Input + cache tokens | 380 566 | not measured yet | | 374 563 - 389 144 |
| API calls | 17 | not measured yet | | 17 - 18 |
| Pass rate | 5 of 5 | not measured yet | | |
| Critical errors | 0 | not measured yet | | |
| **Cost per successful workflow** | $1.046 | not measured yet | | |

**Decision:** open.
