import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser=await launchPlaygroundBrowser();
try {
 const page=await browser.newPage({acceptDownloads:true});
 page.setDefaultTimeout(8000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route(/^https?:\/\/(player\.vimeo\.com|www\.youtube-nocookie\.com)\//,route=>route.fulfill({body:''}));
 await page.goto(process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5173/');
 const actions=page.locator('.tufte-playground-actions');
 const status=actions.getByRole('status');

 async function upload(kind,label,contents){
  const [chooser]=await Promise.all([
   page.waitForEvent('filechooser'),actions.getByRole('button',{name:label,exact:true}).click()
  ]);
  await chooser.setFiles({name:kind+'.'+(kind==='import'?'html':'json'),
   mimeType:kind==='import'?'text/html':'application/json',buffer:Buffer.from(contents)});
 }
 async function download(label){
  const [file]=await Promise.all([
   page.waitForEvent('download').catch(async()=>{throw Error(label+' download: '+await status.textContent());}),
   actions.getByRole('button',{name:label,exact:true}).click()
  ]);
  return readFile(await file.path(),'utf8');
 }
 const code='<pre class="fullwidth" dir="rtl"><code data-language="js">  &lt;x&gt;\t\n<span class="tufte-code-token" data-highlight="keyword">return</span></code></pre>';
 const official='<figure class="iframe-wrapper"><iframe src="https://www.youtube-nocookie.com/embed/YslQ2625TR4" title="Imported YouTube"></iframe></figure>';
 const custom='<div class="fullwidth tufte-embed" data-tufte-ratio="1.3333333333333333"><svg viewBox="0 0 960 720" width="960" height="720" aria-hidden="true" focusable="false"></svg><iframe src="https://player.vimeo.com/video/123" title="Imported Vimeo" width="960" height="720"></iframe></div>';
 const baseline=JSON.parse(await download('Save JSON'));
 await upload('import','Import HTML Blocks',code+official+custom);
 await status.getByText('Imported 3 HTML block(s).',{exact:true}).waitFor();
 const raw=await download('Save JSON');
 const stored=JSON.parse(raw);
 const appended=stored.lexicalState.root.children.at(-1).children.slice(-3);
 assert.deepEqual(appended.map(node=>node.type),['tufte-code','tufte-embed','tufte-embed']);
 assert.equal(appended[0].children.map(node=>node.text).join(''),'  <x>\t\nreturn');
 assert.equal(appended[0].children.at(-1).highlightType,'keyword');
 assert.equal(appended[2].aspectRatio,4/3);
 const prior=structuredClone(stored);
 prior.lexicalState.root.children.at(-1).children.splice(-3);
 assert.deepEqual(prior,baseline);

 await page.getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.tufte-menu-group').getByRole('button',{name:'Undo',exact:true}).click();
 assert.deepEqual(JSON.parse(await download('Save JSON')),baseline);
 await page.getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.tufte-menu-group').getByRole('button',{name:'Redo',exact:true}).click();
 assert.deepEqual(JSON.parse(await download('Save JSON')),stored);

 const published=await download('Export HTML');
 const publishedCode=await page.evaluate(html=>{
  const template=document.createElement('template');
  template.innerHTML=html;
  const block=template.content.querySelector('article').lastElementChild.querySelector('pre:last-of-type');
  return {classes:[...block.classList].sort(),direction:block.dir,
   language:block.firstElementChild.dataset.language,text:block.textContent,
   token:block.querySelector('.tufte-code-token').dataset.highlight};
 },published);
 assert.deepEqual(publishedCode,{classes:['fullwidth'],direction:'rtl',
  language:'js',text:'  <x>\t\nreturn',token:'keyword'});
 assert.match(published,/title="Imported YouTube" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation"/);
 await page.reload();
 await upload('open','Open JSON',raw);
 await status.getByText('JSON document opened.',{exact:true}).waitFor();
 assert.deepEqual(JSON.parse(await download('Save JSON')),stored);
 assert.equal(await download('Export HTML'),published);

 const publishedFragment=await page.evaluate(html=>{
  const template=document.createElement('template');
  template.innerHTML=html;
  return [...template.content.querySelector('article').lastElementChild.children]
   .slice(-3).map(node=>node.outerHTML).join('');
 },published);
 await upload('import','Import HTML Blocks',publishedFragment);
 await status.getByText('Imported 3 HTML block(s).',{exact:true}).waitFor();
 const twice=JSON.parse(await download('Save JSON'));
 assert.deepEqual(twice.lexicalState.root.children.at(-1).children.slice(-3),appended);

 const withTwoImports=await download('Export HTML');
 const editable=page.locator('.editor [contenteditable=true]').first();
 const editorDOM=await editable.innerHTML();
 for(const [fragment,diagnostic] of [
  [code+'<p>Unsupported paragraph</p>', /UNSUPPORTED_HTML_STRUCTURE.*children\[1\]/],
  [official.replace('youtube-nocookie.com','example.test'), /UNSAFE_EMBED.*attributes\.src/],
  [custom.replace('<svg ', '<svg style="color:red" '), /UNSUPPORTED_HTML_ATTRIBUTE.*attributes\.style/],
  ['<html>'+code+'</html>', /INVALID_HTML_STRUCTURE.*\$\.html/]
 ]){
  await upload('import','Import HTML Blocks',fragment);
  await status.getByText(diagnostic).waitFor();
  assert.equal(await editable.innerHTML(),editorDOM);
 }
 assert.deepEqual(JSON.parse(await download('Save JSON')),twice);
 assert.equal(await download('Export HTML'),withTwoImports);
 assert.deepEqual(errors,[]);
 console.log('F17/F18 HTML fragment import: code and both video wrappers, Undo/Redo, JSON reopen, republish/reimport, and atomic refusals PASS.');
}finally{
 await browser.close();
}
