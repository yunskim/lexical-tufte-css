import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
const url = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
const widths = [375, 759, 760, 761, 1440];
const literalCode =
  'first line\n\t  ' + 'wideToken'.repeat(90) + '\n  last line';
const text = text => ({
  type: 'text',
  version: 1,
  text,
  format: 0,
  detail: 0,
  mode: 'normal',
  style: '',
});
const element = (type, children) => ({
  type,
  version: 1,
  children,
  direction: null,
  format: '',
  indent: 0,
  ...(type === 'paragraph' ? {textFormat: 0, textStyle: ''} : {}),
});
const fixture = {
  schemaVersion: 1,
  id: 'layout-roundtrip',
  locale: 'en-US',
  title: 'Layout roundtrip',
  assets: [],
  lexicalState: {
    root: element('root', [
      element('tufte-section', [
        element('paragraph', [text('Figure insertion')]),
        element('paragraph', [
          text('Fullwidth insertion'),
          {
            ...element('tufte-sidenote', [
              text(
                'An extended margin note to verify that a full-width block clears the right float. '.repeat(
                  15,
                ),
              ),
            ]),
            noteId: 'float-before-fullwidth',
          },
        ]),
        element('paragraph', [text('Table insertion')]),
        element('paragraph', [text('Full-width table insertion')]),
        element('paragraph', [text('Code insertion')]),
        {
          ...element('tufte-code', [
            {
              ...text('const'),
              type: 'code-highlight',
              highlightType: 'keyword',
            },
            text(' value = '),
            {
              ...text('"example"'),
              type: 'code-highlight',
              highlightType: 'string',
            },
          ]),
          width: 'body',
          language: 'js',
        },
        element('paragraph', [text('Video insertion')]),
      ]),
    ]),
  },
};

