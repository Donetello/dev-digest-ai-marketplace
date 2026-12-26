# Cost baseline

What one short run of the SDD workflow costs, one optimisation, and whether quality survived it.

> **Not measured yet.** The tables are empty on purpose. A number appears here only together with the run it comes from.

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

1. Commit the plugin. Record the SHA; no local changes.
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
| Plugin and commit SHA | not measured yet |
| Model | not measured yet |
| Claude Code version | not measured yet |
| Date, cases x runs | not measured yet |

| Metric | Median | Min - max |
|---|---|---|
| Input tokens | not measured yet | |
| Output tokens | not measured yet | |
| Cache write tokens | not measured yet | |
| Cache read tokens | not measured yet | |
| API calls | not measured yet | |
| Tool calls | not measured yet | |
| Cost per run, USD | not measured yet | |
| Latency | not measured yet | |

Pass rate: not measured yet. Critical errors: not measured yet. **Cost per successful workflow: not measured yet.**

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
| Cost per run, USD | not measured yet | | | |
| Latency | not measured yet | | | |
| Input + cache tokens | not measured yet | | | |
| API calls | not measured yet | | | |
| Pass rate | not measured yet | | | |
| Critical errors | not measured yet | | | |
| **Cost per successful workflow** | not measured yet | | | |

**Decision:** open.
