import assert from 'node:assert/strict';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
try {
  for (const width of [375, 1280, 320, 768]) {
    const page = await browser.newPage({viewport: {width, height: 850}, hasTouch: width < 768,
      colorScheme: width === 320 ? 'dark' : 'light'});
    page.setDefaultTimeout(6500);
    page.setDefaultNavigationTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
    const toolbar = page.getByRole('toolbar', {name: 'Editor toolbar'});
    const menu = page.locator('.dropdown:has(> .tufte-menu-group)');
    const open = async name => {
      await toolbar.getByRole('button', {name: 'More', exact: true}).click();
      assert.equal(await menu.getByRole('button', {name: /^(Underline|Highlight|Strikethrough|Subscript)$/}).count(), 0);
      await menu.getByRole('button', {name, exact: true}).click();
    };
    const check = async (id, target) => {
      await target.waitFor();
      const box = await target.boundingBox();
      assert.ok(box.x >= -1 && box.x + box.width <= width + 1, id + JSON.stringify(box));
      if (process.env.TUFTE_VISUAL_EVIDENCE) await page.screenshot({path: process.env.TUFTE_VISUAL_EVIDENCE + '/' + id + width + '.png'});
    };
    await page.locator('.tufte-count').filter({hasText: 'characters'}).waitFor();
    await open('Table of Contents');
    const outline = page.getByRole('navigation', {name: 'Document outline'});
    await check('outline', outline);
    const sections = page.locator('.tufte-document section > h2');
    assert.equal(await outline.locator('[data-level=H2]').count(), await sections.count());
    await outline.locator('[data-level=H2]').last().click();
    await page.waitForFunction(() => [...document.querySelectorAll('.tufte-document section > h2')].at(-1).contains(getSelection().anchorNode));
    await open('Keyboard Shortcuts');
    await check('keys', page.locator('.tufte-key-help'));
    await page.keyboard.press('Escape');
    await open('Find & Replace');
    const search = page.locator('.find-replace-panel');
    await check('find', search);
    await search.getByLabel('Search text').fill('handouts');
    await search.getByLabel('Replace text').fill('replaced-in-test');
    await search.getByRole('button', {name:'Replace current match'}).click();
    await page.locator('.tufte-document').getByText(/replaced-in-test/).first().waitFor();
    await page.waitForFunction(() => !!document.activeElement.closest('.find-replace-panel'));
    await page.keyboard.press('Escape');
    await search.waitFor({state: 'hidden'});
    await open('Focus Mode');
    const exit = page.getByRole('button', {name:'Exit Focus Mode'});
    await check('focus', exit);
    assert.equal(await toolbar.getByRole('button').count(), 1);
    await exit.click();
    await toolbar.getByRole('button', {name:'More'}).waitFor();
    const link = page.locator('.tufte-document section p a').first();
    await link.click();
    const popover = page.locator('.link-editor:has(.link-view)');
    await check('link', popover);
    await popover.getByRole('button', {name: 'Edit link'}).click();
    await page.getByLabel('Link URL').fill('https://example.org/test');
    await page.getByRole('button', {name: 'Apply link'}).click();
    await page.locator('.tufte-document a[href="https://example.org/test"]').first().waitFor();
    await popover.getByRole('button', {name: 'Remove link'}).click();
    await page.locator('.tufte-document a[href="https://example.org/test"]').waitFor({state:'detached'});
    assert.deepEqual(errors, []);
    console.log('Writing tools passed at ' + width + 'px');
    await page.close();
  }
} finally { await browser.close(); }
