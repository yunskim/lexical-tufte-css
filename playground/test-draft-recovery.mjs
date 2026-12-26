import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
try {
  const page = await browser.newPage({viewport: {width: 375, height: 812}});
  page.setDefaultTimeout(8000);
  const url = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
  await page.goto(url);
  const editor = page.locator('.editor [contenteditable="true"]').first();
  const actions = page.locator('.tufte-playground-actions');
  const status = actions.locator('.tufte-recovery-status');
  const open = actions.getByRole('button', {name: 'Local Draft Recovery'});
  async function append(text) {
    const paragraph = editor.locator('section > p').first();
    await paragraph.click();
    await page.keyboard.press('End');
    await page.keyboard.insertText(text);
  }
  function navigateProtected() {
    return page.evaluate(() => {
      const event = new Event('beforeunload', {cancelable: true});
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
  }

  assert.equal(await navigateProtected(), false);
  const [published] = await Promise.all([
    page.waitForEvent('download'), actions.getByRole('button', {name: 'Export HTML'}).click(),
  ]);
  await append(' PRIVATE-RECOVERY-TEXT');
  await status.filter({hasText: 'Recovery saved locally'}).waitFor();
  assert.equal(await navigateProtected(), true);
  assert.doesNotMatch(await readFile(await published.path(), 'utf8'), /PRIVATE-RECOVERY-TEXT/);

  // Another autosave can finish while the page scrolls to the recovery panel.
  const savedKey = await page.evaluate(() => Object.keys(localStorage).find(key =>
    key.startsWith('lexical-tufte-css:playground-recovery:') &&
    localStorage.getItem(key).includes('PRIVATE-RECOVERY-TEXT')));
  assert.ok(savedKey);
  const originalStorageMethod = await page.evaluate(() => {
    window.tufteOriginalStorageWrite = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('lexical-tufte-css:playground-recovery:')) {
        throw new DOMException('Injected storage quota failure', 'QuotaExceededError');
      }
      return window.tufteOriginalStorageWrite.call(this, key, value);
    };
    return typeof window.tufteOriginalStorageWrite;
  });
  assert.equal(originalStorageMethod, 'function');
  await append(' WRITE-MUST-FAIL');
  await status.filter({hasText: 'Injected storage quota failure'}).waitFor();
  await page.reload();
  assert.doesNotMatch(await editor.textContent(), /PRIVATE-RECOVERY-TEXT/);

  await append(' CURRENT-UNSAVED-TEXT');
  await open.click();
  const dialog = page.getByRole('dialog', {name: 'Local Draft Recovery'});
  await dialog.getByRole('combobox', {name: 'Recovery copy'}).selectOption(savedKey);
  await dialog.getByText('Recovery conflict', {exact: false}).waitFor();
  await dialog.getByText('Compare current and recovery JSON').click();
  await dialog.getByRole('heading', {name: 'Changed Fields'}).waitFor();
  assert.match(await dialog.locator('.tufte-recovery-differences').textContent(), /lexicalState.*\.text/);
  assert.match(await dialog.locator('pre').first().textContent(), /CURRENT-UNSAVED-TEXT/);
  const draft = await dialog.locator('pre').last().textContent();
  assert.match(draft, /PRIVATE-RECOVERY-TEXT/);
  assert.doesNotMatch(draft, /WRITE-MUST-FAIL/);
  const restore = dialog.getByRole('button', {name: 'Restore Selected Draft'});
  page.once('dialog', confirmation => confirmation.dismiss());
  await restore.click();
  assert.match(await editor.textContent(), /CURRENT-UNSAVED-TEXT/);
  page.once('dialog', confirmation => confirmation.accept());
  await restore.click();
  await actions.getByText('Local draft restored.', {exact: true}).waitFor();
  assert.match(await editor.textContent(), /PRIVATE-RECOVERY-TEXT/);
  assert.doesNotMatch(await editor.textContent(), /CURRENT-UNSAVED-TEXT/);
  await Promise.all([
    page.waitForEvent('download'), actions.getByRole('button', {name: 'Save JSON'}).click(),
  ]);
  assert.equal(await navigateProtected(), false);
  await open.click();
  assert.ok(await dialog.getByRole('combobox').locator('option').count() >= 3);
  const emptyURL = new URL(url);
  emptyURL.searchParams.set('emptyEditor', 'true');
  await page.goto(emptyURL.href);
  assert.equal(await navigateProtected(), false);
  const [emptyFile] = await Promise.all([
    page.waitForEvent('filechooser'), actions.getByRole('button', {name: 'Open JSON'}).click(),
  ]);
  const sample = await readFile(new URL('./overlay/packages/lexical-playground/src/plugins/tufte-sample.json', import.meta.url));
  await emptyFile.setFiles({name: 'sample.json', mimeType: 'application/json', buffer: sample});
  await actions.getByText('JSON document opened.', {exact: true}).waitFor();
  assert.equal(await navigateProtected(), false);
  console.log('Playground draft recovery passed: dirty state, quota failure, reload, conflict, comparison, restore, save and private/public separation.');
} finally {
  await browser.close();
}
