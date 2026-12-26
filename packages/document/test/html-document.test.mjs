import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

import {parseTufteHTMLDocument} from '../dist/htmlTufteDocument.js';

const upstream=readFileSync(new URL('../../../fixtures/tufte/upstream/index.html',import.meta.url),'utf8');
const oldFrame='<iframe width="853" height="480" src="https://www.youtube.com/embed/YslQ2625TR4" frameborder="0" allowfullscreen>';
const currentFrame='<iframe src="https://www.youtube-nocookie.com/embed/YslQ2625TR4" title="Tufte CSS example">';
const article=(body)=>'<article><h1>Import test</h1><section>'+body+'</section></article>';

function imported(source,options){
 const result=parseTufteHTMLDocument(source,options);
 assert.ok(result.ok,JSON.stringify(result.diagnostics));
 return result.document;
}

test('official document accepts standard paragraph omission and rejects the legacy video at its attribute',()=>{
 const result=parseTufteHTMLDocument(upstream);
 assert.equal(result.ok,false);
 assert.match(result.diagnostics[0].path,/^\$\.html\.children.*\.attributes\.frameborder$/);
 assert.equal(result.diagnostics[0].code,'UNSUPPORTED_HTML_ATTRIBUTE');

 assert.ok(upstream.includes(oldFrame));
 const document=imported(upstream.replace(oldFrame,currentFrame));
 assert.equal(document.title,'Tufte CSS');
 assert.equal(document.locale,'en');
 assert.equal(document.lexicalState.root.children.length,9);
 assert.equal(document.lexicalState.root.children.flatMap(section=>section.children).length,60);
 const flattened=[];
 function visit(node){flattened.push(node);for(const child of node.children??[])visit(child);}
 visit(document.lexicalState.root);
 assert.equal(flattened.filter(node=>node.type==='tufte-sidenote'||node.type==='tufte-marginnote').length,7);
 assert.equal(flattened.find(node=>node.type==='tufte-embed').title,'Tufte CSS example');
 assert.ok(flattened.some(node=>node.type==='tufte-code'&&node.children.some(run=>run.text?.includes('frameborder'))));
});

test('preserves heading code, note adjacency and scoped IDs without inventing asset metadata',()=>{
 const id='z'.repeat(128),noteId='n'.repeat(128),inputId=`tufte-${id.length}-${id}-${noteId}`;
 const document=imported(
  `<article class="tufte-article" id="${id}-article" lang="ko"><h1 id="title">한글 <code>𐐷x</code></h1><p class="subtitle"><code>a</code></p><section>`+
  '<h2 id="section"><em>Section</em></h2><p><a href="#section">Jump</a><span class="newthought">Start'+
  `<label for="${inputId}" class="margin-toggle sidenote-number"></label></span>`+
  `<input id="${inputId}" type="checkbox" class="margin-toggle" aria-label="Toggle sidenote"><span class="sidenote"><strong>Note</strong></span></p>`+
  '<figure class="fullwidth"><img src="images/sample.png" class="imagequilt" alt="Image" width="120" height="60"><figcaption>Caption</figcaption></figure></section></article>'
 );
 assert.equal(document.id,id);
 assert.deepEqual(document.titleCode,[{start:3,end:6}]);
 assert.deepEqual(document.subtitleCode,[{start:0,end:1}]);
 const [,paragraph,figure]=document.lexicalState.root.children[0].children;
 assert.equal(paragraph.children[0].url,'#section');
 assert.equal(paragraph.children[1].kind,'newthought');
 assert.equal(paragraph.children[2].noteId,noteId);
 assert.equal(figure.children[0].type,'tufte-imagequilt');
 assert.equal(figure.children[0].width,120);
 assert.deepEqual(document.assets,[]);
});

