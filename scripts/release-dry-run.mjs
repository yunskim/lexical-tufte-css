import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const args = process.argv.slice(2);
assert.ok(new Set(args).size === args.length &&
  args.every(arg => arg === '--with-blog' || arg === '--first-stable'),
  'Usage: pnpm release:dry-run [--first-stable] [--with-blog]');
const firstStable = args.includes('--first-stable');
const root = fileURLToPath(new URL('../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'tufte-release-dry-run-'));
const inputs = ['.changeset', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml',
  'tsconfig.base.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'licenses', 'packages',
  'examples', 'fixtures', 'scripts', 'tests'];
const excluded = new Set(['node_modules', 'dist', 'build', 'coverage']);
const run = (command, ...args) => execFileSync(command, args, {
  cwd: scratch,
  stdio: 'inherit',
  // Avoid a terminal-size probe when this runs with output redirected on Apple Silicon.
  env: {...process.env, COLUMNS: process.env.COLUMNS || '80', LINES: process.env.LINES || '24'},
});
const manifest = name => JSON.parse(readFileSync(join(scratch, 'packages', name, 'package.json'), 'utf8'));
const {fixed: [packageNames]} = JSON.parse(readFileSync(join(root, '.changeset/config.json'), 'utf8'));
const names = packageNames.map(name => name.split('/').at(-1));

try {
  for (const name of inputs) {
    cpSync(join(root, name), join(scratch, name), {
      recursive: true,
      filter: path => path === join(root, name) ||
        (!basename(path).startsWith('.') && !excluded.has(basename(path))),
    });
  }
  const before = manifest(names[0]).version;
  if (firstStable) {
    assert.match(before, /^0\./, 'The first stable rehearsal needs a pre-1.0 source version.');
    writeFileSync(join(scratch, '.changeset', 'first-stable-rehearsal.md'),
      '---\n"' + packageNames[0] + '": major\n---\n\nRehearse the first stable release.\n', {flag: 'wx'});
  }
  // Supply local history for generated changelog entries.
  run('git', 'init', '-q', '-b', 'main');
  run('git', 'add', '.changeset');
  run('git', '-c', 'user.name=Tufte Dry Run', '-c', 'user.email=dry-run@example.invalid',
    '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'Prepare local candidate');
  run('pnpm', 'install', '--frozen-lockfile');
  if (!firstStable) run('pnpm', 'exec', 'changeset', 'pre', 'enter', 'next');
  run('pnpm', 'exec', 'changeset', 'version');
  const candidate = manifest(names[0]).version;
  assert.notEqual(candidate, before);
  if (firstStable) assert.equal(candidate, '1.0.0');
  else assert.match(candidate, /^\d+\.\d+\.\d+-next\.\d+$/);
  for (const name of names) {
    assert.equal(manifest(name).version, candidate, name + ' release version');
    assert.equal(manifest(name).private, true, name + ' private package');
  }
  console.log('Candidate ' + candidate + ' across ' + names.length + ' packages.');
  run('pnpm', 'package:check');
  if (args.includes('--with-blog')) run(process.execPath, 'tests/blog-example-browser.mjs');
} finally {
  rmSync(scratch, {recursive: true, force: true});
}
