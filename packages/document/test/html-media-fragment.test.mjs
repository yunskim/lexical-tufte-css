import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as document from '@lexical-tufte/document/html-media-fragment';

test('imports code with preserved whitespace and published video wrappers',()=>{
 assert.equal(typeof document.parseTufteMediaFragment,'function');
 const html='<pre class="fullwidth" dir="rtl"><code data-language="js">  &lt;x&gt;\t\n<span class="tufte-code-token" data-highlight="keyword">return</span></code></pre>'+
  '<figure class="iframe-wrapper"><iframe src="https://www.youtube-nocookie.com/embed/YslQ2625TR4" title="Example" width="853" height="480" allowfullscreen></iframe></figure>';
 const result=document.parseTufteMediaFragment(html);
 assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
 const [code,video]=result.blocks;
 assert.equal(code.width,'fullwidth');
 assert.equal(code.format,'');
 assert.equal(document.parseTufteMediaFragment(html.replace('fullwidth','fullwidth tufte-align-right')).ok,false);
 assert.equal(code.direction,'rtl');
 assert.equal(code.language,'js');
 assert.equal(code.children.map(child=>child.text).join(''),'  <x>\t\nreturn');
 assert.equal(code.children.at(-1).highlightType,'keyword');
 assert.equal(video.layout,'tufte');
 assert.equal(video.provider,'youtube');
 assert.equal(video.aspectRatio,16/9);
});

test('rejects unsupported syntax, structure and attributes without partial output',()=>{
 const valid='<pre><code>Keep</code></pre>';
 const frame='<iframe src="https://player.vimeo.com/video/123" title="Example"></iframe>';
 for(const [input,code,path] of [
  [valid+'<p>extra</p>', 'UNSUPPORTED_HTML_STRUCTURE', '$.html.children[1]'],
  ['<pre><code><strong>text</strong></code></pre>', 'UNSUPPORTED_HTML_STRUCTURE', '$.html.children[0].children[0].children[0]'],
  ['<pre><code data-language="x y">bad</code></pre>', 'INVALID_LANGUAGE', '$.html.children[0].children[0].attributes.data-language'],
  ['<figure class="iframe-wrapper">'+frame.replace('player.vimeo.com','example.test')+'</figure>', 'UNSAFE_EMBED', '$.html.children[0].children[0].attributes.src'],
  ['<figure class="iframe-wrapper">'+frame.replace('<iframe ', '<iframe srcdoc="text" ')+'</figure>', 'UNSUPPORTED_HTML_ATTRIBUTE', '$.html.children[0].children[0].attributes.srcdoc'],
  ['<figure class="iframe-wrapper">'+frame.replace('title="Example"', 'title=""')+'</figure>', 'INVALID_EMBED_TITLE', '$.html.children[0].children[0].attributes.title'],
  ['<html>'+valid+'</html>', 'INVALID_HTML_STRUCTURE', '$.html'],
  ['<pre><code>bad</pre>', 'INVALID_HTML_STRUCTURE', '$.html.children[0].children[0]']
 ]){
  const result=document.parseTufteMediaFragment(input);
  assert.equal(result.ok,false,input);
  assert.equal('blocks' in result,false,input);
  assert.equal(result.diagnostics[0].code,code,input);
  assert.equal(result.diagnostics[0].path,path,input);
 }
});


test('accepts a published ratio spacer and refuses altered presentation or iframe policy',()=>{
 const html='<div class="fullwidth tufte-embed" data-tufte-ratio="1.3333333333333333">'+
  '<svg viewBox="0 0 960 720" width="960" height="720" aria-hidden="true" focusable="false"></svg>'+
  '<iframe src="https://player.vimeo.com/video/123" title="Ratio" width="960" height="720"></iframe></div>';
 const imported=document.parseTufteMediaFragment(html);
 assert.equal(imported.ok,true,JSON.stringify(imported.diagnostics));
 assert.deepEqual(imported.blocks,[{
  type:'tufte-embed',version:1,provider:'vimeo',src:'https://player.vimeo.com/video/123',
  title:'Ratio',wrapper:'div',width:'fullwidth',aspectRatio:4/3
 }]);
 for(const [changed,code,path] of [
  [html.replace('0 0 960 720','0 0 960 540'),'UNSUPPORTED_HTML_STRUCTURE','$.html.children[0].children[0]'],
  [html.replace('title="Ratio"','title="Ratio" sandbox=""'),'UNSUPPORTED_HTML_ATTRIBUTE','$.html.children[0].children[1].attributes.sandbox'],
  [html.replace('height="720"></iframe>','height="100"></iframe>'),'INVALID_EMBED_LAYOUT','$.html.children[0].children[1].attributes.height']
 ]){
  const result=document.parseTufteMediaFragment(changed);
  assert.equal(result.ok,false);
  assert.equal(result.diagnostics[0].code,code);
  assert.equal(result.diagnostics[0].path,path);
 }
});