try {
  const page = await browser.newPage({
    acceptDownloads: true,
    viewport: {width: 1440, height: 900},
  });
  page.setDefaultTimeout(10000);
  await page.route('https://www.youtube-nocookie.com/**', route =>
    route.fulfill({body: 'YouTube fixture'}),
  );
  await page.route('https://player.vimeo.com/**', route =>
    route.fulfill({body: 'Vimeo fixture'}),
  );
  await page.goto(url);
  const editor = page.locator('.tufte-document .ContentEditable__root').first();
  const actions = page.locator('.tufte-playground-actions');

  async function open(document) {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      actions.getByRole('button', {name: 'Open JSON', exact: true}).click(),
    ]);
    await chooser.setFiles({
      name: 'layout.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(document)),
    });
    await actions
      .getByText('JSON document opened.', {exact: true})
      .waitFor()
      .catch(async () => {
        throw new Error(
          'Open JSON: ' + (await actions.getByRole('status').textContent()),
        );
      });
  }

  async function save(name) {
    const [download] = await Promise.all([
      page.waitForEvent('download', {timeout: 10000}).catch(async () => {
        throw new Error(
          name + ': ' + (await actions.getByRole('status').textContent()),
        );
      }),
      actions.getByRole('button', {name, exact: true}).click(),
    ]);
    return readFile(await download.path(), 'utf8');
  }

  async function menu(group, name) {
    await page.getByRole('button', {name: group, exact: true}).click();
    await page.getByRole('button', {name, exact: true}).click();
  }

  async function selectEnd(locator) {
    await locator.evaluate(node => {
      node.closest('[contenteditable]').focus();
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(false);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    });
  }

  async function insert(anchor, name) {
    const target = editor.getByText(anchor, {exact: true});
    await target.click();
    await selectEnd(target);
    await menu('Document Elements', name);
  }

  await open(fixture);
  // F14: make two figures with the same image and toggle one through both widths.
  for (const [alt, caption] of [
    ['Body figure', 'Body caption'],
    ['Wide figure', 'Wide caption'],
  ]) {
    await insert('Figure insertion', 'Figure');
    const dialog = page.getByRole('dialog', {name: 'Insert Figure'});
    await dialog.getByLabel('Image URL').fill('/tufte-sample/img/rhino.png');
    await dialog.getByLabel('Alt text').fill(alt);
    await dialog.getByLabel('Caption (optional)').fill(caption);
    await dialog.getByRole('button', {name: 'Insert'}).click();
  }
  const wideFigure = editor
    .locator('figure')
    .filter({has: page.getByRole('img', {name: 'Wide figure', exact: true})});
  for (const [label, width] of [
    ['Full Width', 'fullwidth'],
    ['Body Width', 'body'],
    ['Full Width', 'fullwidth'],
  ]) {
    await selectEnd(wideFigure.locator('figcaption'));
    await menu('Formatting & Layout', label);
    assert.equal(await wideFigure.getAttribute('data-width'), width);
  }

  await selectEnd(wideFigure.locator('figcaption'));
  await menu('Document Elements', 'Figure Margin Note');
  const noteDialog = page.getByRole('dialog', {
    name: 'Insert Figure Margin Note',
  });
  await noteDialog.getByLabel('Note text').fill('Wide figure margin note');
  await noteDialog.getByRole('button', {name: 'Insert'}).click();

  // F15: the div wrapper remains a section child and clears the preceding note.
  await editor
    .getByText('Fullwidth insertion', {exact: false})
    .first()
    .click({position: {x: 3, y: 3}});
  await menu('Document Elements', 'Full-width Block');
  await page.keyboard.insertText('Clear-width block');
  const fullBlock = editor
    .locator('section > div.fullwidth')
    .filter({hasText: 'Clear-width block'});
  await fullBlock.waitFor();

  // F16: table width variants, header semantics, and explicit column/row/cell dimensions.
  await insert('Table insertion', 'Table with Headers');
  const tableDialog = page.getByRole('dialog', {name: 'Insert Table'});
  await tableDialog.getByLabel('Rows').fill('2');
  await tableDialog.getByLabel('Header column').check();
  await tableDialog.getByRole('button', {name: 'Insert'}).click();
  const layout = editor.locator('[data-tufte-editor="table-layout"]');
  for (const [label, value] of [
    ['Full Width', 'fullwidth'],
    ['Body Width', 'body'],
    ['Horizontal Scroll', 'scroll'],
  ]) {
    await layout.locator('th').first().click();
    await menu('Formatting & Layout', label);
    assert.equal(await layout.getAttribute('data-layout'), value);
  }
  await layout.locator('th').first().click();
  await menu('Formatting & Layout', 'Edit Table Dimensions');
  const dimensions = page.getByRole('dialog', {name: 'Edit Table Dimensions'});
  await dimensions
    .getByLabel('Column widths (px, comma-separated)')
    .fill('580, 410');
  assert.ok(await dimensions.getByRole('button', {name: 'Apply'}).isDisabled());
  await dimensions
    .getByLabel('Column widths (px, comma-separated)')
    .fill('580, 410, 280');
  await dimensions.getByLabel('Row height (px)').fill('84');
  await dimensions.getByLabel('Cell width (px)').fill('580');
  await dimensions.getByLabel('Table caption (optional)').fill('Quarterly measurements');
  await dimensions.getByRole('button', {name: 'Apply'}).click();
  await layout.locator('td').first().click();
  await page.keyboard.insertText('Edited table cell');

  await insert('Full-width table insertion', 'Table');
  await tableDialog
    .getByRole('combobox', {name: /Layout/})
    .selectOption('fullwidth');
  await tableDialog.getByRole('button', {name: 'Insert'}).click();

  const fullWidthTable = editor.locator('[data-layout="fullwidth"]');
  await fullWidthTable.locator('td').first().click();
  await menu('Formatting & Layout', 'Edit Table Dimensions');
  await dimensions.getByLabel('Cell width (px)').fill('620');
  await dimensions.getByRole('button', {name: 'Apply'}).click();

  // F17: real code editing, language, width, exact whitespace and existing tokens.
  await insert('Code insertion', 'Code Block');
  await page.keyboard.insertText(literalCode);
  await menu('Formatting & Layout', 'Edit Code Language');
  const language = page.getByRole('dialog', {name: 'Edit Code Language'});
  await language.getByLabel('Language (optional)').fill('text');
  await language.getByRole('button', {name: 'Apply'}).click();
  const codeBlock = editor.locator('pre[data-language="text"]');
  assert.equal(await codeBlock.textContent(), literalCode);
  await selectEnd(codeBlock);
  await menu('Formatting & Layout', 'Full Width');

  const inlineAnchor = editor.getByText('Code insertion', {exact: true});
  await inlineAnchor.click();
  await inlineAnchor.evaluate(node => {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await menu('Document Elements', 'Inline Code');

  // F18: URL validation, official and custom wrappers, and editing an existing embed.
  await insert('Video insertion', 'Video Embed');
  const video = page.getByRole('dialog', {name: 'Insert Video Embed'});
  const videoURL = video.getByLabel('YouTube or Vimeo embed URL');
  await videoURL.fill(
    'https://www.youtube-nocookie.com.example.org/embed/dQw4w9WgXcQ',
  );
  assert.ok(await video.getByRole('button', {name: 'Insert'}).isDisabled());
  await videoURL.fill('https://youtu.be/dQw4w9WgXcQ');
  await video.getByLabel('Video title (optional)').fill('Official video frame');
  await video.getByRole('button', {name: 'Insert'}).click();
  await insert('Video insertion', 'Video Embed');
  await videoURL.fill('https://player.vimeo.com/video/123456789');
  await video.getByLabel('Video title (optional)').fill('Video before edit');
  await video.getByRole('button', {name: 'Insert'}).click();
  await menu('Formatting & Layout', 'Edit Video Embed');
  const videoEdit = page.getByRole('dialog', {name: 'Edit Video Embed'});
  await videoEdit
    .getByLabel('Video title (optional)')
    .fill('Custom video frame');
  await videoEdit
    .getByRole('combobox', {name: /Embed wrapper/})
    .selectOption('div');
  await videoEdit
    .getByRole('combobox', {name: /Aspect ratio/})
    .selectOption('4:3');
  await videoEdit
    .getByRole('combobox', {name: /Layout/})
    .selectOption('fullwidth');
  await videoEdit.getByRole('button', {name: 'Apply'}).click();

  const json = JSON.parse(await save('Save JSON'));
  assert.ok(json.lexicalState.root.children.some(section =>
    section.children.some(node => node.type === 'tufte-table-layout' && node.caption === 'Quarterly measurements'),
  ));
  const html = await save('Export HTML');
  await page.reload();
  await open(json);
  assert.deepEqual(JSON.parse(await save('Save JSON')), json);
  assert.equal(await save('Export HTML'), html);

  const existingVideoLink = editor.getByRole('link', {
    name: /^Custom video frame/,
  });
  await existingVideoLink.click({button: 'right'});
  await page
    .getByRole('menuitem', {name: 'Formatting & Layout', exact: true})
    .click();
  await page.getByRole('menuitem', {name: 'Edit Video Embed'}).click();
  assert.equal(
    await videoEdit.getByLabel('Video title (optional)').inputValue(),
    'Custom video frame',
  );
  await videoEdit.getByRole('button', {name: 'Close'}).click();

  const publication = await browser.newPage();
  publication.setDefaultTimeout(4000);
  await publication.route('https://www.youtube-nocookie.com/**', route =>
    route.fulfill({body: 'YouTube fixture'}),
  );
  await publication.route('https://player.vimeo.com/**', route =>
    route.fulfill({body: 'Vimeo fixture'}),
  );
  const css = await readFile(
    new URL('../fixtures/tufte/upstream/tufte.css', import.meta.url),
    'utf8',
  );
  const publishedUrl = new URL('/tufte-sample/layout-publication', url).href;
  await publication.route(publishedUrl, route =>
    route.fulfill({
      contentType: 'text/html',
      body:
        '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
        css +
        '</style><link rel="stylesheet" href="/tufte-sample/styles.css">' +
        html,
    }),
  );
  await publication.goto(publishedUrl);

  const article = publication.locator('article');
  const mobileTable = article
    .getByRole('region', {name: 'Quarterly measurements', exact: true})
    .filter({
      has: publication.getByRole('cell', {name: 'Edited table cell'}),
    });
  assert.equal(await mobileTable.locator('table > caption').textContent(), 'Quarterly measurements');
  assert.equal(await mobileTable.getByRole('table', {name: 'Quarterly measurements', exact: true}).count(), 1);
  const colWidths = await mobileTable
    .locator('col')
    .evaluateAll(nodes => nodes.map(node => node.getAttribute('width')));
  assert.deepEqual(colWidths, ['580', '410', '280']);
  assert.equal(
    await mobileTable.locator('thead tr').getAttribute('height'),
    '84',
  );
  assert.equal(
    await mobileTable.locator('thead th').first().getAttribute('width'),
    '580',
  );
  assert.equal(await mobileTable.locator('thead th').count(), 3);
  assert.equal(await mobileTable.locator('thead th[scope="col"]').count(), 2);
  assert.equal(await mobileTable.locator('tbody th[scope="row"]').count(), 1);
  assert.equal(
    await article
      .locator('pre.fullwidth > code[data-language="text"]')
      .textContent(),
    literalCode,
  );
  assert.equal(
    await article
      .locator('code[data-language="js"] [data-highlight="keyword"]')
      .textContent(),
    'const',
  );
  assert.equal(
    await article
      .locator('p > code')
      .getByText('Code insertion', {exact: true})
      .count(),
    1,
  );
  const bodyFigure = article.locator('figure').filter({
    has: publication.getByRole('img', {name: 'Body figure', exact: true}),
  });
  const fullFigure = article.locator('figure.fullwidth').filter({
    has: publication.getByRole('img', {name: 'Wide figure', exact: true}),
  });
  assert.equal(
    await bodyFigure.locator(':scope > figcaption').textContent(),
    'Body caption',
  );
  assert.equal(
    await fullFigure.locator(':scope > figcaption').textContent(),
    'Wide caption',
  );
  assert.equal(
    await fullFigure.locator(':scope > .marginnote').textContent(),
    'Wide figure margin note',
  );
  for (const figure of [bodyFigure, fullFigure]) {
    assert.equal(await figure.evaluate(node => node.parentElement?.tagName), 'SECTION');
  }
  assert.ok(await fullFigure.locator(':scope > input.margin-toggle').evaluate(toggle =>
    toggle.labels[0] === toggle.previousElementSibling &&
    toggle.nextElementSibling?.matches('span.marginnote'),
  ));
  const wideTable = article.locator('section > .tufte-table-fullwidth');
  assert.equal(
    await wideTable.locator('table.fullwidth td').first().getAttribute('width'),
    '620',
  );
  const official = article.locator(
    'figure.iframe-wrapper > iframe[title="Official video frame"]',
  );
  assert.equal(
    await official.getAttribute('src'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );
  const custom = article.locator(
    'div.fullwidth.tufte-embed > iframe[title="Custom video frame"]',
  );
  assert.equal(
    await custom.getAttribute('src'),
    'https://player.vimeo.com/video/123456789',
  );

  // Screen widths at both sides of the upstream breakpoint and common mobile/desktop sizes.
  for (const width of widths) {
    await publication.setViewportSize({width, height: 900});
    await page.setViewportSize({width, height: 900});
    assert.ok(
      await publication.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'published page overflow at ' + width,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'editor page overflow at ' + width,
    );
    const [body, wide] = await Promise.all([
      bodyFigure.boundingBox(),
      fullFigure.boundingBox(),
    ]);
    assert.ok(
      width <= 760 ? wide.width >= body.width - 1 : wide.width > body.width,
      'figure width at ' + width,
    );
    const full = await article
      .getByText('Clear-width block', {exact: true})
      .evaluate(node => {
        const block = node.closest('div.fullwidth');
        return {
          width: block.getBoundingClientRect().width,
          parent: block.parentElement.clientWidth,
          clear: getComputedStyle(block).clear,
        };
      });
    assert.ok(
      full.clear === 'both' && Math.abs(full.width / full.parent - 0.9) < 0.03,
      'fullwidth div at ' + width,
    );
    assert.ok(
      await mobileTable.evaluate(node => node.scrollWidth > node.clientWidth),
      'published table scroll at ' + width,
    );
    assert.ok(
      await editor
        .locator('[data-layout="scroll"]')
        .evaluate(node =>
          [node, ...node.querySelectorAll('div')].some(
            container =>
              ['auto', 'scroll'].includes(
                getComputedStyle(container).overflowX,
              ) && container.scrollWidth > container.clientWidth,
          ),
        ),
      'editor table scroll at ' + width,
    );
    assert.ok(
      await wideTable.evaluate(
        node =>
          Math.abs(
            node.getBoundingClientRect().width /
              node.parentElement.clientWidth -
              0.9,
          ) < 0.04,
      ),
      'fullwidth table at ' + width,
    );
    if (width > 760) {
      const clearBlock = article
        .locator('section > div.fullwidth')
        .filter({hasText: 'Clear-width block'});
      const note = article.locator('.sidenote').first();
      assert.ok(
        (await clearBlock.boundingBox()).y >=
          (await note.boundingBox()).y + (await note.boundingBox()).height - 1,
        'fullwidth block fails to clear note at ' + width,
      );
    }
    assert.ok(
      await article
        .locator('pre.fullwidth > code')
        .evaluate(node => node.scrollWidth > node.clientWidth),
      'long code scroll at ' + width,
    );
    for (const [frame, ratio] of [
      [official, 16 / 9],
      [custom, 4 / 3],
    ]) {
      const box = await frame.boundingBox();
      assert.ok(
        Math.abs(box.width / box.height - ratio) < 0.025,
        'embed ratio at ' + width,
      );
      assert.ok(box.width < width, 'embed overflow at ' + width);
      const title = await frame.getAttribute('title');
      const editorBox = await editor
        .locator('iframe[title="' + title + '"]')
        .boundingBox();
      assert.ok(
        Math.abs(editorBox.width / editorBox.height - ratio) < 0.025,
        'editor embed ratio at ' + width,
      );
    }
  }
  await publication.bringToFront();
  await mobileTable.scrollIntoViewIfNeeded();
  await mobileTable.focus();
  assert.ok(
    await mobileTable.evaluate(node => node === document.activeElement),
  );
  await mobileTable.hover();
  await publication.mouse.wheel(180, 0);
  await publication.waitForFunction(
    () => document.activeElement.scrollLeft > 0,
  );
  console.log(
    'F14–F18 passed: editing → JSON → reopen → HTML and 375/759/760/761/1440px layout.',
  );
} finally {
  await browser.close();
}
