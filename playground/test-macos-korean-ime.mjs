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
  const modes = process.argv.includes('--blocks') ? ['blocks'] : ['space', 'shortcut'];
  for (const mode of modes) {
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
  await page.evaluate(() => document.fonts.ready);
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
  const input = runSwift('swift', [helper, String(id), mode]);
  if (mode === 'blocks') {
    const probe = async () => {
      await page.waitForFunction(() => window.keys.some(key => key.type === 'keyup' && key.code === 'KeyF'), null, {polling: 10});
      await checkMarkedBlock(page, editor);
      input.child.stdin.end('commit\n');
    };
    try {
      await Promise.race([probe(), input]);
    } catch (error) {
      console.error(await page.evaluate(() => [window.keys.at(-1), window.compositions.at(-1)]));
      input.child.stdin.end();
      await input.catch(() => {});
      throw error;
    }
  }
  const {stdout} = await input.catch(async error => {
    console.error(mode, await page.evaluate(() => ({
      focused: document.hasFocus(),
      lastKey: window.keys.at(-1),
      lastComposition: window.compositions.at(-1)?.type,
    })));
    throw error;
  });
  await page.waitForFunction(() => window.keys.some(key => key.type === 'keyup' && key.code === 'Space'));
  const {events, keys} = await page.evaluate(() => ({events: window.compositions, keys: window.keys}));
  console.log(mode, browser.version(), stdout.trim(), JSON.stringify(events));
  // Brave also reports isTrusted=false for compositionend in a plain contenteditable.
  // Require trusted starts, syllable updates and the physical-key state transition.
  const letters = ['KeyG', 'KeyK', 'KeyS', 'KeyR', 'KeyM', 'KeyF'];
  const expected = mode === 'shortcut' ? [...letters, 'KeyX', 'Space'] : [...letters, 'Space'];
  assert.deepEqual(keys.map(key => [key.type, key.code]),
    expected.flatMap(code => [['keydown', code], ['keyup', code]]),
    'Unexpected or missing native key during the two-set fixture');
  for (const key of keys) {
    if (key.type === 'keyup' && letters.includes(key.code)) {
      assert.ok(key.composing, 'Composition ended early at ' + key.code);
    }
  }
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
  if (mode === 'blocks') await checkBlockHistory(page, editor);
  const expectedText = await editor.innerText();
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
  assert.equal(await editor.innerText(), expectedText);
  assert.deepEqual(await download('Export HTML'), html);
  assert.deepEqual(errors, []);
  console.log('macOS Korean IME in Brave: composition, commit, JSON reopen, identical HTML passed.');
  await page.close();
}

async function dragFirstBelowSecond(page, editor) {
  const blocks = editor.locator(':scope > section').first().locator(':scope > p');
  await blocks.first().hover();
  const handle = page.locator('.draggable-block-menu > div.icon').first();
  const target = blocks.nth(1);
  const bounds = await target.boundingBox();
  await handle.dragTo(target, {targetPosition: {x: 40, y: bounds.height - 2}});
}

async function checkMarkedBlock(page, editor) {
  const before = await editor.textContent();
  await editor.evaluate(root => {
    // Use the registered command directly. Opening a context menu changes IME focus.
    const instance = root.__lexicalEditor;
    if (!instance.isComposing()) throw Error('Expected live Lexical composition');
    const command = [...instance._commands.keys()].find(item => item.type === 'OPERATE_TUFTE_BLOCK');
    const source = root.querySelector('section > p');
    const key = [...instance.getEditorState()._nodeMap.keys()].find(id => instance.getElementByKey(id) === source);
    if (!command || !key || !instance.dispatchCommand(command, {key, operation: 'down'})) {
      throw Error('Move command did not reach its handler');
    }
    window.dragTrace = [];
    for (const type of ['mousedown', 'dragstart', 'drop', 'dragend']) {
      document.addEventListener(type, event => window.dragTrace.push([type, instance.isComposing(), event.isTrusted]), true);
    }
  });
  assert.equal(await editor.textContent(), before);
  await dragFirstBelowSecond(page, editor);
  assert.deepEqual(await page.evaluate(() => window.dragTrace), [['mousedown', true, true]]);
  assert.ok(await editor.evaluate(root => root.__lexicalEditor.isComposing()), 'Drag ended marked text');
  assert.equal(await editor.textContent(), before);
}

async function checkBlockHistory(page, editor) {
  const blocks = editor.locator(':scope > section').first().locator(':scope > p');
  const [first, second, ...rest] = await blocks.allInnerTexts();
  const original = [first, second, ...rest];
  const moved = [second, first, ...rest];
  const copied = [second, first, first, ...rest];
  async function operate(label) {
    await blocks.nth(1).click({button: 'right'});
    for (const name of ['Editing', 'Block', label]) {
      await page.getByRole('menuitem', {name, exact: true}).click();
    }
  }
  async function history(name, expected) {
    await page.getByRole('toolbar', {name: 'Editor toolbar'}).getByRole('button', {name: 'More', exact: true}).click();
    await page.locator('.tufte-menu-group').getByRole('button', {name, exact: true}).click();
    assert.deepEqual(await blocks.allInnerTexts(), expected);
  }
  await dragFirstBelowSecond(page, editor);
  assert.deepEqual(await blocks.allInnerTexts(), moved);
  await operate('Duplicate Block');
  assert.deepEqual(await blocks.allInnerTexts(), copied);
  await operate('Delete Block');
  assert.deepEqual(await blocks.allInnerTexts(), moved);
  await history('Undo', copied);
  await history('Undo', moved);
  await history('Undo', original);
  await history('Redo', moved);
  await history('Redo', copied);
  await history('Redo', moved);
  await operate('Move Block Up');
  assert.deepEqual(await blocks.allInnerTexts(), original);
  console.log('IME move and drag guards, committed drag, duplicate, delete, Undo/Redo and move passed.');
}
