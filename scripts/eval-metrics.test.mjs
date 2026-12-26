import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collect, median, readTranscripts, report, workflows } from './eval-metrics.mjs';

const line = (id, output, content = [], model = 'opus') => JSON.stringify({
  type: 'assistant', message: { id, model, content, usage: { input_tokens: 2, output_tokens: output, cache_creation_input_tokens: 10, cache_read_input_tokens: 100 } },
});
const tool = (id) => ({ type: 'tool_use', id });

test('a call written as several lines counts once, with its last numbers; subagents are added', () => {
  const main = [line('a', 1, [tool('t1')]), line('a', 7, [tool('t2')]), JSON.stringify({ type: 'user' }), ''].join('\n');
  assert.deepEqual(readTranscripts([main, line('b', 3, [], 'sonnet')]), {
    input: 4, output: 10, cacheWrite: 20, cacheRead: 200, apiCalls: 2, toolCalls: 2, costUsd: 0, seconds: 0, models: ['opus', 'sonnet'],
  });
});

const run = (passed, costUsd) => ({ passed, costUsd, judgeCostUsd: 0.01, durationSeconds: 10, tracePath: 'x', graders: [{ name: 'g', passed }] });
const result = { partial: false, cases: [
  { name: 'spec', arms: { with: [run(true, 1.01), run(true, 2.01)] } },
  { name: 'plan', arms: { with: [run(true, 0.51), run(false, 0.51)] } },
] };

test('the judge is not a cost of the workflow, and failed runs are paid for too', () => {
  const records = collect(result, () => [line('a', 1)]);
  assert.deepEqual(records.map((r) => +r.costUsd.toFixed(6)), [1, 2, 0.5, 0.5]);
  assert.deepEqual(workflows(records).map((w) => [w.passed, +w.costUsd.toFixed(6), w.apiCalls]), [[true, 1.5, 2], [false, 2.5, 2]]);
  assert.match(report(records), /Cost per successful workflow: \$4\.000 \(\$4\.000 \/ 1\)/);
  assert.match(report(records), /- plan, run 2: failed g/);
});

test('numbers that cannot be compared are refused', () => {
  assert.throws(() => collect({ ...result, partial: true, partialReason: 'cost_ceiling' }), /cost_ceiling/);
  assert.throws(() => workflows([{ case: 'a', run: 1 }, { case: 'b', run: 2 }]), /every case/);
});

test('median of odd and even counts', () => assert.deepEqual([median([3, 1, 2]), median([4, 1, 2, 3])], [2, 2.5]));
