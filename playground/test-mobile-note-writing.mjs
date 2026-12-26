import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
try {
  const page = await browser.newPage({viewport: {width: 375, height: 812}, hasTouch: true});
  page.setDefaultTimeout(7500);
  await page.goto(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
  const editor = page.locator('.editor [contenteditable="true"]').first();
  const actions = page.locator('.tufte-playground-actions');
  const notes = {};
  for (const kind of ['sidenote', 'marginnote']) {
    const wrapper = editor.locator('[data-kind="' + kind + '"]').first();
    const content = wrapper.locator('.tufte-note-content');
    await content.waitFor();
    assert.equal(await wrapper.locator('input[type="checkbox"]').count(), 0);
    await content.locator('[data-lexical-text]').first().tap();
    const marker = 'MOBILE-' + kind.toUpperCase();
    await page.keyboard.insertText(marker);
    await content.getByText(marker, {exact: false}).waitFor();
    notes[kind] = marker;
  }
  const [saved] = await Promise.all([
    page.waitForEvent('download'), actions.getByRole('button', {name: 'Save JSON'}).click(),
  ]);
  const [reopen] = await Promise.all([
    page.waitForEvent('filechooser'), actions.getByRole('button', {name: 'Open JSON'}).click(),
  ]);
  await reopen.setFiles(await saved.path());
  await actions.getByText('JSON document opened.', {exact: true}).waitFor();
  for (const [kind, marker] of Object.entries(notes)) {
    assert.match(await editor.locator('[data-kind="' + kind + '"]').first().textContent(), new RegExp(marker));
  }
  const [publication] = await Promise.all([
    page.waitForEvent('download'), actions.getByRole('button', {name: 'Export HTML'}).click(),
  ]);
  const html = await readFile(await publication.path(), 'utf8');
  for (const marker of Object.values(notes)) assert.ok(html.includes(marker));

  await actions.getByRole('button', {name: 'Preview Articles'}).click();
  const iframe = page.locator('iframe[title="Article preview"]');
  assert.equal(await iframe.getAttribute('sandbox'), 'allow-same-origin');
  const frame = page.frameLocator('iframe[title="Article preview"]');
  for (const [kind, marker] of Object.entries(notes)) {
    const note = frame.locator('.' + kind).filter({hasText: marker});
    await note.waitFor({state: 'attached'});
    assert.equal(await note.isVisible(), false);
    const toggleId = await note.evaluate(element => element.previousElementSibling?.id);
    assert.ok(toggleId);
    await frame.locator('label[for="' + toggleId + '"]').tap();
    await note.waitFor();
  }
  console.log('Mobile note writing passed: direct touch editing, JSON reopen, HTML, and reader-only preview toggles.');
} finally {
  await browser.close();
}
