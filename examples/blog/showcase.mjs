import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {canonicalizeDocument} from '@lexical-tufte/document';
import {parseTufteHTMLDocument} from '@lexical-tufte/document/html-document';
import {renderArticle} from '@lexical-tufte/render';

const output = process.argv[2];
if (!output) throw Error('Provide a new output directory.');

const repo = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, repo), 'utf8');
const extras = parseTufteHTMLDocument(await read('fixtures/tufte/showcase-extras.html'), {
  fallbackId: 'showcase-extras',
});
if (!extras.ok) throw Error(JSON.stringify(extras.diagnostics));

const documents = [
  ['tufte-sample', JSON.parse(await read('playground/overlay/packages/lexical-playground/src/plugins/tufte-sample.json'))],
  ['tables-and-notes', JSON.parse((await read('fixtures/tufte/server-document.json'))
    .replaceAll('"/fixture.svg"', '"/tufte-sample/img/rhino.png"'))],
  ['showcase-extras', extras.document],
].map(([filename, document]) => {
  const saved = canonicalizeDocument(document);
  const rendered = renderArticle(document, {scopeHeadingIds: true});
  if (!saved.ok || !rendered.ok) {
    throw Error(JSON.stringify([...saved.diagnostics, ...rendered.diagnostics]));
  }
  return {filename, articleId: document.id + '-article', json: saved.value, html: rendered.html};
});

const root = resolve(output);
const theme = new URL('.', import.meta.resolve('@lexical-tufte/theme/full-page.css'));
await mkdir(root);
try {
  await mkdir(join(root, 'theme'));
  await mkdir(join(root, 'tufte-sample'));
  for (const file of ['full-page.css', 'upstream.css', 'publication.css', 'fonts', 'et-book']) {
    await cp(new URL(file, theme), join(root, 'theme', file), {recursive: true});
  }
  await cp(new URL('fixtures/tufte/upstream/img', repo), join(root, 'tufte-sample', 'img'), {recursive: true});
  for (const {filename, json} of documents) {
    await writeFile(join(root, filename + '.json'), json + '\n', {flag: 'wx'});
  }
  await writeFile(join(root, 'index.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Lexical Tufte CSS · F01–F22</title><link rel="stylesheet" href="theme/full-page.css"></head>
<body><header><h1>Lexical Tufte CSS · F01–F22</h1>
<p>아래 JSON을 Playground의 <strong>Open JSON</strong>에서 열어 편집할 수 있습니다.</p>
<ul><li><a href="#${documents[0].articleId}">공식 Tufte 예제와 영상·코드·제사</a> · <a href="tufte-sample.json" download>JSON</a></li>
<li><a href="#${documents[1].articleId}">표·노트·그림의 폭과 토글</a> · <a href="tables-and-notes.json" download>JSON</a></li>
<li><a href="#${documents[2].articleId}">목록·인용 출처·제목 코드·ImageQuilt</a> · <a href="showcase-extras.json" download>JSON</a></li></ul>
</header><main>${documents.map(document => document.html).join('\n')}</main></body></html>
`, {flag: 'wx'});
} catch (error) {
  await rm(root, {recursive: true, force: true});
  throw error;
}
console.log('Generated 3 articles and editable JSON in ' + root);
