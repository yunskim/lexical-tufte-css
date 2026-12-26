import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

import {engine, launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const origin = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
const publicationURL = new URL('/tufte-sample/font-verification.html', origin)
  .href;
const upstreamCSS = await readFile(
  new URL('../fixtures/tufte/upstream/tufte.css', import.meta.url),
  'utf8',
);
const text = (text, format = 0) => ({
  type: 'text',
  version: 1,
  text,
  format,
  detail: 0,
  mode: 'normal',
  style: '',
});
const element = (type, children, props = {}) => ({
  type,
  version: 1,
  children,
  direction: null,
  format: '',
  indent: 0,
  ...props,
});
const lines = [
  ['Latin Roman', 'ETBembo-RomanLF', 0],
  ['Latin Bold', 'ETBembo-BoldLF', 1],
  ['Latin Italic', 'ETBembo-DisplayItalic', 2],
  ['0123456789', 'ETBembo-RomanOSF', 0, 'numeral'],
  ['한글본명조', 'LexicalTufteHanSerif-hangul', 0],
  ['한글본고딕', 'LexicalTufteHanSans-hangul', 0, 'sans'],
  ['힣', 'LexicalTufteHanSerif-hangul-extra', 0],
  ['힣', 'LexicalTufteHanSans-hangul-extra', 0, 'sans'],
  ['漢字', 'LexicalTufteHanSerif-hanja', 0],
  ['「」', 'LexicalTufteHanSans-punctuation', 0, 'sans'],
  ['Latin 한글', 'mixed', 0],
  ['漢字', 'LexicalTufteHanSans-hanja', 0, 'sans'],
  ['「」', 'LexicalTufteHanSerif-punctuation', 0],
  ['한', 'LexicalTufteHanSans-hangul', 0, 'sans'],
];
const fixture = {
  schemaVersion: 1,
  id: 'font-verification',
  locale: 'ko',
  title: 'Font verification',
  assets: [],
  lexicalState: {
    root: element('root', [
      element(
        'tufte-section',
        lines.map(([value, , format, kind]) =>
          element(
            'paragraph',
            [
              kind === 'numeral'
                ? element('tufte-span', [text(value)], {kind})
                : text(value, format),
            ],
            {
              textFormat: format,
              textStyle: '',
              ...(kind === 'sans' ? {tufteClass: 'sans'} : {}),
            },
          ),
        ),
      ),
    ]),
  },
};
const browser = await launchPlaygroundBrowser();

async function selectedFonts(cdp, iframe, selector) {
  const owner = iframe
    ? `document.querySelector('iframe[title="Article preview"]').contentDocument`
    : 'document';
  const {result} = await cdp.send('Runtime.evaluate', {
    expression: owner + '.querySelector(' + JSON.stringify(selector) + ')',
  });
  assert.ok(result.objectId, selector);
  const {nodeId} = await cdp.send('DOM.requestNode', {
    objectId: result.objectId,
  });
  const {fonts} = await cdp.send('CSS.getPlatformFontsForNode', {nodeId});
  return fonts.filter(font => font.glyphCount > 0);
}

try {
  for (const blockKorean of [false, true]) {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: {width: 1440, height: 900},
    });
    const requests = [];
    const failures = [];
    const successes = [];
    const fontURL = /\/fonts\/(?:serif|sans)-[^/]+\.woff2$/;
    context.on('request', request => {
      if (fontURL.test(request.url())) requests.push(request.url());
    });
    context.on('requestfailed', request => {
      if (fontURL.test(request.url())) failures.push(request.url());
    });
    context.on('response', response => {
      if (fontURL.test(response.url()) && response.ok())
        successes.push(response.url());
    });
    if (blockKorean) await context.route(fontURL, route => route.abort());
    await context.route('https://www.youtube-nocookie.com/**', route =>
      route.fulfill({body: ''}),
    );
    const editor = await context.newPage();
    const emptyEditor = new URL(origin);
    emptyEditor.searchParams.set('emptyEditor', 'true');
    await editor.goto(emptyEditor.href);
    editor.setDefaultTimeout(8000);
    const editorRoot = editor.locator('.tufte-document .ContentEditable__root');
    const actions = editor.locator('.tufte-playground-actions').first();

    async function openDocument(document) {
      const [chooser] = await Promise.all([
        editor.waitForEvent('filechooser'),
        actions.getByRole('button', {name: 'Open JSON', exact: true}).click(),
      ]);
      await chooser.setFiles({
        name: 'font-verification.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(document)),
      });
      await editorRoot
        .getByRole('heading', {name: document.title, exact: true})
        .waitFor()
        .catch(async () => {
          throw new Error(await actions.getByRole('status').textContent());
        });
    }

    const latinOnly = structuredClone(fixture);
    latinOnly.title = 'Latin only';
    latinOnly.lexicalState.root.children[0].children =
      latinOnly.lexicalState.root.children[0].children.slice(0, 4);
    await openDocument(latinOnly);
    await editor.evaluate(() => document.fonts.ready.then(() => undefined));
    assert.equal(
      requests.length,
      0,
      'Latin-only content requested a Korean webfont',
    );
    await openDocument(fixture);
    const [download] = await Promise.all([
      editor.waitForEvent('download'),
      actions.getByRole('button', {name: 'Export HTML', exact: true}).click(),
    ]);
    const html = await readFile(await download.path(), 'utf8');
    assert.doesNotMatch(html, /<script|<style|<link\s+rel="stylesheet"/);

    const publication = await context.newPage();
    await publication.route(publicationURL, route =>
      route.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
          upstreamCSS +
          '</style><link rel="stylesheet" href="/tufte-sample/styles.css">' +
          html,
      }),
    );
    await publication.goto(publicationURL);

    async function verify(surface, container, selector, iframe = false) {
      const body = container.locator(selector).first();
      await body.waitFor();
      // The preview frame disallows page scripts. Poll its observable
      // FontFace state from Node rather than running timers inside the frame.
      const families = ['Serif', 'Sans'];
      const requiredStatus = blockKorean ? 'error' : 'loaded';
      const checkFamily = (faces, family) =>
        faces.some(
          face =>
            face.family.includes('Lexical Tufte Han ' + family) &&
            face.status === requiredStatus,
        );
      let faces;
      const deadline = Date.now() + 8000;
      do {
        faces = await body.evaluate(node => {
          node.getBoundingClientRect();
          return Array.from(node.ownerDocument.fonts, font => ({
            family: font.family,
            status: font.status,
          }));
        });
        if (families.every(family => checkFamily(faces, family))) break;
        await delay(50);
      } while (Date.now() < deadline);
      for (const family of families) {
        assert.ok(
          checkFamily(faces, family),
          `${surface}: Korean ${family} webfont status ${JSON.stringify(faces)}`,
        );
      }
      if (engine === 'chromium') {
        const page = surface === 'publication' ? publication : editor;
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('DOM.enable');
        await cdp.send('CSS.enable');
        await cdp.send('DOM.getDocument');
        const fallbackFamilies = new Set();
        for (const [index, [value, expected, , kind]] of lines.entries()) {
          const fonts = await selectedFonts(
            cdp,
            iframe,
            selector +
              ':nth-of-type(' +
              (index + 1) +
              ')' +
              (kind === 'numeral'
                ? surface === 'editor'
                  ? ' .numeral [data-lexical-text]'
                  : ' .numeral'
                : ''),
          );
          const isKorean = expected.startsWith('LexicalTufte');
          assert.ok(
            fonts.length > 0,
            `${surface}: no rendered glyphs for ${value}`,
          );
          if (blockKorean && (isKorean || expected === 'mixed'))
            fonts
              .filter(font => !font.isCustomFont)
              .forEach(font => fallbackFamilies.add(font.postScriptName));
          if (expected === 'mixed') {
            assert.ok(
              fonts.some(font => font.postScriptName === 'ETBembo-RomanLF'),
              JSON.stringify({surface, value, fonts}),
            );
            assert.ok(
              fonts.some(font =>
                blockKorean
                  ? !font.isCustomFont &&
                    !/LastResort/i.test(font.postScriptName)
                  : font.postScriptName === 'LexicalTufteHanSerif-hangul',
              ),
              JSON.stringify({surface, value, fonts}),
            );
          } else if (isKorean && blockKorean) {
            assert.ok(
              fonts.every(
                font =>
                  !font.isCustomFont &&
                  !/LastResort/i.test(font.postScriptName),
              ),
              JSON.stringify({surface, value, fonts}),
            );
          } else {
            assert.ok(
              fonts.some(
                font => font.isCustomFont && font.postScriptName === expected,
              ),
              JSON.stringify({surface, value, expected, fonts}),
            );
          }
        }
        await cdp.detach();
        if (fallbackFamilies.size)
          console.log(
            surface + ' Korean fallbacks: ' + [...fallbackFamilies].join(', '),
          );
      }
      console.log(surface + ': ' + (blockKorean ? 'fallback' : 'webfonts'));
    }

    const publishedParagraphs = 'article > section > p';
    await verify(
      'editor',
      editor,
      '.tufte-document [data-tufte-editor="section"] > p',
    );
    await verify('publication', publication, publishedParagraphs);
    await editor.bringToFront();

    for (const width of [1440, 375]) {
      for (const page of [editor, publication]) {
        await page.setViewportSize({width, height: 900});
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      await actions.getByRole('button', {name: 'Preview Articles'}).click();
      const preview = editor.getByRole('dialog', {name: 'Preview Articles'});
      const frame = preview.frameLocator('iframe');
      await verify('preview', frame, publishedParagraphs, true);
      assert.ok(
        await frame
          .locator('html')
          .evaluate(
            node =>
              node.scrollWidth <= node.ownerDocument.defaultView.innerWidth,
          ),
      );
      await preview.getByRole('button', {name: 'Close modal'}).click();
    }
    assert.ok(new Set(blockKorean ? failures : successes).size === 8);
    console.log(
      `${engine}: editor, preview and publication passed with Korean webfonts ${blockKorean ? 'blocked' : 'loaded'}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
