import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {});
try {
  for (const width of [320, 375, 768, 1280]) {
    const page = await browser.newPage({viewport: {width, height: 800}, hasTouch: width < 768, colorScheme: width < 768 ? 'dark' : 'light'});
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(60000);
    await page.goto(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
    const group = page.getByRole('toolbar', {name: 'Editor toolbar'});
    const button = name => group.getByRole('button', {name, exact: true});
    const click = name => width < 768 ? button(name).tap() : button(name).click();
    await group.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const para = page.locator('.tufte-document section p').first();
    await para.click();
    await button('Paragraph').waitFor();
    const enabled = group.locator('button:visible:enabled');
    await enabled.first().focus();
    await page.keyboard.press('Home');
    const order = await enabled.evaluateAll(buttons => buttons.map(b => ({
      label: b.getAttribute('aria-label'), x: b.getBoundingClientRect().x,
      y: b.getBoundingClientRect().y,
    })).sort((a, b) => a.y - b.y || a.x - b.x).map(b => b.label));
    for (const label of order) {
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), label);
      await page.keyboard.press('ArrowRight');
    }
    await page.keyboard.press('ArrowLeft');
    assert.ok(await button('More').evaluate(node => node === document.activeElement));
    await para.click();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+ArrowRight');
    const selected = () => page.evaluate(() => getSelection().toString());
    const original = await selected();
    assert.ok(original);
    const sizes = await group.locator('button.tufte-quick:visible').evaluateAll(nodes =>
      nodes.map(node => {
        const {width, height, top} = node.getBoundingClientRect();
        const svg = node.querySelector('svg').getBoundingClientRect();
        return {width, height, top, icon: svg.width};
      }));
    assert.equal(sizes.length, width === 1280 ? 14 : width === 768 ? 9 : 7);
    const rows = await group.locator('button:visible').evaluateAll(nodes =>
      new Set(nodes.map(n => n.getBoundingClientRect().top)).size);
    assert.equal(rows, width < 768 ? 2 : 1);
    assert.equal(await group.getByRole('button').count(), sizes.length + 3);
    assert.deepEqual(await group.locator('.dropdown-button-text').allTextContents(),
      ['Paragraph', 'Insert', 'More']);
    assert.ok(sizes.every(s => s.width >= 35 && s.height >= 44 && s.icon > 0 && s.top === sizes[0].top));
    assert.ok(await group.evaluate(node => {
      const toolbar = node.closest('[role="toolbar"]');
      return toolbar.scrollWidth <= toolbar.clientWidth && toolbar.scrollHeight <= toolbar.clientHeight &&
        [...toolbar.querySelectorAll('.dropdown-button-text')].every(label =>
          label.clientHeight > 0 && label.scrollHeight <= label.clientHeight);
    }));
    await group.locator('button[aria-label="Sidenote"]:disabled').waitFor();
    for (const [name, format, pressed] of [
      ['Bold', 'Bold', true], ['Italic', 'Italic', true],
      ['Undo', 'Italic', false], ['Redo', 'Italic', true], ['Link', 'Link', true],
    ]) {
      await click(name);
      await group.locator('button[aria-label="' + format + '"][aria-pressed="' + pressed + '"]').waitFor();
      if (name === 'Link') {
        // URL editing may transfer the DOM selection to its input.
        assert.equal(await para.locator('a').first().textContent(), original);
      } else {
        assert.equal(await selected(), original, name);
      }
    }
    await page.keyboard.press('Escape');
    for (const [name, kind] of [['Sidenote', 'sidenote'], ['Margin Note', 'marginnote']]) {
      // The paragraph center may now be inside the first inserted note.
      await para.click({position: {x: 8, y: 12}});
      await page.keyboard.press('ArrowRight');
      const notes = para.locator('[data-kind="' + kind + '"]');
      const count = await notes.count();
      await click(name);
      await notes.nth(count).waitFor({state: 'attached'});
      assert.equal(await notes.count(), count + 1);
    }
    assert.equal(await page.locator('.tufte-menu-group').count(), 0);
    await page.reload();
    const menu = page.locator('.dropdown:has(> .tufte-menu-group)');
    await para.click({position: {x: 8, y: 12}});
    await button('Paragraph').waitFor();
    for (const [from, item, to] of [
      ['Paragraph', 'Section Heading (H2)', 'Heading 2'],
      ['Heading 2', 'Subheading (H3)', 'Heading 3'],
      ['Heading 3', 'Paragraph', 'Paragraph'],
    ]) {
      await click(from);
      await menu.getByRole('button', {name: item, exact: true}).click();
      await button(to).waitFor();
    }
    if (width >= 768) {
      for (const name of ['Inline Code', 'New Thought']) {
        await para.click({position: {x: 8, y: 12}});
        await page.keyboard.press('Shift+ArrowRight');
        await click(name);
        if (name === 'New Thought') {
          await para.locator('.newthought').first().waitFor();
          await click('Undo');
          await para.locator('.newthought').first().waitFor({state: 'detached'});
          continue;
        }
        await group.locator('button[aria-label="' + name + '"][aria-pressed=true]').waitFor();
        await click(name);
      }
    }
    if (width === 1280) {
      for (const name of ['Figure', 'Table']) {
        await para.click({position: {x: 8, y: 12}});
        await click(name);
        const dialog = page.getByRole('dialog', {name: 'Insert ' + name});
        await dialog.waitFor();
        await page.keyboard.press('Escape');
        await dialog.waitFor({state: 'hidden'});
      }
      for (const [name, tag] of [['Bulleted List', 'ul'], ['Numbered List', 'ol'], ['Block Quote', 'blockquote']]) {
        await para.click({position: {x: 8, y: 12}});
        const target = page.locator('.tufte-document section > ' + tag);
        const before = await target.count();
        await click(name);
        await target.nth(before).waitFor({state: 'attached'});
        await click('Undo');
        await target.nth(before).waitFor({state: 'detached'});
      }
    } else {
      await click('Insert');
      for (const name of ['Bulleted List', 'Numbered List', 'Block Quote', 'Figure', 'Table']) {
        assert.equal(await menu.getByRole('button', {name, exact: true}).count(), 1);
      }
      await page.keyboard.press('Escape');
    }
    console.log('Quick actions passed at ' + width + 'px');
    await page.close();
  }
} finally { await browser.close(); }
