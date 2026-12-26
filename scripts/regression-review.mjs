import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {closeSync, existsSync, mkdtempSync, openSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');

function loadCases() {
 const cases = JSON.parse(read('scripts/regression-cases.json'));
 const errors = read('docs/ERROR_LOG.md');
 const prevention = read('docs/ERROR_PREVENTION.md');
 const {scripts} = JSON.parse(read('package.json'));
 for (const [errorId, review] of Object.entries(cases)) {
  assert.match(errorId, /^E\d+$/);
  assert.match(review.prevention, /^M\d+$/);
  assert.match(errors, new RegExp('^## '+errorId+' ', 'm'), 'Missing error '+errorId);
  const item = prevention.split(/\r?\n/).find(line =>
   line.startsWith('## '+review.prevention+' ') || line.startsWith('| '+review.prevention+' |'));
  assert.ok(item, 'Missing prevention '+review.prevention);
  const errorEntry = errors.split(new RegExp('^## '+errorId+' ', 'm'))[1].split(/^## /m)[0];
  assert.ok(errorEntry.includes(review.prevention), errorId+' must reference '+review.prevention);
  assert.ok(review.checks.length, errorId+' has no checks');
  for (const [program, ...args] of review.checks) {
   const path = args.at(-1);
   assert.ok((program === 'pnpm' && args.length === 1 && Object.hasOwn(scripts, path)) ||
    (program === 'node' && (args.length === 1 || (args.length === 2 && args[0] === '--test')) &&
      /^(scripts|tests|packages)\/[\w./-]+\.mjs$/.test(path) && !path.split('/').includes('..') &&
      existsSync(join(root, path))), errorId+' has an invalid check: '+[program, ...args].join(' '));
   if (program === 'node' && path.endsWith('-browser.mjs')) {
    assert.deepEqual(review.checks[0], ['pnpm', 'build'], errorId+' must build before browser checks');
   }
  }
 }
 return cases;
}

export function runChecks(checks, evidenceDir, cwd, report = console.log) {
 const startedAt = performance.now();
 const results = [];
 for (const [program, ...args] of checks) {
  const file = join(evidenceDir, 'step-'+(results.length + 1)+'.log');
  const output = openSync(file, 'w');
  report('$ '+[program, ...args].join(' '));
  const stepStartedAt = performance.now();
  let result;
  try {
   result = spawnSync(program, args, {cwd, stdio: ['ignore', output, output]});
  } finally {
   closeSync(output);
  }
  results.push({
   command: [program, ...args],
   durationMs: Math.round(performance.now() - stepStartedAt),
   exitCode: result.status,
   signal: result.signal,
   error: result.error?.message,
   log: file
  });
  if (result.status !== 0) break;
 }
 return {
  results,
  skipped: checks.slice(results.length),
  durationMs: Math.round(performance.now() - startedAt),
  outcome: results.some(result => result.exitCode !== 0) ? 'failed' : 'passed'
 };
}

function main(args) {
 const cases = loadCases();
 const [errorId, phase = 'after'] = args;
 if (args.length === 1 && errorId === '--check') {
  console.log('Regression review: '+Object.keys(cases).length+' registered E/M cases verified.');
  return;
 }
 if (args.length === 1 && errorId === '--list') {
  for (const [id, review] of Object.entries(cases)) console.log(id+' '+review.prevention);
  return;
 }
 if (!Object.hasOwn(cases, errorId) || !['before', 'after'].includes(phase) || args.length > 2) {
  console.error('Usage: pnpm review:regression --list | <E-ID> [before|after]');
  process.exitCode = 2;
  return;
 }
 const review = cases[errorId];
 const directory = mkdtempSync(join(tmpdir(), 'tufte-regression-'));
 const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
 const evidence = {
  errorId, preventionId: review.prevention, phase,
  timestamp: new Date().toISOString(),
  commit: git('rev-parse', 'HEAD'),
  dirty: !!git('status', '--porcelain'),
  platform: process.platform, node: process.version,
  ...runChecks(review.checks, directory, root)
 };
 const report = join(directory, 'result.json');
 writeFileSync(report, JSON.stringify(evidence, null, 2)+'\n');
 console.log('Evidence: '+report);
 const last = evidence.results.at(-1);
 if (last.exitCode !== 0) {
  console.error('Failed: '+last.command.join(' ')+' — see '+last.log);
  process.exitCode = last.exitCode ?? 1;
 }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
 main(process.argv.slice(2));
}
