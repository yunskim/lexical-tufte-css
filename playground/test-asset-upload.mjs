import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const bytes = await readFile(new URL('../fixtures/tufte/upstream/img/rhino.png', import.meta.url));
const checksum = createHash('sha256').update(bytes).digest('hex');
const browser = await launchPlaygroundBrowser();
try {
  const page = await browser.newPage({viewport: {width: 375, height: 812}});
  page.setDefaultTimeout(7500);
  const url = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
  await page.goto(url);
  const editor = page.locator('.editor [contenteditable="true"]').first();
  const toolbar = page.getByRole('toolbar', {name: 'Editor toolbar'});
  const actions = page.locator('.tufte-playground-actions');
  const dialog = page.getByRole('dialog', {name: 'Insert Figure'});
  const file = dialog.getByLabel('Image file');
  const insert = dialog.getByRole('button', {name: 'Insert', exact: true});
  const message = dialog.locator('.tufte-upload-notice');
  async function openFigure() {
    await editor.locator('section > p').first().click();
    await toolbar.getByRole('button', {name: 'Insert', exact: true}).click();
    await page.getByRole('button', {name: 'Figure', exact: true}).click();
  }
  await openFigure();
  await file.setInputFiles({name: 'wrong.png', mimeType: 'image/png', buffer: Buffer.from('<svg onload="bad()"></svg>')});
  await dialog.getByRole('button', {name: 'Upload File'}).click();
  await message.filter({hasText: 'matching file type'}).waitFor();
  assert.equal(await insert.isEnabled(), false);
  await file.setInputFiles({name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(10 * 1024 * 1024 + 1)});
  await dialog.getByRole('button', {name: 'Upload File'}).click();
  await message.filter({hasText: '10 MiB'}).waitFor();
  await file.setInputFiles({name: 'rhino.png', mimeType: 'image/png', buffer: bytes});
  const endpoint = '**/__tufte-assets/upload';
  let held;
  await page.route(endpoint, route => { held = route; });
  await dialog.getByRole('button', {name: 'Upload File'}).click();
  await dialog.getByRole('progressbar', {name: 'Upload progress'}).waitFor();
  await dialog.getByRole('button', {name: 'Cancel Upload'}).click();
  await message.filter({hasText: 'Upload canceled'}).waitFor();
  if (held) await held.abort().catch(() => {});
  await page.unroute(endpoint);
  await page.route(endpoint, route => route.fulfill({status: 503, json: {error: 'Injected upload failure'}}), {times: 1});
  await dialog.getByRole('button', {name: 'Retry Upload'}).click();
  await message.filter({hasText: 'Injected upload failure'}).waitFor();
  await dialog.getByRole('button', {name: 'Retry Upload'}).click();
  await message.filter({hasText: 'Image uploaded'}).waitFor();
  assert.equal(await insert.isEnabled(), false, 'informative image requires alt');
  await dialog.getByLabel('Alt text').fill('Uploaded rhino');
  await dialog.getByLabel('Caption (optional)').fill('Uploaded caption');
  await insert.click();

  const uploaded = editor.getByRole('img', {name: 'Uploaded rhino'});
  await uploaded.waitFor();
  const src = '/tufte-assets/' + checksum + '.png';
  assert.equal(await uploaded.getAttribute('src'), src);
  const image = await page.request.get(new URL(src, url).href);
  assert.equal(image.headers()['content-type'], 'image/png');
  assert.deepEqual(await image.body(), bytes);
  const headers = {'content-type': 'image/png', origin: new URL(url).origin};
  const requestURL = new URL('/__tufte-assets/upload', url).href;
  const repeated = await page.request.post(requestURL, {headers, data: bytes});
  assert.equal(repeated.status(), 201);
  assert.equal((await repeated.json()).src, src);
  assert.equal((await page.request.post(requestURL, {headers, data: Buffer.from('<svg>not really png</svg>')})).status(), 415);
  assert.equal((await page.request.post(requestURL, {headers: {...headers, origin: 'https://outside.example'}, data: bytes})).status(), 403);

  const figure = editor.locator('figure').filter({has: page.getByRole('img', {name: 'Uploaded rhino'})});
  const caption = figure.locator('figcaption');
  await caption.click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' updated');
  assert.match(await caption.textContent(), /updated/);
  await caption.click({button: 'right'});
  await page.getByRole('menuitem', {name: 'Formatting & Layout', exact: true}).click();
  assert.equal(await page.getByRole('menuitem', {name: 'Move Image to Margin'}).count(), 0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await caption.click({button: 'right'});
  await page.getByRole('menuitem', {name: 'Editing', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Remove Figure Caption', exact: true}).click();
  assert.equal(await caption.count(), 0);
  async function format(target, name) {
    await target.click({button: 'right'});
    await page.getByRole('menuitem', {name: 'Formatting & Layout', exact: true}).click();
    await page.getByRole('menuitem', {name, exact: true}).click();
  }
  await format(uploaded, 'Figure: Full Width');
  assert.equal(await figure.getAttribute('data-width'), 'fullwidth');
  await format(uploaded, 'Move Image to Margin');
  const marginImage = editor.locator('[data-kind="marginnote"]').getByRole('img', {name: 'Uploaded rhino'});
  await marginImage.waitFor();
  assert.equal(await marginImage.getAttribute('src'), src);
  await format(marginImage, 'Move Margin Image to Body');
  assert.equal(await figure.getAttribute('data-width'), 'body');

  await openFigure();
  await dialog.getByLabel('Image URL').fill('/tufte-sample/img/rhino.png');
  assert.equal(await insert.isEnabled(), false);
  await dialog.getByLabel('Decorative image').check();
  await insert.click();
  await editor.locator('figure img[src="/tufte-sample/img/rhino.png"][alt=""]').waitFor();
  const [saved] = await Promise.all([
    page.waitForEvent('download'), actions.getByRole('button', {name: 'Save JSON'}).click(),
  ]);
  const document = JSON.parse(await readFile(await saved.path(), 'utf8'));
  assert.equal(document.assets.filter(asset => asset.sha256 === checksum).length, 1);
  assert.equal(document.assets.find(asset => asset.sha256 === checksum).id, 'upload-' + checksum);
  const [reopen] = await Promise.all([
    page.waitForEvent('filechooser'), actions.getByRole('button', {name: 'Open JSON'}).click(),
  ]);
  await reopen.setFiles(await saved.path());
  await actions.getByText('JSON document opened.', {exact: true}).waitFor();
  await editor.getByRole('img', {name: 'Uploaded rhino'}).waitFor();
  const [publication] = await Promise.all([
    page.waitForEvent('download'), actions.getByRole('button', {name: 'Export HTML'}).click(),
  ]);
  const html = await readFile(await publication.path(), 'utf8');
  assert.ok(html.includes('src="' + src + '"'));
  assert.ok(html.includes('alt="Uploaded rhino"'));
  assert.ok(html.includes('alt=""'));
  assert.doesNotMatch(html, /Uploaded caption|blob:/);
  console.log('Playground upload passed: MIME/size, cancel, retry, stable asset, decorative alt, caption, JSON and publication.');
} finally {
  await browser.close();
}
