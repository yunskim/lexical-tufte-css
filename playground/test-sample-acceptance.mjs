import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {engine, launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
const origin = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';

try {
  const page = await browser.newPage({
    acceptDownloads: true,
    viewport: {width: 1440, height: 900},
  });
  page.setDefaultTimeout(10000);
  const providers = [
    'https://www.youtube-nocookie.com/**',
    'https://player.vimeo.com/**',
  ];
  for (const pattern of providers)
    await page.route(pattern, route =>
      route.fulfill({body: 'Embed geometry fixture'}),
    );
  await page.goto(origin);
  const actions = page.locator('.tufte-playground-actions');
  const editor = page.locator('.tufte-document .ContentEditable__root');
  async function download(name) {
    const [event] = await Promise.all([
      page.waitForEvent('download').catch(async () => {
        throw new Error(
          name + ': ' + (await actions.getByRole('status').textContent()),
        );
      }),
      actions.getByRole('button', {name, exact: true}).click(),
    ]);
    return await readFile(await event.path(), 'utf8');
  }
  async function open(document) {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      actions.getByRole('button', {name: 'Open JSON'}).click(),
    ]);
    await chooser.setFiles({
      name: 'acceptance.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(document)),
    });
    await actions
      .getByText('JSON document opened.', {exact: true})
      .waitFor()
      .catch(async () => {
        throw new Error(await actions.getByRole('status').textContent());
      });
  }

  // Use the actual sample opened by the Playground, then add previously
  // uncovered combinations to its canonical JSON.
  const baseline = JSON.parse(await download('Save JSON'));
  const sampled = await download('Export HTML');
  await open(baseline);
  assert.equal(await download('Export HTML'), sampled);
  const sample = structuredClone(baseline);
  const txt = (text, format = 0) => ({
    type: 'text',
    version: 1,
    text,
    format,
    detail: 0,
    mode: 'normal',
    style: '',
  });
  const el = (type, children, fields = {}) => ({
    type,
    version: 1,
    children,
    direction: null,
    format: '',
    indent: 0,
    ...(type === 'paragraph' ? {textFormat: 0, textStyle: ''} : {}),
    ...fields,
  });
  const span = (kind, text) => el('tufte-span', [txt(text)], {kind});
  const li = (value, children, indent = 0) =>
    el('listitem', children, {value, indent});
  const heading = el('heading', [txt('Acceptance chapter')], {
    tag: 'h2',
    id: 'acceptance',
  });
  const paragraph = el('paragraph', [
    txt('한글 Serif '),
    txt('bold', 1),
    txt(' italic', 2),
    txt('2', 64),
    txt(' '),
    el('link', [txt('Visit local heading')], {
      url: '#acceptance',
      target: null,
      rel: null,
      title: null,
    }),
  ]);
  const styled = el(
    'paragraph',
    [
      txt('한글 Sans '),
      span('newthought', 'New thought'),
      txt(' '),
      span('numeral', '0123456789'),
      txt(' '),
      span('danger', 'Warning'),
      txt(' code()', 16),
    ],
    {tufteClass: 'sans'},
  );
  const nested = el(
    'list',
    [
      li(3, [
        txt('Parent list item'),
        el('list', [li(1, [txt('Nested item')], 1)], {
          listType: 'bullet',
          tag: 'ul',
          start: 1,
        }),
      ]),
    ],
    {listType: 'number', tag: 'ol', start: 3},
  );
  const definition = el('tufte-definition-list', [
    el('tufte-term', [txt('Tufte term')]),
    el('tufte-definition', [el('paragraph', [txt('Tufte definition')])]),
  ]);
  const note = el('tufte-sidenote', [txt('Acceptance sidenote content')], {
    noteId: 'acceptance-note',
  });
  const margin = el('tufte-marginnote', [txt('Acceptance margin content')], {
    noteId: 'acceptance-margin',
  });
  const quote = el('quote', [
    txt('VoiceOver quotation '),
    note,
    txt(' and '),
    margin,
    el('tufte-attribution', [
      txt('VoiceOver attribution '),
      el('tufte-cite', [txt('VoiceOver source')]),
    ]),
  ]);
  const scrollTable = el(
    'tufte-table-layout',
    [
      el(
        'table',
        [
          el(
            'tablerow',
            ['First column', 'Second column'].map(name =>
              el('tablecell', [el('paragraph', [txt(name)])], {
                headerState: 1,
                colSpan: 1,
                rowSpan: 1,
                backgroundColor: null,
              }),
            ),
          ),
          el(
            'tablerow',
            ['First value', 'Second value'].map(name =>
              el('tablecell', [el('paragraph', [txt(name)])], {
                headerState: 0,
                colSpan: 1,
                rowSpan: 1,
                backgroundColor: null,
              }),
            ),
          ),
        ],
        {colWidths: [650, 650]},
      ),
    ],
    {layout: 'scroll'},
  );
  sample.lexicalState.root.children.unshift(
    el('tufte-section', [
      heading,
      paragraph,
      styled,
      nested,
      definition,
      {type: 'horizontalrule', version: 1},
      quote,
      scrollTable,
      el('tufte-section-footer', [
        txt('Section source '),
        el('tufte-cite', [txt('Source title')]),
      ]),
    ]),
  );
  await open(sample);
  const json = JSON.parse(await download('Save JSON'));
  const html = await download('Export HTML');
  await page.reload();
  await open(json);
  assert.deepEqual(JSON.parse(await download('Save JSON')), json);
  assert.equal(await download('Export HTML'), html);

  const managementStyle = () =>
    page.locator('body').evaluate(node => {
      const {fontFamily, paddingLeft, backgroundColor} = getComputedStyle(node);
      return {fontFamily, paddingLeft, backgroundColor};
    });
  const beforePreview = await managementStyle();
  await actions.getByRole('button', {name: 'Preview Articles'}).click();
  const preview = page.getByRole('dialog', {name: 'Preview Articles'});
  await preview
    .frameLocator('iframe')
    .getByRole('heading', {name: 'Acceptance chapter'})
    .waitFor();
  assert.deepEqual(await managementStyle(), beforePreview);
  await preview.getByRole('button', {name: 'Close modal'}).click();

  const css = await readFile(
    new URL('../fixtures/tufte/upstream/tufte.css', import.meta.url),
    'utf8',
  );
  const body =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tufte acceptance</title><style>' +
    css +
    '</style><link rel="stylesheet" href="/tufte-sample/styles.css">' +
    html;
  if (process.env.TUFTE_ACCEPTANCE_HTML)
    await writeFile(process.env.TUFTE_ACCEPTANCE_HTML, body);
  const published = await browser.newPage({
    viewport: {width: 1440, height: 900},
  });
  published.setDefaultTimeout(10000);
  for (const pattern of providers)
    await published.route(pattern, route =>
      route.fulfill({body: 'Embed geometry fixture'}),
    );
  const url = new URL('/tufte-sample/acceptance-voiceover.html', origin).href;
  await published.route(url, route =>
    route.fulfill({contentType: 'text/html', body}),
  );
  await published.goto(url);
  const article = published.getByRole('article');
  const section = article.locator(':scope > section').first();
  assert.equal(
    await editor.locator(':scope > [data-tufte-editor=section]').count(),
    await article.locator(':scope > section').count(),
  );
  assert.equal(
    await editor.locator('h1').textContent(),
    await article.getByRole('heading', {level: 1}).textContent(),
  );
  assert.ok(
    await section
      .getByRole('heading', {name: 'Acceptance chapter', level: 2})
      .isVisible(),
  );
  assert.equal(await section.locator('strong').textContent(), 'bold');
  assert.equal((await section.locator('em').textContent()).trim(), 'italic');
  assert.equal(await section.locator('sup').textContent(), '2');
  const link = section.getByRole('link', {name: 'Visit local heading'});
  assert.equal(
    await link.evaluate(node => getComputedStyle(node).textDecorationLine),
    'underline',
  );
  await link.click();
  assert.equal(new URL(published.url()).hash, '#acceptance');
  assert.equal(
    await link.evaluate(node => getComputedStyle(node).textDecorationLine),
    'underline',
  );
  assert.equal(await section.locator('.sans > code').textContent(), ' code()');
  assert.equal(
    await section
      .locator('.newthought')
      .evaluate(node => getComputedStyle(node).fontVariantCaps),
    'small-caps',
  );
  assert.match(
    await section
      .locator('.numeral')
      .evaluate(node => getComputedStyle(node).fontFamily),
    /et-book-roman-old-style/,
  );
  assert.equal(
    await section
      .locator('.danger')
      .evaluate(node => getComputedStyle(node).color),
    'rgb(255, 0, 0)',
  );
  assert.equal(
    await section.locator('ol[start="3"] > li > ul > li').textContent(),
    'Nested item',
  );
  assert.equal(
    await section.locator('dl > dt + dd').textContent(),
    'Tufte definition',
  );
  assert.ok(await section.getByRole('separator').isVisible());
  assert.equal(
    await section.locator(':scope > footer > cite').textContent(),
    'Source title',
  );
  const quoteTree = await section.locator('blockquote').ariaSnapshot();
  assert.ok(
    quoteTree.indexOf('VoiceOver quotation') >= 0 &&
      quoteTree.indexOf('VoiceOver source') >
        quoteTree.indexOf('VoiceOver quotation'),
  );
  const table = section.getByRole('region', {name: 'Scrollable table'});
  assert.equal(await table.getByRole('columnheader').count(), 2);
  await published.setViewportSize({width: 375, height: 900});
  await table.scrollIntoViewIfNeeded();
  await table.focus();
  // The reader can reach later columns even when the host runs no script.
  const headers = table.getByRole('columnheader');
  await published.keyboard.press('Tab');
  assert.ok(
    await headers.first().evaluate(cell => cell === document.activeElement),
  );
  await published.keyboard.press('Tab');
  assert.ok(
    await headers.last().evaluate(cell => cell === document.activeElement),
  );
  assert.ok(await table.evaluate(node => node.scrollLeft > 0));
  assert.equal(await published.locator('script').count(), 0);

  await published.addScriptTag({
    url: new URL('/tufte-sample/table-scroll.js', origin).href,
  });
  await table.evaluate(node => {
    node.scrollLeft = 0;
  });
  await table.focus();
  const outerScroll = await published.evaluate(() => scrollX);
  await table.press('ArrowRight');
  await published.waitForFunction(() => document.activeElement?.scrollLeft > 0);
  await table.press('ArrowLeft');
  await published.waitForFunction(
    () => document.activeElement?.scrollLeft === 0,
  );
  assert.equal(await published.evaluate(() => scrollX), outerScroll);
  console.log(
    'Table keyboard navigation passed (' +
      engine +
      '): Tab without script and arrows with enhancement.',
  );
  await published.setViewportSize({width: 1440, height: 900});
  await published.evaluate(() => document.fonts.ready.then(() => undefined));
  if (engine === 'chromium') {
    const cdp = await published.context().newCDPSession(published);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const {root} = await cdp.send('DOM.getDocument');
    for (const [selector, expected] of [
      ['h1', 'ETBembo-RomanLF'],
      ['#acceptance + p'],
      ['p.sans'],
      ['#acceptance + p > strong', 'ETBembo-BoldLF'],
      ['#acceptance + p > em', 'ETBembo-DisplayItalic'],
      ['.numeral', 'ETBembo-RomanOSF'],
    ]) {
      const {nodeId} = await cdp.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector,
      });
      const {fonts} = await cdp.send('CSS.getPlatformFontsForNode', {nodeId});
      assert.ok(
        fonts.some(font => font.glyphCount > 0),
        selector,
      );
      console.log(
        selector +
          ' fonts: ' +
          fonts.map(font => font.postScriptName).join(', '),
      );
    }
  }
  console.log(
    'Official sample and F01–F07 combinations passed: edit/reopen/publish, semantic DOM, styles and fonts.',
  );
} finally {
  await browser.close();
}
