import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const root=new URL('../',import.meta.url);
const upstream=await readFile(new URL('fixtures/tufte/upstream/index.html',root),'utf8');
const tufteCSS=await readFile(new URL('fixtures/tufte/upstream/tufte.css',root),'utf8');
const publicationCSS=await readFile(new URL('packages/render/styles.css',root),'utf8');
const oldFrame='<iframe width="853" height="480" src="https://www.youtube.com/embed/YslQ2625TR4" frameborder="0" allowfullscreen>';
const safeFrame='<iframe src="https://www.youtube-nocookie.com/embed/YslQ2625TR4" title="Tufte CSS example">';
const browser=await launchPlaygroundBrowser();
try{
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}});
 page.setDefaultTimeout(10000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route(/^https?:\/\/(player\.vimeo\.com|www\.youtube-nocookie\.com)\//,route=>route.fulfill({body:''}));
 await page.goto(process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5173/');
 const actions=page.locator('.tufte-playground-actions');
 const editor=page.locator('.editor [contenteditable=true]').first();
 const status=actions.getByRole('status');

 async function upload(label,source){
  const [chooser]=await Promise.all([
   page.waitForEvent('filechooser'),actions.getByRole('button',{name:label,exact:true}).click(),
  ]);
  const html=label==='Open HTML Document';
  await chooser.setFiles({
   name:html?'document.html':'document.json',mimeType:html?'text/html':'application/json',buffer:Buffer.from(source),
  });
 }
 async function expectStatus(text){
  try{await status.getByText(text,{exact:typeof text==='string'}).waitFor();}
  catch(error){throw new Error(`Expected ${text}, received "${await status.textContent()}"`,{cause:error});}
 }
 async function download(label){
  const [file]=await Promise.all([
   page.waitForEvent('download').catch(async()=>{throw Error(label+' download: '+await status.textContent());}),
   actions.getByRole('button',{name:label,exact:true}).click(),
  ]);
  return readFile(await file.path(),'utf8');
 }
 async function openHTML(source){
  await upload('Open HTML Document',source);
  await expectStatus('HTML document opened.');
 }
 async function jsonRoundtrip(before,publication){
  await page.reload();
  await upload('Open JSON',before);
  await expectStatus('JSON document opened.');
  assert.equal(await download('Save JSON'),before);
  assert.equal(await download('Export HTML'),publication);
 }

 // Project publication round-trip through the product command.
 const published=await download('Export HTML');
 await openHTML(published);
 assert.equal(await download('Export HTML'),published);
 const initial=JSON.parse(await download('Save JSON'));
 assert.deepEqual(initial.assets,[]);

 // Imported content is editable, and the replacement becomes the undo baseline.
 const title=editor.locator('h1').first();
 await title.click();
 await page.keyboard.press('End');
 await page.keyboard.insertText(' HTML import');
 const edited=JSON.parse(await download('Save JSON'));
 assert.equal(edited.title,initial.title+' HTML import');
 async function editingCommand(name){
  await page.getByRole('button',{name:'More',exact:true}).click();
  await page.locator('.tufte-menu-group').getByRole('button',{name,exact:true}).click();
 }
 const beforeReject=await editor.innerHTML();
 for(const [source,diagnostic] of [
  [upstream,/UNSUPPORTED_HTML_ATTRIBUTE.*\.attributes\.frameborder/],
  [published.replace('</section>','<aside>Unsupported</aside></section>'),/UNSUPPORTED_HTML_STRUCTURE.*children/],
  [published+published,/UNSUPPORTED_HTML_STRUCTURE.*\$\.html/],
  ['<article><h1>List</h1><section><ol><li>One</li><li value="9">Nine</li></ol></section></article>',
   /UNSUPPORTED_HTML_STRUCTURE.*\.attributes\.value/],
 ]){
  await upload('Open HTML Document',source);
  await expectStatus(diagnostic);
  assert.equal(await editor.innerHTML(),beforeReject);
 }
 assert.deepEqual(JSON.parse(await download('Save JSON')),edited);
 await editingCommand('Undo');
 assert.deepEqual(JSON.parse(await download('Save JSON')),initial);
 await editingCommand('Redo');
 assert.deepEqual(JSON.parse(await download('Save JSON')),edited);

 // Use the immutable full example with only its active iframe explicitly updated.
 await openHTML(upstream.replace(oldFrame,safeFrame));
 const officialJSON=await download('Save JSON');
 const official=JSON.parse(officialJSON);
 const officialHTML=await download('Export HTML');
 assert.equal(official.lexicalState.root.children.length,9);
 assert.equal(official.lexicalState.root.children.flatMap(section=>section.children).length,60);
 const officialStructure=await page.evaluate(({upstream,officialHTML})=>{
  const parse=source=>new DOMParser().parseFromString(source,'text/html').querySelector('article');
  const asStructure=article=>({
   title:article.querySelector('h1').textContent,
   sections:[...article.querySelectorAll(':scope > section')].map(section=>
    [...section.children].map(block=>[block.tagName,block.querySelector(':scope > img')?.getAttribute('src')??null])),
   notes:[...article.querySelectorAll('input.margin-toggle')].map(node=>node.nextElementSibling.className),
   anchoredLabel:article.querySelector('span.newthought > label.sidenote-number')!==null,
   code:[...article.querySelectorAll('pre code')].map(node=>node.textContent),
  });
  return [asStructure(parse(upstream)),asStructure(parse(officialHTML))];
 },{upstream,officialHTML});
 assert.deepEqual(officialStructure[1],officialStructure[0]);
 await jsonRoundtrip(officialJSON,officialHTML);
 await openHTML(officialHTML);
 assert.equal(await download('Save JSON'),officialJSON);
 assert.equal(await download('Export HTML'),officialHTML);

 // Third-party supported article with a native table, heading marks and author note IDs.
 const thirdParty='<article><h1 id="start">다국어 <code>JSON</code></h1><p class="subtitle">Round trip</p>'+
  '<section><h2 id="section">Section</h2><p><a href="#n">Note link</a> body <label for="n" class="margin-toggle sidenote-number"></label>'+
  '<input class="margin-toggle" type="checkbox" id="n"><span class="sidenote">Visible note</span></p>'+
  '<dl><dt>Term</dt><dd><p>Definition</p></dd></dl><ol start="2"><li>One</li><li>Two</li></ol>'+
  '<div class="table-wrapper" role="region" aria-label="Wide data" tabindex="0"><table><caption>Wide data</caption>'+
  '<colgroup><col width="800"><col width="800"></colgroup><thead><tr><th scope="col" tabindex="0"><p>Column A</p></th>'+
  '<th scope="col" tabindex="0"><p>Column B</p></th></tr></thead><tbody><tr><td><p>Left</p></td><td><p>Right</p></td></tr></tbody>'+
  '</table></div></section></article>';
 await openHTML(thirdParty);
 const thirdPartyJSON=await download('Save JSON');
 const thirdPartyHTML=await download('Export HTML');
 assert.deepEqual(JSON.parse(thirdPartyJSON).titleCode,[{start:4,end:8}]);
 await jsonRoundtrip(thirdPartyJSON,thirdPartyHTML);
 const publication=await browser.newPage();
 await publication.setContent('<!doctype html><meta name="viewport" content="width=device-width"><style>'+
  tufteCSS+'\n'+publicationCSS+'</style>'+thirdPartyHTML);
 for(const width of [375,759,760,761,1440]){
  await publication.setViewportSize({width,height:900});
  const note=publication.locator('span.sidenote');
  const toggle=publication.getByRole('checkbox',{name:'Toggle sidenote'});
  const table=publication.getByRole('region',{name:'Wide data'});
  assert.equal(await table.locator('th[scope="col"]').count(),2);
  const tableWidth=await table.evaluate(node=>({actual:node.scrollWidth,available:node.clientWidth}));
  assert.ok(tableWidth.actual>tableWidth.available,`Expected scrollable table at ${width}px: ${JSON.stringify(tableWidth)}`);
  assert.equal(await publication.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.equal(await note.isVisible(),width>760);
  await table.focus();
  await publication.keyboard.press('Tab');
  assert.equal(await table.locator('th').first().evaluate(node=>node===document.activeElement),true);
  if(width<=760){
   await toggle.focus();
   await publication.keyboard.press('Space');
   assert.equal(await note.isVisible(),true);
   await publication.keyboard.press('Space');
   assert.equal(await note.isVisible(),false);
  }
  const link=publication.getByText('Note link');
  const href=await link.getAttribute('href');
  assert.equal(await publication.locator('input.margin-toggle').getAttribute('id'),href.slice(1));
 }
 assert.deepEqual(errors,[]);
 console.log('P2.4.a products: single publication, 9-section upstream, third-party article, edit/JSON/republish, refusal/undo, responsive notes and accessible table PASS.');
}finally{
 await browser.close();
}
