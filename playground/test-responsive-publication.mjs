import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';

import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
const origin = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
const widths = [375, 759, 760, 761, 1440];
const screenshots = process.env.TUFTE_VISUAL_EVIDENCE;
if (screenshots) await mkdir(screenshots, {recursive: true});
const assetRoot = '/tufte-sample/img/';
const bodyQuilt = assetRoot + 'imagequilt-animal-sounds.png';
const wideQuilt = assetRoot + 'imagequilt-chinese-calligraphy.png';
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
const margin = {
  ...element('tufte-marginnote', [text('Margin checks')]),
  noteId: 'margin',
};
const notes = Array.from({length: 5}, (_, index) => ({
  ...element('tufte-sidenote', [
    text('A long note. '.repeat(65) + 'Unbroken'.repeat(60)),
  ]),
  noteId: 'note-' + index,
}));
const payload = {
  schemaVersion: 1,
  id: 'responsive-publication',
  locale: 'ko',
  title: '반응형 편집 문서',
  titleId: 'title',
  assets: [
    {
      id: 'managed-quilt',
      src: bodyQuilt,
      mimeType: 'image/png',
      width: 1080,
      height: 1057,
    },
    {id: 'calligraphy', src: wideQuilt, mimeType: 'image/png', width: 1138, height: 610},
    {id: 'no-dimensions', src: wideQuilt, mimeType: 'image/png'},
  ],
  lexicalState: {
    root: element('root', [
      element('tufte-section', [
        {
          ...element('heading', [text('Shared heading')]),
          tag: 'h2',
          id: 'shared-heading',
        },
        element('paragraph', [
          {
            ...element('link', [text('Jump to heading')]),
            url: '#shared-heading',
            target: null,
            rel: null,
            title: null,
          },
        ]),
        {
          ...element('paragraph', [
            text('한글과 English'),
            {...text(' emphasis'), format: 1},
          ]),
          tufteClass: 'sans',
        },
        element('paragraph', [text('Add quilt here')]),
        {
          ...element('tufte-figure', [
            {
              type: 'tufte-imagequilt',
              version: 1,
              src: bodyQuilt,
              alt: 'Managed quilt',
              assetId: 'managed-quilt',
              width: 1080,
              height: 1057,
            },
            element('tufte-caption', [text('Managed quilt caption')]),
          ]),
          width: 'body',
        },
        element('paragraph', [text('Body with a note'), margin]),
        {
          ...element('list', [
            {
              ...element('listitem', [
                text('List item with a long word ' + 'Unbroken'.repeat(30)),
              ]),
              value: 1,
            },
          ]),
          listType: 'bullet',
          tag: 'ul',
          start: 1,
        },
        element('paragraph', [text('Add table here')]),
        element(
          'paragraph',
          notes.flatMap(note => [text('Sidenote '), note]),
        ),
      ]),
    ]),
  },
};

