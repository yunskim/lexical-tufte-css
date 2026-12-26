import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {HtmlValidate} from 'html-validate';
import {renderArticle, renderArticles} from '../packages/render/dist/index.js';
import {parseTufteHTMLDocument} from '../packages/document/dist/htmlTufteDocument.js';

const validator = new HtmlValidate({
  rules: {
    'attribute-allowed-values': 'error',
    'close-order': 'error',
    'element-permitted-content': 'error',
    'element-permitted-parent': 'error',
    'element-required-attributes': 'error',
    'no-dup-attr': 'error',
    'no-dup-id': 'error',
    'void-content': 'error',
  },
});
const documents = await Promise.all([
  '../fixtures/tufte/server-document.json',
  '../playground/overlay/packages/lexical-playground/src/plugins/tufte-sample.json',
].map(async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'))));
for (const result of [...documents.map(doc => renderArticle(doc)), renderArticles([...documents, ...documents])]) {
  assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
  const report = await validator.validateString(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Publication</title></head><body><main>' +
    result.html + '</main></body></html>',
  );
  assert.equal(report.valid, true, JSON.stringify(report.results.flatMap(file => file.messages), null, 2));
  assert.doesNotMatch(result.html, /\scontenteditable[=\s]|\sdata-lexical-|<script\b/i);
}
for (const doc of documents) {
  const fromJSON = renderArticle(JSON.parse(JSON.stringify(doc)));
  assert.equal(fromJSON.ok, true);
  const fromHTML = parseTufteHTMLDocument(fromJSON.html, {fallbackId: doc.id});
  assert.equal(fromHTML.ok, true, JSON.stringify(fromHTML.diagnostics));
  const htmlAgain = renderArticle(fromHTML.document);
  assert.equal(htmlAgain.ok, true, JSON.stringify(htmlAgain.diagnostics));
  assert.equal(htmlAgain.html, fromJSON.html);
}
console.log('P6 conformance: two full articles, composite IDs, HTML/JSON reimport and byte-identical republish.');
