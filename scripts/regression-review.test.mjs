import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {runChecks} from './regression-review.mjs';

for (const buildCode of [0, 7]) {
 test('browser step '+(buildCode ? 'stops after failed build' : 'runs after successful build'), t => {
  const directory = mkdtempSync(join(tmpdir(), 'tufte-review-test-'));
  t.after(() => rmSync(directory, {recursive: true, force: true}));
  const commands = [
   [process.execPath, '-e', 'console.log("build evidence"); process.exit('+buildCode+')'],
   [process.execPath, '-e', 'console.log("browser evidence")']
  ];
  const {results, skipped, durationMs, outcome} = runChecks(commands, directory, directory, () => {});
  assert.deepEqual(skipped, buildCode ? [commands[1]] : []);
  assert.equal(outcome, buildCode ? 'failed' : 'passed');
  assert.ok(durationMs >= 0);
  assert.ok(results.every(step => step.durationMs >= 0 && step.durationMs <= durationMs));
  assert.deepEqual(results.map(result => result.exitCode), buildCode ? [7] : [0, 0]);
  assert.match(readFileSync(results[0].log, 'utf8'), /build evidence/);
  const browserLog = join(directory, 'step-2.log');
  assert.equal(existsSync(browserLog), buildCode === 0);
  if (!buildCode) assert.match(readFileSync(browserLog, 'utf8'), /browser evidence/);
 });
}