test('unsupported nodes, ambiguous note controls and parser repairs produce a diagnostic without a document',()=>{
 const note='<label for="n" class="margin-toggle">⊕</label><input id="n" class="margin-toggle" type="checkbox"><span class="marginnote">note</span>';
 const cases=[
  [article('<p>visible</p><aside>content</aside>'),'UNSUPPORTED_HTML_STRUCTURE',/children/],
  [article('<p>before</li>after</p>'),'INVALID_HTML_STRUCTURE',/children/],
  [article('<section><p>nested</p></section>'),'UNSUPPORTED_HTML_STRUCTURE',/children/],
  [article('<p><img src="images/safe.png" alt="image" onclick="x"></p>'),'UNSUPPORTED_HTML_ATTRIBUTE',/onclick$/],
  [article('<p><img src="data:image/png;base64,AAAA" alt="image"></p>'),'UNSAFE_URL',/attributes\.src$/],
  [article('<p><a href="javascript:void(0)">link</a></p>'),'UNSAFE_URL',/attributes\.href$/],
  [article('<p><a href="/a"><a href="/b">nested</a></a></p>'),'INVALID_HTML_STRUCTURE',/children/],
  [article('<table>moved<tbody><tr><td><p>cell</p></td></tr></tbody></table>'),'INVALID_HTML_STRUCTURE',/children/],
  [article('<table><tr><td><p>cell</p></td></tr></table>'),'INVALID_HTML_STRUCTURE',/children/],
  [article('<p>'+note.replace('id="n"','id="m"')+'</p>'),'UNSUPPORTED_HTML_STRUCTURE',/children/],
  [article('<p>'+note+note+'</p>'),'INVALID_NOTE_ID',/attributes\.id$/],
  [article('<p>'+note+'</p><h2 id="n">conflict</h2>'),'INVALID_HTML_ANCHOR',/attributes\.id$/],
  [article('<p>'+note.replace('type="checkbox"','type="checkbox" aria-label="Wrong label"')+'</p>'),'UNSUPPORTED_HTML_STRUCTURE',/children/],
  [article('<pre><code>text</code></pre><div class="iframe-wrapper"><iframe title="video" src="https://example.test/movie"></iframe></div>'),'UNSAFE_EMBED',/attributes\.src$/],
  [article('<ol><li>one</li><li value="9">nine</li></ol>'),'UNSUPPORTED_HTML_STRUCTURE',/attributes\.value$/],
  [article('<ul><li>one</li></ul><ul><li>two</li></ul>'),'UNSUPPORTED_HTML_STRUCTURE',/children/],
  [article('<p>one</p>')+article('<p>two</p>'),'UNSUPPORTED_HTML_STRUCTURE',/^\$\.html$/],
  ['<!doctype html><html><head><base href="https://example.test/"></head><body>'+article('<p>text</p>')+'</body></html>','UNSUPPORTED_HTML_STRUCTURE',/children/],
  ['<!doctype html><html><head></head><body>'+article('<p>text</p>')+'</body></html></p>','INVALID_HTML_STRUCTURE',/children|^\$\.html$/],
  [article('<p>'+'<span class="sans">'.repeat(70)+'text'+'</span>'.repeat(70)+'</p>'),'LIMIT_EXCEEDED',/children/],
 ];
 for(const [source,code,path] of cases){
  const result=parseTufteHTMLDocument(source);
  assert.equal(result.ok,false,source);
  assert.equal(Object.hasOwn(result,'document'),false,source);
  assert.equal(result.diagnostics[0].code,code,JSON.stringify(result.diagnostics));
  assert.match(result.diagnostics[0].path,path);
 }
});

test('Tufte only accepts semantic text marks and default alignment',()=>{
 imported(article('<p><strong>one</strong><em>two</em><sup>3</sup><code>x</code></p>'));
 for(const fragment of ['<u>x</u>','<s>x</s>','<sub>x</sub>','<mark>x</mark>']){
  const result=parseTufteHTMLDocument(article('<p>'+fragment+'</p>'));
  assert.equal(result.ok,false);
  assert.ok(result.diagnostics.some(d=>d.code==='UNSUPPORTED_HTML_STRUCTURE'));
 }
 assert.equal(parseTufteHTMLDocument(article('<p class="tufte-align-right">x</p>')).ok,false);
});
