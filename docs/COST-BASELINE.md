# Cost baseline

What one short run of the SDD workflow costs, one optimisation, and whether quality survived it.

> **Not measured yet.** The tables are empty on purpose. A number appears here only together with the run it comes from.

## Scenario

Fixed; changing it starts a new baseline. A user asks for a spec and a plan for one small feature:

1. `sdd-engineering:spec-creator` gets the request and the prepared answers, and writes `spec.md`.
2. `sdd-engineering:implementation-planner` gets the approved spec and the prepared answers, and writes `plan.md`.

The request, the answers and the starting repository are stored as eval cases of `sdd-engineering`, so that every run
starts from the same state. Implementation is not part of the scenario: its cost depends on the feature, not on the
prompts.

## Protocol

1. Commit the plugin. Record the SHA; no local changes.
2. Fix the model by its full ID, the Claude Code version, the eval set and the limits.
3. Run every case at least 5 times. Do not discard runs, except for infrastructure failures (rate limit, network): count
   and list those separately.
4. Read tokens, calls, cost and latency from the JSON result and the session transcript, subagents included. Say which one
   a number comes from.
5. Change **one thing**. Same model, same routing, same eval set, same Claude Code version.
6. Repeat step 3 and compare.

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

**Candidate:** move the spec, plan and report templates and the rarely needed details out of the agent prompts into
references that are read when needed. The rules stay in the prompt.

**Why it may work:** an agent carries its prompt through every step, also through steps that do not need the template.
**Why it may not:** the file is read anyway in most runs, and reading it costs a step.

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