try {
  const page = await browser.newPage({
    acceptDownloads: true,
    hasTouch: true,
    viewport: {width: 1440, height: 900},
  });
  page.setDefaultTimeout(6000);
  const editingURL = new URL(origin);
  if (screenshots) editingURL.searchParams.set('showTreeView', 'false');
  await page.goto(editingURL.href);
  const editor = page.locator('.tufte-document .ContentEditable__root');
  const actions = page.locator('.tufte-playground-actions').first();
  const file = (document, name = 'fixture.json') => ({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(document)),
  });
  async function open(document) {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      actions.getByRole('button', {name: 'Open JSON', exact: true}).click(),
    ]);
    await chooser.setFiles(file(document));
    await actions
      .getByText('JSON document opened.', {exact: true})
      .waitFor()
      .catch(async () => {
        throw new Error(await actions.getByRole('status').textContent());
      });
  }
  async function save(button) {
    const [download] = await Promise.all([
      page.waitForEvent('download', {timeout: 8000}),
      button.click(),
    ]);
    return readFile(await download.path(), 'utf8');
  }
  async function menu(group, item) {
    await page.getByRole('button', {name: group, exact: true}).click();
    await page.getByRole('button', {name: item, exact: true}).click();
  }
  const saveJSON = actions.getByRole('button', {name: 'Save JSON'});
  const exportHTML = actions.getByRole('button', {
    name: 'Export HTML',
    exact: true,
  });
  await open(payload);

  // F19
  await editor.getByText('Add quilt here').click();
  await menu('Document Elements', 'ImageQuilt');
  const insertQuilt = page.getByRole('dialog', {name: 'Insert ImageQuilt'});
  await insertQuilt.getByLabel('Image URL').fill(bodyQuilt);
  await insertQuilt.getByLabel('Alt text').fill('Initial quilt');
  await insertQuilt.getByLabel('Width (px)').fill('800');
  await insertQuilt.getByLabel('Height (px)').fill('600');
  await insertQuilt.getByLabel('Caption (optional)').fill('Quilt caption');
  await insertQuilt.getByRole('button', {name: 'Insert', exact: true}).click();
  await editor
    .getByRole('img', {name: 'Initial quilt'})
    .click({button: 'right'});
  await page
    .getByRole('menuitem', {name: 'Formatting & Layout', exact: true})
    .click();
  await page
    .getByRole('menuitem', {name: 'Edit ImageQuilt', exact: true})
    .click();
  const edit = page.getByRole('dialog', {name: 'Edit ImageQuilt'});
  await edit.getByLabel('Image URL').fill(wideQuilt);
  await edit.getByLabel('Alt text').fill('Edited calligraphy quilt');
  await edit.getByLabel('Width (px)').fill('0');
  assert.ok(await edit.getByRole('button', {name: 'Apply'}).isDisabled());
  await edit.getByLabel('Width (px)').fill('1138');
  await edit.getByLabel('Height (px)').fill('610');
  await edit.getByRole('button', {name: 'Apply'}).click();
  const caption = editor.getByText('Quilt caption', {exact: true});
  for (const [label, width] of [
    ['Full Width', 'fullwidth'],
    ['Body Width', 'body'],
    ['Full Width', 'fullwidth'],
  ]) {
    await caption.click();
    await menu('Formatting & Layout', label);
    assert.equal(
      await caption
        .locator('xpath=ancestor::figure')
        .getAttribute('data-width'),
      width,
    );
  }
  await editor.getByText('Managed quilt caption', {exact: true}).click();
  await menu('Document Elements', 'Edit ImageQuilt');
  for (const name of ['Image URL', 'Width (px)', 'Height (px)'])
    assert.equal(await edit.getByLabel(name).getAttribute('readonly'), '');
  const catalogPicker = edit.getByLabel('Document image asset');
  await catalogPicker.selectOption('no-dimensions');
  await edit.getByRole('button', {name: 'Apply'}).click();
  await edit.getByRole('alert').getByText('An ImageQuilt asset requires intrinsic dimensions.').waitFor();
  await catalogPicker.selectOption('calligraphy');
  assert.equal(await edit.getByLabel('Width (px)').inputValue(), '1138');
  await edit.getByLabel('Alt text').fill('Managed quilt description');
  await edit.getByRole('button', {name: 'Apply'}).click();
  const replacement = editor.getByRole('img', {name: 'Managed quilt description'});
  await replacement.waitFor();
  await menu('Editing', 'Undo');
  await editor.getByRole('img', {name: 'Managed quilt', exact: true}).waitFor();
  await menu('Editing', 'Redo');
  await replacement.waitFor();

  // F20 fixture includes scroll table, list, figures and both kinds of notes.
  await editor.getByText('Add table here').click();
  await menu('Document Elements', 'Table with Headers');
  const table = page.getByRole('dialog', {name: 'Insert Table'});
  await table.getByRole('combobox', {name: /Layout/}).selectOption('scroll');
  await table.getByRole('button', {name: 'Insert', exact: true}).click();
  const json = JSON.parse(await save(saveJSON));
  const html = await save(exportHTML);
  const managedFigure = json.lexicalState.root.children[0].children.find(block =>
    block.type === 'tufte-figure' && block.children.some(child => child.assetId === 'calligraphy'),
  );
  assert.ok(managedFigure, 'catalog revision persisted in JSON');
  assert.equal(managedFigure.width, 'body');
  const missingAsset = {...json, assets: json.assets.filter(asset => asset.id !== 'calligraphy')};
  const [invalidChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    actions.getByRole('button', {name: 'Open JSON', exact: true}).click(),
  ]);
  await invalidChooser.setFiles(file(missingAsset));
  await actions.getByRole('status').getByText(/Asset reference does not exist/).waitFor();
  assert.deepEqual(JSON.parse(await save(saveJSON)), json);
  assert.match(html, /id="shared-heading"/);
  await page.reload();
  await open(json);
  assert.deepEqual(JSON.parse(await save(saveJSON)), json);
  assert.equal(await save(exportHTML), html);

  // F21: colors and Korean/Latin fallback with failed web-font requests.
  let blockedFonts = 0;
  await page.route(/\/et-book\/|\.(?:woff2?|ttf)(?:\?.*)?$/, route => {
    blockedFonts++;
    return route.abort();
  });
  await page.reload();
  await open(json);
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme: scheme});
    const surface = page.locator('.editor-scroller.tufte-document');
    assert.equal(
      await surface.evaluate(node => getComputedStyle(node).backgroundColor),
      scheme === 'dark' ? 'rgb(21, 21, 21)' : 'rgb(255, 255, 248)',
    );
    assert.match(
      await editor.evaluate(node => getComputedStyle(node).fontFamily),
      /ET Book.*Source Han Serif.*Georgia/,
    );
    assert.match(
      await editor
        .locator('p.sans')
        .evaluate(node => getComputedStyle(node).fontFamily),
      /Source Han Sans/,
    );
    await page
      .getByRole('button', {name: 'Document Elements', exact: true})
      .click();
    assert.equal(
      await page
        .locator('.dropdown:has(> .tufte-menu-group)')
        .evaluate(node => getComputedStyle(node).backgroundColor),
      scheme === 'dark' ? 'rgb(21, 21, 21)' : 'rgb(255, 255, 248)',
    );
    await page.keyboard.press('Escape');
  }
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  assert.ok(blockedFonts > 0, 'editor did not request blocked fonts');

  // F22: use the real preview and combined export with duplicate document, heading and note IDs.
  await actions.getByRole('button', {name: 'Preview Articles'}).click();
  const preview = page.getByRole('dialog', {name: 'Preview Articles'});
  const frame = preview.frameLocator('iframe');
  await frame.locator('article').waitFor();
  await preview
    .getByLabel('Additional JSON articles')
    .setInputFiles(file(json, 'same-document.json'));
  await frame.locator('article').nth(1).waitFor();
  const secondPreview = frame.locator('article').nth(1);
  const previewTarget = await secondPreview
    .getByRole('heading', {name: 'Shared heading'})
    .getAttribute('id');
  await secondPreview.getByRole('link', {name: 'Jump to heading'}).click();
  assert.equal(
    await secondPreview.evaluate(
      node => node.ownerDocument.defaultView.location.hash,
    ),
    '#' + previewTarget,
  );

  const combined = await save(
    preview.getByRole('button', {name: 'Export Articles HTML'}),
  );
  // Compare the real preview and the downloaded articles. Only the sandbox
  // base on local fragment links is specific to preview.
  const previewArticles = await frame.locator('article.tufte-article').evaluateAll(nodes =>
    nodes.map(node => {
      const article = node.cloneNode(true);
      for (const link of article.querySelectorAll('a[href^="about:srcdoc#"]')) {
        link.setAttribute('href', link.getAttribute('href').slice('about:srcdoc'.length));
      }
      return article.outerHTML;
    }),
  );
  const exportedArticles = await page.evaluate(html => {
    const template = document.createElement('template');
    template.innerHTML = html;
    return Array.from(template.content.querySelectorAll('article.tufte-article'), article => article.outerHTML);
  }, combined);
  assert.equal(exportedArticles.length, 2);
  assert.deepEqual(previewArticles, exportedArticles);
  assert.doesNotMatch(combined, /\b(?:assetId|hostAsset)=|data-asset-id=/i);

  const rejected = structuredClone(json);
  rejected.lexicalState.root.children[0].type = 'unknown-block';
  await preview
    .getByLabel('Additional JSON articles')
    .setInputFiles(file(rejected, 'invalid.json'));
  await preview
    .getByRole('alert')
    .getByText(/invalid.json/)
    .waitFor();
  assert.equal(await frame.locator('article').count(), 2);
  await preview.getByRole('button', {name: 'Close modal'}).click();
  assert.deepEqual(JSON.parse(await save(saveJSON)), json);

  const publication = await browser.newPage({hasTouch: true});
  publication.setDefaultTimeout(6500);
  let publicationFontFailures = 0;
  await publication.route(/\/et-book\//, route => {
    publicationFontFailures++;
    return route.abort();
  });
  const css = await readFile(
    new URL('../fixtures/tufte/upstream/tufte.css', import.meta.url),
    'utf8',
  );
  const url = new URL('/tufte-sample/responsive-publication', origin).href;
  await publication.route(url, route =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body:
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
        css +
        '</style><link rel="stylesheet" href="/tufte-sample/styles.css">' +
        combined,
    }),
  );
  await publication.goto(url);
  assert.equal(await publication.locator('article h1').first().textContent(), payload.title);
  const articles = publication.locator('article');
  const first = articles.first();
  const second = articles.nth(1);
  assert.equal(await articles.count(), 2);
  const ids = await publication
    .locator('[id]')
    .evaluateAll(nodes => nodes.map(node => node.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const article of await articles.all()) {
    const heading = await article
      .getByRole('heading', {name: 'Shared heading'})
      .getAttribute('id');
    assert.equal(
      await article
        .getByRole('link', {name: 'Jump to heading'})
        .getAttribute('href'),
      '#' + heading,
    );
    assert.ok(
      await article.evaluate(node => {
        return (
          /sidenote-counter/.test(getComputedStyle(node).counterReset) &&
          [...node.querySelectorAll('label.margin-toggle')].every(
            label =>
              label.control === label.nextElementSibling &&
              node.contains(label.control),
          )
        );
      }),
    );
  }
  const edited = first.getByRole('img', {name: 'Edited calligraphy quilt'});
  const managed = first.getByRole('img', {name: 'Managed quilt description'});
  assert.equal(await edited.getAttribute('src'), wideQuilt);
  assert.equal(await edited.getAttribute('width'), '1138');
  assert.equal(await edited.getAttribute('height'), '610');
  assert.equal(await managed.getAttribute('src'), wideQuilt);
  assert.equal(await managed.getAttribute('width'), '1138');
  assert.equal(await managed.getAttribute('height'), '610');
  assert.equal(await managed.locator('..').locator('figcaption').textContent(), 'Managed quilt caption');
  assert.equal(
    await edited.locator('..').locator('figcaption').textContent(),
    'Quilt caption',
  );

  await publication.evaluate(() => document.fonts.ready.then(() => undefined));
  assert.match(
    await first.evaluate(node => getComputedStyle(node).fontFamily),
    /et-book.*Source Han Serif.*Georgia/,
  );
  assert.match(
    await first
      .locator('p.sans')
      .evaluate(node => getComputedStyle(node).fontFamily),
    /Source Han Sans/,
  );

  for (const [scheme, color] of [
    ['light', 'rgb(255, 255, 248)'],
    ['dark', 'rgb(21, 21, 21)'],
  ]) {
    await publication.emulateMedia({colorScheme: scheme});
    await page.emulateMedia({colorScheme: scheme});
    assert.equal(
      await publication
        .locator('body')
        .evaluate(node => getComputedStyle(node).backgroundColor),
      color,
    );
    for (const width of widths) {
      await publication.setViewportSize({width, height: 900});
      await page.setViewportSize({width, height: 900});
      for (const browserPage of [page, publication])
        assert.ok(
          await browserPage.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          scheme + ' at ' + width,
        );
      const editorNote = editor.locator('.tufte-note-content').first();
      assert.ok(await editorNote.isVisible());
      assert.equal(
        await editorNote.evaluate(node => getComputedStyle(node).float),
        width > 761 ? 'right' : 'none',
      );
      assert.ok(await first.getByRole('list').isVisible());
      assert.ok(await first.getByRole('table').isVisible());
      const [body, wide] = await Promise.all([
        managed.boundingBox(),
        edited.boundingBox(),
      ]);
      assert.ok(
        width <= 760 ? wide.width >= body.width - 1 : wide.width > body.width,
      );
      assert.ok(
        await edited.evaluate(
          node =>
            node.complete &&
            node.naturalWidth > 0 &&
            node.width <= node.parentElement.clientWidth,
        ),
      );
      const firstMargin = first.locator('.marginnote');
      const secondMargin = second.locator('.marginnote');
      if (screenshots) {
        for (const [surface, view] of [['editor', page], ['publication', publication]]) {
          await view.evaluate(() => window.scrollTo(0, 0));
          await view.screenshot({
            path: join(screenshots, [browser.browserType().name(), surface, scheme, width].join('-') + '.png'),
            animations: 'disabled',
          });
        }
      }
      if (width <= 760) {
        assert.equal(await firstMargin.isVisible(), false);
        const label = first.locator(
          'label.margin-toggle:not(.sidenote-number)',
        );
        const side = first.locator('.sidenote').first();
        const sideInput = first
          .locator('label.sidenote-number + input')
          .first();
        await sideInput.focus();
        await publication.keyboard.press('Space');
        assert.ok(await side.isVisible());
        assert.equal(
          await second.locator('.sidenote').first().isVisible(),
          false,
        );
        await publication.keyboard.press('Space');
        await label.tap();
        assert.equal(await firstMargin.isVisible(), true);
        assert.equal(await secondMargin.isVisible(), false);
        assert.ok((await firstMargin.boundingBox()).width <= width);
        await label.tap();
      } else {
        assert.ok(
          (await firstMargin.isVisible()) && (await secondMargin.isVisible()),
        );
        const noteBottom = await first
          .locator('.sidenote')
          .evaluateAll(nodes => {
            const bounds = nodes.map(node => node.getBoundingClientRect());
            return bounds.every(
              (rect, i) => i === 0 || rect.top >= bounds[i - 1].bottom,
            )
              ? bounds.at(-1).bottom
              : Number.MAX_SAFE_INTEGER;
          });
        const articleTop = await second.evaluate(
          node => node.getBoundingClientRect().top,
        );
        assert.ok(
          noteBottom <= articleTop,
          'notes overflow into the next article',
        );
      }
    }
  }
  assert.ok(
    publicationFontFailures > 0,
    'publication did not request blocked fonts',
  );
  console.log(
    'F19–F22 passed: JSON reopen, single and combined HTML, 375/759/760/761/1440px, light/dark, and failed font loads.',
  );
} finally {
  await browser.close();
}
