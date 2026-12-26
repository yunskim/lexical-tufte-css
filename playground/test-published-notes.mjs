import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
const origin = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';

try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: {width: 1200, height: 900},
  });
  await page.goto(origin);
  const module =
    '/@fs' +
    fileURLToPath(new URL('../packages/render/src/index.ts', import.meta.url));
  const article = await page.evaluate(async module => {
    const {renderArticle} = await import(module);
    const text = text => ({type: 'text', version: 1, text, format: 0});
    const element = (type, children) => ({type, version: 1, children});
    const notes = Array.from({length: 10}, (_, i) => ({
      ...element('tufte-sidenote', [text('Unbroken'.repeat(65))]),
      noteId: 'side-' + i,
    }));
    const margin = {
      ...element('tufte-marginnote', [
        {...text('Margin text '), format: 2},
        element('link', [text('Source link')]),
        {...text('inlineCode'), format: 16},
        {
          type: 'tufte-inline-image',
          version: 1,
          src: '/tufte-sample/img/rhino.png',
          alt: 'Rhino',
          assetId: 'rhino',
          width: 160,
          height: 120,
        },
      ]),
      noteId: 'margin',
    };
    margin.children[1].url = 'https://example.org/source';
    const document = {
      schemaVersion: 1,
      id: 'publication-notes',
      locale: 'en-US',
      title: 'Note layout',
      assets: [
        {
          id: 'rhino',
          src: '/tufte-sample/img/rhino.png',
          mimeType: 'image/png',
          width: 160,
          height: 120,
        },
      ],
      lexicalState: {
        root: element('root', [
          element('tufte-section', [
            element(
              'paragraph',
              notes.flatMap(note => [text('Body text '), note]),
            ),
            element('paragraph', [text('Body with a margin note'), margin]),
          ]),
        ]),
      },
    };
    return ['first', 'second'].map(idPrefix =>
      renderArticle(document, {idPrefix}),
    );
  }, module);
  for (const result of article)
    assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const css = await readFile(
    new URL('../fixtures/tufte/upstream/tufte.css', import.meta.url),
    'utf8',
  );
  const url = new URL('/tufte-sample/roundtrip-note-publication', origin).href;
  await page.route(url, route =>
    route.fulfill({
      contentType: 'text/html',
      body:
        '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
        css +
        '</style><link rel="stylesheet" href="/tufte-sample/styles.css">' +
        article.map(result => result.html).join('\n'),
    }),
  );
  await page.goto(url);
  const articles = page.locator('article.tufte-article');
  assert.equal(await articles.count(), 2);
  const ids = await page
    .locator('[id]')
    .evaluateAll(nodes => nodes.map(node => node.id));
  assert.equal(ids.length, new Set(ids).size);
  assert.ok(
    await page
      .locator('label.margin-toggle')
      .evaluateAll(
        labels =>
          labels.length === 22 &&
          labels.every(
            label =>
              label.control &&
              label.control === label.nextElementSibling &&
              label.closest('article') === label.control.closest('article'),
          ),
      ),
  );
  for (const article of await articles.all()) {
    assert.match(
      await article.evaluate(node => getComputedStyle(node).counterReset),
      /sidenote-counter/,
    );
  }
  const note = articles.first().locator('.marginnote').first();
  const other = articles.nth(1).locator('.marginnote').first();
  const toggle = articles.first().locator('input#tufte-5-first-margin');
  assert.equal(await note.locator('img').getAttribute('width'), '160');
  assert.equal(await note.locator('img').getAttribute('height'), '120');
  assert.equal(await note.locator('a').textContent(), 'Source link');
  assert.equal(await note.locator('code').textContent(), 'inlineCode');

  for (const width of [759, 760, 761, 1200]) {
    await page.setViewportSize({width, height: 900});
    if (width <= 760) {
      assert.equal(await note.isVisible(), false);
      await page.keyboard.press('Tab');
      await toggle.focus();
      assert.equal(
        await toggle.evaluate(node => node === document.activeElement),
        true,
      );
      const label = articles
        .first()
        .locator('label[for="tufte-5-first-margin"]');
      assert.equal(
        await label.evaluate(node => getComputedStyle(node).outlineStyle),
        'solid',
      );
      await page.keyboard.press('Space');
      assert.equal(await toggle.isChecked(), true);
      assert.equal(await note.isVisible(), true);
      assert.equal(await other.isVisible(), false);
      await label.tap();
      assert.equal(await note.isVisible(), false);
    } else {
      assert.equal(await note.isVisible(), true);
      assert.equal(await other.isVisible(), true);
      assert.ok(
        await articles
          .first()
          .locator('.sidenote')
          .evaluateAll(notes =>
            notes.every(
              (note, index) =>
                index === 0 ||
                note.getBoundingClientRect().top >=
                  notes[index - 1].getBoundingClientRect().bottom,
            ),
          ),
        'consecutive notes overlap at ' + width,
      );
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      'overflow at ' + width,
    );
    assert.ok(
      await page
        .locator('.sidenote')
        .evaluateAll(notes =>
          notes.every(
            note =>
              note.clientWidth === 0 ||
              note.scrollWidth <= note.clientWidth + 1,
          ),
        ),
      'note overflow at ' + width,
    );
  }
  console.log(
    'Published notes passed: article isolation, long notes, managed image dimensions, and 759/760/761px toggles.',
  );
} finally {
  await browser.close();
}
