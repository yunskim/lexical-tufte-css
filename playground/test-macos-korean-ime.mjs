import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {chromium} from 'playwright';

assert.equal(process.platform, 'darwin', 'This test requires the native macOS input source.');
const endpoint = new URL(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
assert.ok(['127.0.0.1', 'localhost'].includes(endpoint.hostname));
const helper = fileURLToPath(new URL('native-korean-input.swift', import.meta.url));
const runSwift = promisify(execFile);
await runSwift('swift', [helper, '--preflight']);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  headless: false,
});
try {
  for (const mode of ['space', 'shortcut']) {
    await verifyInput(mode);
  }
} finally {
  await browser.close();
}

async function verifyInput(mode) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(endpoint.href);
  const editor = page.locator('.editor [contenteditable=true]').first();
  const paragraph = editor.locator(':scope > section > p').first();
  const actions = page.locator('.tufte-playground-actions');
  const initial = await paragraph.innerText();
  await page.bringToFront();
  await paragraph.click();
  await paragraph.evaluate(node => {
    const leaf = document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode();
    getSelection().collapse(leaf, 0);
    window.compositions = [];
    window.keys = [];
    for (const type of ['keydown', 'keyup']) {
      document.addEventListener(type, event => {
        if (event.isTrusted && event.target.contains(node)) {
          window.keys.push({type, code: event.code, composing: event.isComposing,
            shortcut: event.metaKey && event.shiftKey});
        }
      }, true);
    }
    for (const type of ['compositionstart', 'compositionupdate', 'compositionend']) {
      document.addEventListener(type, event => {
        if (!event.target.contains(node)) return;
        window.compositions.push({type, text: event.data, trusted: event.isTrusted});
      }, true);
    }
  });
  assert.equal(await editor.evaluate(node => document.hasFocus() && document.activeElement === node), true);
  const cdp = await browser.newBrowserCDPSession();
  const processes = await cdp.send('SystemInfo.getProcessInfo');
  const {id} = processes.processInfo.find(process => process.type === 'browser');
  const {stdout} = await runSwift('swift', [helper, String(id), mode]);
  await page.waitForFunction(() => window.keys.some(key => key.type === 'keyup' && key.code === 'Space'));
  const {events, keys} = await page.evaluate(() => ({events: window.compositions, keys: window.keys}));
  console.log(mode, browser.version(), stdout.trim(), JSON.stringify(events));
  // Brave also reports isTrusted=false for compositionend in a plain contenteditable.
  // Require trusted starts, syllable updates and the physical-key state transition.
  const phases = events.filter(event => event.type !== 'compositionupdate');
  assert.deepEqual(phases.map(event => event.type),
    ['compositionstart', 'compositionend', 'compositionstart', 'compositionend']);
  assert.ok(events.every(event => event.type === 'compositionend' || event.trusted));
  assert.equal(phases[1].text, '한');
  assert.equal(phases[3].text.trimEnd(), '글');
  const updates = events.filter(event => event.type === 'compositionupdate');
  assert.deepEqual([...new Set(updates.map(event => event.text.trimEnd()))], ['ㅎ', '하', '한', 'ㄱ', '그', '글']);
  const boundary = mode === 'shortcut' ? 'KeyX' : 'Space';
  const transition = keys.filter(key => key.code === boundary);
  assert.deepEqual(transition.map(key => [key.type, key.composing]), [['keydown', true], ['keyup', false]]);
  assert.equal(transition[0].shortcut, mode === 'shortcut');
  assert.equal(await paragraph.locator('s, [class*="Strikethrough"]').count(), 0);
  assert.equal(await paragraph.innerText(), '한글 ' + initial);
  assert.equal(await page.getByPlaceholder('Filter document elements…').count(), 0);
  const download = async name => {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      actions.getByRole('button', {name, exact: true}).click(),
    ]);
    return readFile(await file.path());
  };
  const json = await download('Save JSON');
  assert.match(json.toString(), /한글 /);
  const html = await download('Export HTML');
  assert.match(html.toString(), /한글 /);
  const [file] = await Promise.all([
    page.waitForEvent('filechooser'),
    actions.getByRole('button', {name: 'Open JSON', exact: true}).click(),
  ]);
  await file.setFiles({name: 'korean-ime.json', mimeType: 'application/json', buffer: json});
  await actions.getByText('JSON document opened.', {exact: true}).waitFor();
  assert.equal(await paragraph.innerText(), '한글 ' + initial);
  assert.deepEqual(await download('Export HTML'), html);
  assert.deepEqual(errors, []);
  console.log('macOS Korean IME in Brave: composition, commit, JSON reopen, identical HTML passed.');
  await page.close();
}
