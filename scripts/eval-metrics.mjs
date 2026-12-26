// Tokens, calls, cost and latency of `claude plugin eval` runs, for docs/COST-BASELINE.md. Read-only except for --out.
//   node scripts/eval-metrics.mjs <aggregate-result.json> [--out <file.json>]
// Run the evals with --keep-temp: tokens and calls are in the transcripts, which are deleted otherwise.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const METRICS = [
  ['input', 'Input tokens'], ['output', 'Output tokens'], ['cacheWrite', 'Cache write tokens'], ['cacheRead', 'Cache read tokens'],
  ['apiCalls', 'API calls'], ['toolCalls', 'Tool calls'], ['costUsd', 'Cost, USD'], ['seconds', 'Latency, s'],
];
const zero = () => Object.fromEntries(METRICS.map(([key]) => [key, 0]));

/** Adds up the model calls of one session, subagents included. A call is written as several lines with one message ID. */
export function readTranscripts(texts) {
  const calls = new Map();
  const tools = new Set();
  for (const text of texts) {
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const { type, message } = JSON.parse(line);
      if (type !== 'assistant' || !message?.usage || message.model === '<synthetic>') continue;
      calls.set(message.id, message); // the last line has the final output count
      for (const block of message.content) if (block.type === 'tool_use') tools.add(block.id);
    }
  }
  const total = { ...zero(), apiCalls: calls.size, toolCalls: tools.size, models: [...new Set([...calls.values()].map((m) => m.model))].sort() };
  for (const { usage } of calls.values()) {
    total.input += usage.input_tokens ?? 0;
    total.output += usage.output_tokens ?? 0;
    total.cacheWrite += usage.cache_creation_input_tokens ?? 0;
    total.cacheRead += usage.cache_read_input_tokens ?? 0;
  }
  return total;
}

function transcriptsOf(tracePath) {
  const root = join(dirname(tracePath), '../config/projects');
  if (!existsSync(root)) throw new Error(`no transcripts next to ${tracePath}: run the evals with --keep-temp, and this script before the temp folder is cleaned`);
  return readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.jsonl')).map((f) => readFileSync(join(root, f), 'utf8'));
}

/** One record per run. The cost of the judge is not a cost of the workflow and is left out. */
export function collect(result, read = transcriptsOf) {
  if (result.partial) throw new Error(`the eval stopped early (${result.partialReason}): its numbers cannot be compared`);
  return result.cases.flatMap((c) => c.arms.with.map((run, i) => {
    if (run.skippedPaidGraders) throw new Error(`${c.name}, run ${i + 1}: graders were skipped`);
    return {
      case: c.name, run: i + 1, passed: run.passed, error: run.error ?? null,
      failed: run.graders.filter((g) => !g.passed).map((g) => g.name),
      ...readTranscripts(read(run.tracePath)),
      costUsd: run.costUsd - (run.judgeCostUsd ?? 0), seconds: run.durationSeconds,
    };
  }));
}

/** A workflow is run N of every case together; it is successful when all of them passed. */
export function workflows(records) {
  const byRun = Map.groupBy(records, (r) => r.run);
  const cases = new Set(records.map((r) => r.case)).size;
  return [...byRun.entries()].map(([run, parts]) => {
    if (parts.length !== cases) throw new Error(`run ${run} does not have every case`);
    const sum = zero();
    for (const part of parts) for (const key of Object.keys(sum)) sum[key] += part[key];
    return { run, passed: parts.every((p) => p.passed), ...sum };
  });
}

export const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const show = (key, value) => (key === 'costUsd' ? value.toFixed(3) : String(Math.round(value)));

export function report(records) {
  const table = (title, rows) => [
    `### ${title}`, '', '| Metric | Median | Min - max |', '|---|---|---|',
    ...METRICS.map(([key, label]) => {
      const values = rows.map((r) => r[key]);
      return `| ${label} | ${show(key, median(values))} | ${show(key, Math.min(...values))} - ${show(key, Math.max(...values))} |`;
    }), '',
    `Pass rate: ${rows.filter((r) => r.passed).length}/${rows.length}`, '',
  ];
  const flows = workflows(records);
  const good = flows.filter((f) => f.passed).length;
  const spent = flows.reduce((sum, f) => sum + f.costUsd, 0);
  const problems = records.filter((r) => !r.passed || r.error);
  return [
    ...table('Workflow', flows),
    `Cost per successful workflow: ${good ? `$${(spent / good).toFixed(3)}` : 'no run was successful'} ($${spent.toFixed(3)} / ${good})`, '',
    ...[...Map.groupBy(records, (r) => r.case)].flatMap(([name, rows]) => table(name, rows)),
    `Models: ${[...new Set(records.flatMap((r) => r.models))].join(', ')}`,
    ...problems.map((r) => `- ${r.case}, run ${r.run}: ${r.error ?? `failed ${r.failed.join(', ')}`}`),
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--out');
  const out = at >= 0 ? args.splice(at, 2)[1] : null;
  if (args.length !== 1 || (at >= 0 && !out)) {
    console.error('usage: node scripts/eval-metrics.mjs <aggregate-result.json> [--out <file.json>]');
    process.exit(1);
  }
  const result = JSON.parse(readFileSync(args[0], 'utf8'));
  const records = collect(result);
  console.log(report(records));
  if (out) {
    mkdirSync(dirname(resolve(out)), { recursive: true });
    const plugins = result.suite.plugins.map(({ name, version }) => ({ name, version }));
    writeFileSync(out, `${JSON.stringify({ startedAt: result.startedAt, claudeVersion: result.claudeVersion, plugins, runs: records }, null, 2)}\n`);
  }
}
