import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';
import {placeCaret} from '../tests/editor-caret.mjs';
import {renderArticle} from '../packages/render/dist/index.js';

const text = value => ({type: 'text', version: 1, text: value, format: 0, detail: 0, mode: 'normal', style: ''});
const element = (type, children) => ({
  type, version: 1, children, direction: null, format: '', indent: 0,
  ...(type === 'paragraph' ? {textFormat: 0, textStyle: ''} : {}),
});
const fixture = {
  schemaVersion: 1, id: 'large-document', locale: 'ko-KR', title: 'Long document', assets: [],
  lexicalState: {root: element('root', Array.from({length: 10}, (_, group) =>
    element('tufte-section', Array.from({length: 20}, (_, index) => {
      const noteId = 'perf-' + (group * 20 + index);
      return element('paragraph', [
        text('한글과 Latin body '.repeat(18).slice(0, 250)),
        {...element('tufte-sidenote', [text('A short note')]), noteId},
      ]);
    })),
  ))},
};
const paragraphs = fixture.lexicalState.root.children.flatMap(section => section.children);
assert.equal(paragraphs.map(paragraph => paragraph.children[0].text).join('').length, 50_000);
assert.equal(paragraphs.filter(paragraph => paragraph.children[1].type === 'tufte-sidenote').length, 200);

const browser = await launchPlaygroundBrowser();
const measure = async operation => {
  const start = performance.now();
  await operation();
  return performance.now() - start;
};
const p95 = values => Math.round([...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1]);
try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  const url = new URL(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
  url.searchParams.set('showTreeView', 'false');
  await page.goto(url.href);
  const actions = page.locator('.tufte-playground-actions');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'), actions.getByRole('button', {name: 'Open JSON'}).click(),
  ]);
  const open = await measure(async () => {
    await chooser.setFiles({name: 'large.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture))});
    await actions.getByText('JSON document opened.', {exact: true}).waitFor();
  });
  const last = page.locator('.tufte-document section > p').last().locator(':scope > [data-lexical-text]').first();
  await placeCaret(last, {atEnd: true});
  const inputTimes = [];
  for (let index = 0; index < 15; index++) {
    inputTimes.push(await measure(async () => {
      await page.keyboard.insertText('Q');
      assert.ok((await last.textContent()).endsWith('Q'.repeat(index + 1)));
    }));
  }
  let saved;
  const saveTimes = [];
  for (let index = 0; index < 5; index++) {
    saveTimes.push(await measure(async () => {
      const [download] = await Promise.all([
        page.waitForEvent('download'), actions.getByRole('button', {name: 'Save JSON'}).click(),
      ]);
      saved = JSON.parse(await readFile(await download.path(), 'utf8'));
    }));
  }
  assert.ok(saved.lexicalState.root.children[9].children[19].children[0].text.endsWith('Q'.repeat(15)));
  for (let warmup = 0; warmup < 3; warmup++) assert.equal(renderArticle(saved).ok, true);
  const renderTimes = [];
  for (let index = 0; index < 20; index++) {
    renderTimes.push(await measure(() => assert.equal(renderArticle(saved).ok, true)));
  }
  const result = {engine: browser.browserType().name(), version: browser.version(), open: Math.round(open),
    inputP95: p95(inputTimes), saveP95: p95(saveTimes), renderP95: p95(renderTimes)};
  console.log(JSON.stringify(result));
  assert.ok(result.open < 1000, 'Open exceeded 1000 ms');
  assert.ok(result.inputP95 < 150, 'Input p95 exceeded 150 ms');
  assert.ok(result.saveP95 < 500, 'Save p95 exceeded 500 ms');
  assert.ok(result.renderP95 < 75, 'Render p95 exceeded 75 ms');
} finally {
  await browser.close();
}
