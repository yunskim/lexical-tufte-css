import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();

try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  page.setDefaultTimeout(6000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
  const editor = page.locator('.editor [contenteditable="true"]').first();
  const sections = editor.locator(':scope > section');
  const toolbar = page.getByRole('toolbar', {name: 'Editor toolbar'});
  const actions = page.locator('.tufte-playground-actions');
  async function verifyRoundTrip(testPage, controls) {
    async function download(name) {
      const [event] = await Promise.all([
        testPage.waitForEvent('download'), controls.getByRole('button', {name, exact: true}).click(),
      ]);
      return event.path();
    }
    const json = await download('Save JSON');
    const html = await download('Export HTML');
    const [chooser] = await Promise.all([
      testPage.waitForEvent('filechooser'), controls.getByRole('button', {name: 'Open JSON'}).click(),
    ]);
    await chooser.setFiles(await json);
    await controls.getByText('JSON document opened.', {exact: true}).waitFor();
    const reopened = await download('Export HTML');
    const before = await readFile(html);
    assert.deepEqual(before, await readFile(reopened));
    assert.doesNotMatch(before.toString('utf8'), /contenteditable=|data-tufte-editor=|class="draggable-block/);
  }
  async function history(name) {
    await toolbar.getByRole('button', {name: 'More', exact: true}).click();
    await page.locator('.tufte-menu-group').getByRole('button', {name, exact: true}).click();
  }
  const fixture = JSON.parse(
    await readFile(
      new URL(
        './overlay/packages/lexical-playground/src/plugins/tufte-sample.json',
        import.meta.url,
      ),
      'utf8',
    ),
  );
  const template = fixture.lexicalState.root.children[0];
  const paragraph = template.children[0];
  fixture.lexicalState.root.children = [
    ['Alpha block', 'Bravo block', 'Charlie block'],
    ['Delta block', 'Echo block'],
  ].map(texts => ({
    ...template,
    children: texts.map(text => ({
      ...paragraph,
      children: [{...paragraph.children[0], text}],
    })),
  }));

  async function openFixture() {
    const [file] = await Promise.all([
      page.waitForEvent('filechooser'),
      actions.getByRole('button', {name: 'Open JSON'}).click(),
    ]);
    await file.setFiles({
      name: 'block-operations.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await sections.nth(1).getByText('Delta block', {exact: true}).waitFor();
  }

  function block(text) {
    return editor.getByText(text, {exact: true});
  }

  async function structure(expected) {
    const found = await sections.evaluateAll(nodes =>
      nodes.map(node =>
        [...node.children].map(child => child.textContent.trim()),
      ),
    );
    assert.deepEqual(found, expected);
  }

  async function focusInEditor() {
    assert.equal(
      await editor.evaluate(node => node === document.activeElement),
      true,
      'editor should regain keyboard focus',
    );
  }

  async function openPicker(text) {
    await block(text).hover();
    await page.getByRole('button', {name: 'Insert below'}).click();
    const search = page.getByPlaceholder('Filter document elements…');
    await search.waitFor();
    assert.equal(
      await search.evaluate(node => node === document.activeElement),
      true,
    );
    return search;
  }

  async function openContext(text) {
    await block(text).click({button: 'right'});
    const menu = page.getByRole('menu', {name: 'Context menu'});
    await menu.waitFor();
    return menu;
  }

  async function navigateMenu(name) {
    for (let index = 0; index < 10; index++) {
      if (
        (await page.evaluate(() =>
          document.activeElement.textContent.replace('›', '').trim(),
        )) === name
      )
        return;
      await page.keyboard.press('ArrowDown');
    }
    assert.fail('Keyboard could not reach ' + name);
  }

  // The heading's fragment target must remain available after a rejected conversion.
  const originalBlocks = fixture.lexicalState.root.children[0].children;
  const seedHeading = {...originalBlocks[0], type: 'heading', tag: 'h2', id: 'kept-anchor',
    children: [{...originalBlocks[0].children[0], text: 'Anchored heading'}]};
  delete seedHeading.textFormat;
  delete seedHeading.textStyle;
  fixture.lexicalState.root.children[0].children = [...originalBlocks, seedHeading];
  await openFixture();
  fixture.lexicalState.root.children[0].children = originalBlocks;
  await openContext('Anchored heading');
  await page.getByRole('menuitem',{name:'Editing',exact:true}).click();
  await page.getByRole('menuitem',{name:'Heading',exact:true}).click();
  const headingMenu=page.getByRole('menu',{name:'Heading',exact:true});
  assert.equal(await headingMenu.getByRole('menuitem',{name:'To Paragraph',exact:true}).count(),0);
  await headingMenu.getByRole('menuitem',{name:'To Subheading (H3)',exact:true}).click();
  await editor.locator('h3#kept-anchor').waitFor();
  await verifyRoundTrip(page, actions);

  await openFixture();
  await block('Bravo block').click();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menu',{name:'Context menu',exact:true}).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('menu',{name:'Context menu',exact:true}).waitFor({state:'hidden'});
  await focusInEditor();

  await editor.evaluate(root => {
    const [first, second] = root.querySelectorAll('section > p');
    const text = node => document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode();
    getSelection().setBaseAndExtent(text(first), 0, text(second), 3);
  });
  await page.waitForFunction(() => getSelection()?.toString().includes('Bra'));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', {name: 'Editing', exact: true}).click();
  assert.equal(await page.getByRole('menuitem', {name: 'Paragraph', exact: true}).count(), 0);
  assert.equal(await page.getByRole('menuitem', {name: 'Block', exact: true}).count(), 0);
  assert.match(await page.locator('.tufte-block-announcement').textContent(), /one block at a time/);
  await structure([['Alpha block','Bravo block','Charlie block'],['Delta block','Echo block']]);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  async function operate(label) {
    await page.getByRole('menuitem',{name:'Editing',exact:true}).click();
    await page.getByRole('menuitem',{name:'Block',exact:true}).click();
    await page.getByRole('menuitem',{name:label,exact:true}).click();
  }
  await openFixture();
  await block('Bravo block').click();
  await page.keyboard.press('Shift+F10');
  await operate('Move Block Up');
  await structure([['Bravo block','Alpha block','Charlie block'],['Delta block','Echo block']]);
  await history('Undo');
  await structure([['Alpha block','Bravo block','Charlie block'],['Delta block','Echo block']]);
  await openContext('Bravo block');
  await operate('Move to Next Section');
  await structure([['Alpha block','Charlie block'],['Bravo block','Delta block','Echo block']]);
  await openContext('Bravo block');
  await operate('Duplicate Block');
  await structure([['Alpha block','Charlie block'],['Bravo block','Bravo block','Delta block','Echo block']]);
  await editor.getByText('Bravo block',{exact:true}).first().click({button:'right'});
  await operate('Delete Block');
  await structure([['Alpha block','Charlie block'],['Bravo block','Delta block','Echo block']]);
  await verifyRoundTrip(page, actions);

  const baseline = [
    ['Alpha block', 'Bravo block', 'Charlie block'],
    ['Delta block', 'Echo block'],
  ];
  await openFixture();
  await editor.locator(':scope > h1').click();
  await toolbar.getByRole('button', {name: 'Insert', exact: true}).click();
  for (const name of [
    'Paragraph',
    'Bulleted List',
    'Block Quote',
    'Quote Attribution',
    'Sidenote',
    'Figure',
    'Figure Caption',
    'Table with Headers',
    'Video Embed',
    'Code Block',
  ]) {
    const item = page.locator('.tufte-menu-group').getByRole('button', {name, exact: true});
    await item.waitFor();
    assert.ok(await item.isDisabled(), name);
  }
  await page.keyboard.press('Escape');
  await block('Alpha block').click();
  await toolbar.getByRole('button', {name: 'Paragraph', exact: true}).waitFor();
  assert.deepEqual(await toolbar.locator('.dropdown-button-text').allTextContents(),
    ['Paragraph', 'Insert', 'More']);
  await toolbar
    .getByRole('button', {name: 'More', exact: true})
    .click();
  const readingStyle = await editor.evaluate(node => {
    const style = getComputedStyle(node);
    return {family: style.fontFamily, size: style.fontSize};
  });
  const menuStyle = await page
    .getByRole('group', {name: 'Text Style', exact: true})
    .getByRole('button', {name: 'Bold', exact: true})
    .evaluate(node => {
      const style = getComputedStyle(node);
      return {family: style.fontFamily, size: style.fontSize};
    });
  assert.deepEqual(menuStyle, readingStyle);
  const numeralStyle = await page
    .getByText('Old-style Numerals', {exact: true})
    .evaluate(node => getComputedStyle(node).fontFamily);
  assert.match(numeralStyle, /ET Book Old Style/);
  for (const name of ['Text Style', 'Tufte Styles']) {
    await page.getByRole('group', {name, exact: true}).waitFor();
  }
  assert.equal(
    await page.locator('.tufte-menu-group').getByRole('button', {name: 'Table', exact: true}).count(),
    0,
  );
  await page
    .getByRole('button', {name: 'Sans Serif Paragraph', exact: true})
    .click();
  assert.equal(
    await sections.first().locator('p.sans').first().textContent(),
    'Alpha block',
  );
  await history('Undo');
  assert.equal(await sections.first().locator('p.sans').count(), 0);
  for (const name of [
    'Formatting options for font family',
    'Formatting text color',
    'Insert ruby annotation',
    'Formatting options for text alignment',
  ]) {
    assert.equal(
      await toolbar.getByRole('button', {name, exact: true}).count(),
      0,
      name,
    );
  }
  await toolbar.getByRole('button', {name: 'Insert', exact: true}).click();
  for (const name of [
    'Sidenote',
    'Margin Note',
    'Divider',
    'Figure',
    'Table',
    'Video Embed',
  ]) {
    await page.getByText(name, {exact: true}).waitFor();
  }
  for (const name of [
    'Excalidraw',
    'Poll',
    'Page Break',
    'Columns Layout',
    'Sticky Note',
    'Equation',
    'GIF',
  ]) {
    assert.equal(await page.getByText(name, {exact: true}).count(), 0, name);
  }
  await page.keyboard.press('Escape');
  await page
    .locator('.dropdown:has(> .tufte-menu-group)')
    .waitFor({state: 'hidden'});
  assert.equal(
    await toolbar
      .getByRole('button', {name: 'Insert', exact: true})
      .getAttribute('aria-expanded'),
    'false',
  );

  await toolbar.getByRole('button', {name: 'Insert', exact: true}).click();
  const toolbarH3 = page.getByRole('button', {name: 'Subheading (H3)', exact: true});
  assert.equal(await toolbarH3.getAttribute('title'), 'Subheading (H3)');
  const headingIcon = await toolbarH3.locator('svg[aria-hidden=true] path').getAttribute('d');
  assert.ok(headingIcon);
  await page.keyboard.press('Escape');

  const search = await openPicker('Bravo block');
  assert.equal(await page.getByText('Check List', {exact: true}).count(), 0);
  for (const label of ['Structure', 'Lists', 'Quotations', 'Links and Code']) {
    await page
      .locator('.draggable-block-component-picker .tufte-menu-group-label')
      .getByText(label, {exact: true})
      .waitFor();
  }
  await search.fill('Subheading (H3)');
  const plusH3 = page.getByRole('option', {name: 'Subheading (H3)', exact: true});
  assert.equal(await plusH3.locator('svg[aria-hidden=true] path').getAttribute('d'), headingIcon);
  assert.equal(await plusH3.locator('[title="Subheading (H3)"]').count(), 1);
  const h3PreviewSize = await page
    .getByText('Subheading (H3)', {exact: true})
    .evaluate(node => getComputedStyle(node).fontSize);
  await search.press('Enter');
  await focusInEditor();
  const afterAdd = [
    ['Alpha block', 'Bravo block', '', 'Charlie block'],
    baseline[1],
  ];
  await structure(afterAdd);
  assert.equal(await sections.first().locator(':scope > h3').count(), 1);
  assert.equal(
    await sections
      .first()
      .locator(':scope > h3')
      .evaluate(node => getComputedStyle(node).fontSize),
    h3PreviewSize,
  );
  assert.equal(
    await editor.evaluate(() =>
      (() => {
        const node = getSelection().anchorNode;
        const anchor = node instanceof Element ? node : node?.parentElement;
        return !!anchor?.closest('h3');
      })(),
    ),
    true,
  );
  await history('Undo');
  await structure(baseline);
  await history('Redo');
  await structure(afterAdd);
  await history('Undo');

  await block('Alpha block').click();
  const emptySearch = await openPicker('Bravo block');
  await emptySearch.fill('no matching block');
  await emptySearch.press('Escape');
  await emptySearch.waitFor({state: 'hidden'});
  await focusInEditor();
  await structure(baseline);

  await block('Alpha block').click();
  const keyboardMenu = await openContext('Delta block');
  // The portal becomes visible before FloatingFocusManager moves focus.
  await page.waitForFunction(menu => menu.contains(document.activeElement),
    await keyboardMenu.elementHandle());
  await navigateMenu('Document Elements');
  await page.keyboard.press('ArrowRight');
  await page
    .getByRole('menu', {name: 'Document Elements', exact: true})
    .waitFor();
  await navigateMenu('Section After');
  await page.keyboard.press('Enter');
  const afterContext = [...baseline, ['']];
  await structure(afterContext);
  await focusInEditor();
  assert.equal(
    await editor.evaluate(
      () =>
        (() => {
          const node = getSelection().anchorNode;
          return (
            node instanceof Element ? node : node?.parentElement
          )?.closest('section');
        })() ===
        [
          ...document.querySelectorAll(
            '.editor [contenteditable="true"] > section',
          ),
        ].at(-1),
    ),
    true,
  );
  await history('Undo');
  await structure(baseline);
  await history('Redo');
  await structure(afterContext);
  await history('Undo');

  await block('Alpha block').click();
  await toolbar.getByRole('button', {name: 'Insert', exact: true}).click();
  const toolbarNote = page.locator('.tufte-menu-group').getByRole('button', {name: 'Sidenote', exact: true});
  const noteIcon = await toolbarNote.locator('svg[aria-hidden=true] path').getAttribute('d');
  assert.ok(noteIcon);
  await page.keyboard.press('Escape');
  const noteMenu = await openContext('Delta block');
  const documentGroup = noteMenu.getByRole('menuitem', {name: 'Document Elements', exact: true});
  assert.equal(await documentGroup.locator('svg[aria-hidden=true]').count(), 1);
  await documentGroup.click();
  const contextNote = page
    .getByRole('menu', {name: 'Document Elements', exact: true})
    .getByRole('menuitem', {name: 'Sidenote', exact: true});
  assert.equal(await contextNote.getAttribute('title'), 'Sidenote');
  assert.equal(await contextNote.locator('svg[aria-hidden=true] path').getAttribute('d'), noteIcon);
  await contextNote.click();
  assert.equal(
    await sections.first().locator('[data-kind="sidenote"]').count(),
    0,
  );
  await sections
    .nth(1)
    .locator('p')
    .first()
    .locator('[data-kind="sidenote"]')
    .waitFor();
  await focusInEditor();
  await history('Undo');
  await structure(baseline);

  await openContext('Delta block');
  await page.keyboard.press('Escape');
  await page
    .getByRole('menu', {name: 'Context menu'})
    .waitFor({state: 'hidden'});
  await focusInEditor();

  async function drag(source, target, edge, acrossSections = false) {
    await block(source).hover();
    const handle = page.locator('.draggable-block-menu > div.icon').first();
    const {width, height} = await block(target).boundingBox();
    if (acrossSections) await page.keyboard.down('Alt');
    try {
      await handle.dragTo(block(target), {
        targetPosition: {
          x: Math.min(70, width / 2),
          y: edge === 'before' ? 2 : height - 2,
        },
      });
    } finally {
      if (acrossSections) await page.keyboard.up('Alt');
    }
  }

  await drag('Charlie block', 'Alpha block', 'before');
  const moved = [['Charlie block', 'Alpha block', 'Bravo block'], baseline[1]];
  await structure(moved);
  await focusInEditor();
  await history('Undo');
  await structure(baseline);
  await history('Redo');
  await structure(moved);

  await drag('Charlie block', 'Echo block', 'after');
  await structure(moved);
  await focusInEditor();
  await page.locator('.tufte-block-drag-notice').filter({hasText: 'This block cannot move here'}).waitFor();
  await drag('Charlie block', 'Echo block', 'after', true);
  const explicitlyMoved = [baseline[0].slice(0, 2), [...baseline[1], 'Charlie block']];
  await structure(explicitlyMoved);
  await focusInEditor();
  await history('Undo');
  await structure(moved);
  await history('Redo');
  await structure(explicitlyMoved);
  await history('Undo');
  await structure(moved);
  await drag('Charlie block', 'Bravo block', 'after');
  await structure(baseline);
  await history('Undo');
  await structure(moved);

  // Explicitly verify rejected drop paths independently of browser drag timing.
  async function rejectDrag(rejection) {
    await block('Charlie block').click();
    await block('Charlie block').hover();
    await page.locator('.draggable-block-menu > div.icon').first().evaluate((handle, rejection) => {
      const area = document.querySelector('.editor [contenteditable="true"]');
      const target = [...area.querySelectorAll('section > p')].find(element => element.textContent === 'Bravo block');
      const destination = rejection === 'outside' ? document.querySelector('header') ?? document.body : target;
      const rect = destination.getBoundingClientRect();
      const transfer = new DataTransfer();
      const options = {bubbles: true, cancelable: true, dataTransfer: transfer, clientX: rect.left + 5, clientY: rect.bottom - 2};
      const drag = (element, type) => element.dispatchEvent(new DragEvent(type, options));
      drag(handle, 'dragstart');
      if (rejection === 'escape') {
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
        drag(handle, 'dragend');
        return;
      }
      if (rejection === 'composition') area.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true}));
      drag(destination, 'dragover');
      drag(destination, 'drop');
      if (rejection === 'composition') area.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true}));
      drag(handle, 'dragend');
    }, rejection);
  }
  for (const rejection of ['outside', 'escape']) {
    await rejectDrag(rejection);
    await structure(moved);
  }

  await verifyRoundTrip(page, actions);
  await structure(moved);

  await block('Delta block').click();
  await toolbar.getByRole('button', {name: 'Insert', exact: true}).click();
  await page.locator('.tufte-menu-group').getByRole('button', {name: 'Table', exact: true}).click();
  await page.getByRole('combobox', {name: /Layout/}).selectOption('scroll');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();
  await sections.nth(1).locator('td,th').first().click();
  await page.locator('.table-cell-action-button').click();
  for (const id of [
    'table-insert-row-above',
    'table-delete-columns',
    'table-column-header',
  ]) {
    await page.locator('[data-test-id="' + id + '"]').waitFor();
  }
  for (const id of [
    'table-background-color',
    'table-row-striping',
    'table-freeze-first-row',
    'table-merge-cells',
  ]) {
    assert.equal(
      await page.locator('[data-test-id="' + id + '"]').count(),
      0,
      id,
    );
  }
  await page.keyboard.press('Escape');
  const sectionTables = sections.nth(1).locator('table');
  const cell = sectionTables.first().locator('th, td').first();
  await cell.click({button: 'right'});
  await operate('Duplicate Block');
  assert.equal(await sectionTables.count(), 2);
  assert.deepEqual(await sectionTables.first().locator('tr').allTextContents(),
    await sectionTables.last().locator('tr').allTextContents());
  await history('Undo');
  assert.equal(await sectionTables.count(), 1);
  await verifyRoundTrip(page, actions);

  const touch = await browser.newPage({viewport: {width: 375, height: 812}, hasTouch: true});
  touch.setDefaultTimeout(6000);
  await touch.goto(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
  const mobileActions = touch.locator('.tufte-playground-actions');
  const [mobileFile] = await Promise.all([
    touch.waitForEvent('filechooser'), mobileActions.getByRole('button', {name: 'Open JSON'}).click(),
  ]);
  await mobileFile.setFiles({
    name: 'block-touch.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)),
  });
  const mobileEditor = touch.locator('.editor [contenteditable="true"]').first();
  await mobileEditor.getByText('Bravo block', {exact: true}).tap();
  await touch.getByRole('button', {name: 'Block Actions', exact: true}).tap();
  await touch.getByRole('menuitem', {name: 'Editing', exact: true}).tap();
  await touch.getByRole('menuitem', {name: 'Block', exact: true}).tap();
  await touch.getByRole('menuitem', {name: 'Move Block Up', exact: true}).tap();
  assert.equal(await mobileEditor.locator('section').first().locator('p').first().textContent(), 'Bravo block');
  assert.match(await touch.locator('.tufte-block-announcement').textContent(), /paragraph, block 1/);
  await touch.getByRole('button', {name: 'Block Actions', exact: true}).tap();
  await touch.getByRole('menuitem', {name: 'Editing', exact: true}).tap();
  await touch.getByRole('menuitem', {name: 'Block', exact: true}).tap();
  await touch.getByRole('menuitem', {name: 'Duplicate Block', exact: true}).tap();
  assert.equal(await mobileEditor.getByText('Bravo block', {exact: true}).count(), 2);
  assert.equal(await touch.locator('.tufte-block-announcement').textContent(), 'paragraph duplicated');
  await touch.getByRole('button', {name: 'Insert After Block'}).tap();
  const touchPicker = touch.getByPlaceholder('Filter document elements…');
  await touchPicker.fill('Definition List');
  await touchPicker.press('Enter');
  await mobileEditor.locator('section').first().locator('dl').waitFor();
  await verifyRoundTrip(touch, mobileActions);
  await touch.close();

  // Synthetic composition may leave WebKit's composing flag set despite a matching
  // compositionend. Check the mutation guard after every real round trip.
  await openFixture();
  await rejectDrag('composition');
  await structure(baseline);
  assert.deepEqual(pageErrors, []);
  console.log(
    'Playground block operations passed: menus, insertion locality, drag, Undo/Redo, and focus.',
  );
} finally {
  await browser.close();
}
