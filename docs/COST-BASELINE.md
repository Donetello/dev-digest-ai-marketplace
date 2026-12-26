# Cost baseline

What one short run of the SDD workflow costs, one optimisation, and whether quality survived it.

> **Status:** the baseline is measured, the optimisation is not made yet. One grader has to be repaired before the two can be
> compared, see [Pass rate](#pass-rate). A number appears here only together with the run it comes from.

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
| Plugin and commit SHA | `sdd-engineering` 1.0.0 (untagged), `84f20a6773ac7ff1d46de1af09aadc8d967069ac` |
| Models | main session and SDD agents `claude-opus-5-6`, `researcher` `claude-sonnet-5-6`, judge `claude-haiku-5-5` |
| Claude Code version | 2.1.358, Windows 11 |
| Date, cases x runs | 2026-12-26, 2 x 5, two at a time |
| Raw numbers | [cost/baseline-old-grader.json](cost/baseline-old-grader.json) |

| Metric, one workflow | Median | Min - max |
|---|---|---|
| Input tokens | 36 | 34 - 38 |
| Output tokens | 24 717 | 24 588 - 27 907 |
| Cache write tokens | 80 112 | 76 280 - 119 956 |
| Cache read tokens | 298 794 | 256 426 - 331 155 |
| API calls | 18 | 16 - 18 |
| Tool calls | 30 | 28 - 38 |
| Cost per run, USD | 1.025 | 1.016 - 1.272 |
| Latency, s (both steps added) | 218 | 202 - 237 |

| Step | Median cost, USD | Min - max | Median latency, s | Passed |
|---|---|---|---|---|
| request to spec | 0.636 | 0.614 - 0.830 | 143 | 3 of 5 |
| approved spec to plan | 0.389 | 0.384 - 0.441 | 76 | 5 of 5 |

**Cost per successful workflow: $1.792** ($5.377 for five runs, three of them successful). Infrastructure failures: none.

The first run is the most expensive one in both steps: runs share the cached start of an agent's prompt, which lives for five
minutes, and the first one has to write it (10 400 tokens for the planner, 16 900 for `spec-creator`).

### Pass rate

As measured: 3 of 5. Both failures are the `llm` grader `what-not-how`, which rejected two specs with three votes each. Read
by a person, both specs hold only observable behaviour. They name `src/server.js` and `src/orders.js` as facts about the
product, which the criterion allows and which the three accepted specs do as well. So this is noise of the grader on a long
text, not a defect of `spec-creator`. Critical errors found: none.

The result is not corrected by hand. Until the grader is repaired, pass rate and cost per successful workflow say more about
the judge than about the workflow, and cannot decide on an optimisation. Cost, latency and tokens do not depend on it.

## Optimisation

**What the pilot run shows** (one run, 2026-12-26, before the baseline; it says where to look, not what is saved): $1.16 for
both steps, 17 API calls. The first call of `spec-creator` carries 22 400 tokens, about 8 000 of them its own prompt. After
writing the spec it reads the whole file again: 7 300 more tokens to cache and one more call.

**Candidate:** move the spec, plan and report templates and the rarely needed details out of the agent prompts into
references that are read when needed. The rules stay in the prompt.

**Why it may work:** an agent carries its prompt through every step, also through steps that do not need the template.
**Why it may not:** the file is read anyway in every run that writes, and reading it costs a step. Both steps of this scenario
write, so the alternative is to remove what the prompt says twice, or the second reading of the finished file.

**Change (commit, files):** not made yet.

| Metric (median) | Before | After | Difference | Spread of the baseline |
|---|---|---|---|---|
| Cost per run, USD | 1.025 | not measured yet | | 1.016 - 1.272 |
| Latency, s | 218 | not measured yet | | 202 - 237 |
| Input + cache tokens | 378 942 | not measured yet | | 343 839 - 437 166 |
| API calls | 18 | not measured yet | | 16 - 18 |
| Pass rate | 3 of 5 (grader noise) | not measured yet | | |
| Critical errors | 0 | not measured yet | | |
| **Cost per successful workflow** | $1.792 (grader noise) | not measured yet | | |

**Decision:** open.
