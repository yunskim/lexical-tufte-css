import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium, webkit} from 'playwright';
import {renderArticle} from '../packages/render/dist/index.js';

const source = new URL('../packages/theme/dist/', import.meta.url);
const doc = JSON.parse(await readFile(new URL('../fixtures/tufte/server-document.json', import.meta.url), 'utf8'));
const rendered = renderArticle(doc);
assert.equal(rendered.ok, true, JSON.stringify(rendered.diagnostics));

const shell = (head, body) => '<!doctype html><html lang="en"><meta charset="utf-8">'+
 '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Theme modes</title>'+head+body+'</html>';
const link = name => '<link rel="stylesheet" href="/theme/'+name+'.css">';
const firstNoteId = rendered.html.match(/<input[^>]*\bid="([^"]+)"/)?.[1];
assert.ok(firstNoteId);
const host = '<link rel="stylesheet" href="/admin.css">'+
 '<header id="admin"><h1>Dashboard</h1><p>Admin controls</p><label>Search</label>'+
 '<a href="#'+firstNoteId+'">Jump to note</a></header>';
const adminCSS = 'html {font-size:20px} body {margin:0;background:#eee;font:20px sans-serif} '+
 '#admin h1 {font-size:29px;margin:12px} #admin p {width:100%;font-size:18px} '+
 '.tufte-embedded {width:min(var(--fixture-width, 100%), 100%)}';
const routes = new Map([
 ['/bare', ['text/html', shell('', host)]],
 ['/unstyled', ['text/html', shell('', rendered.html)]],
 ['/embedded', ['text/html', shell(link('embedded'), host+'<main class="tufte-embedded">'+rendered.html+'</main>')]],
 ['/full', ['text/html', shell(link('full-page'), rendered.html)]],
 ['/admin.css', ['text/css', adminCSS]],
 ['/fixture.svg', ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="20"><rect width="50" height="20"/></svg>']],
]);
const allowedAsset = /^\/theme\/(?:[a-z-]+\.css|fonts\/[a-z.-]+\.(?:css|woff2)|et-book\/[a-z-]+\/[a-z-]+\.woff)$/;
const server = createServer(async (request,response) => {
 try {
  let resource = routes.get(request.url);
  if (!resource && allowedAsset.test(request.url)) {
   const path = request.url.slice('/theme/'.length);
   const mime = path.endsWith('.css') ? 'text/css' : path.endsWith('.woff2') ? 'font/woff2' : 'font/woff';
   resource = [mime, await readFile(new URL(path,source))];
  }
  if (!resource) {response.writeHead(404).end();return;}
  response.writeHead(200,{'Content-Type':resource[0], 'Content-Security-Policy':"default-src 'self'; script-src 'none'"});
  response.end(resource[1]);
 } catch {response.writeHead(404).end();}
});
let browser;
try {
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const base = 'http://127.0.0.1:'+server.address().port;
 if (process.env.TUFTE_TEST_ENGINE === 'webkit') {
  const installed = await access(webkit.executablePath()).then(() => true, () => false);
  if (installed) browser = await webkit.launch();
  else {
   const {launchPlaygroundBrowser} = await import('../playground/browser-test-runtime.mjs');
   assert.equal(process.env.TUFTE_PLAYGROUND_BROWSER ?? 'webkit', 'webkit');
   browser = await launchPlaygroundBrowser();
  }
 } else {
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
 }
 const page = await browser.newPage({javaScriptEnabled:false, viewport:{width:1440,height:900}});
 const adminGeometry = () => page.locator('#admin').evaluate(element=>({
  rootFont:getComputedStyle(document.documentElement).fontSize,
  bodyBackground:getComputedStyle(document.body).backgroundColor,
  headingSize:getComputedStyle(element.querySelector('h1')).fontSize,
  headingMargin:getComputedStyle(element.querySelector('h1')).marginTop,
  paragraphSize:getComputedStyle(element.querySelector('p')).fontSize,
  cursor:getComputedStyle(element.querySelector('label')).cursor,
 }));
 await page.goto(base+'/bare');
 const baseline = await adminGeometry();
 await page.goto(base+'/embedded');
 assert.deepEqual(await adminGeometry(),baseline);
 assert.equal(await page.locator('article > h1').evaluate(node=>getComputedStyle(node).fontSize),'48px');
 const input=page.locator('article input.margin-toggle').first();
 const note=input.locator('xpath=following-sibling::span[1]');
 assert.equal(await note.isVisible(),true);
 assert.equal(await input.evaluate(node=>{
  node.focus();
  return node === document.activeElement;
 }),false,'Expanded desktop notes should not create invisible tab stops');
 await page.getByRole('link',{name:'Jump to note'}).click();
 assert.equal(new URL(page.url()).hash,'#'+firstNoteId);
 assert.ok(await page.evaluate(()=>window.scrollY)>0,'Wide layout must still scroll to linked notes');
 for (const width of [761,760,759,375]) {
  // Keep the viewport wide to verify column-width behavior inside a host page.
  await page.locator('.tufte-embedded').evaluate((node,width)=>node.style.inlineSize=width+'px',width);
  assert.deepEqual(await adminGeometry(),baseline);
  assert.equal(await note.isVisible(),width>760);
  if (width<=760) {
   const label = page.locator('article label[for="'+await input.getAttribute('id')+'"]');
   assert.ok((await input.getAttribute('aria-label'))?.length);
   await input.focus();
   await page.keyboard.press('Space');
   assert.equal(await input.isChecked(),true);
   assert.equal(await label.evaluate(node=>getComputedStyle(node).outlineStyle),'solid');
   assert.equal(await note.isVisible(),true);
   await label.click();
   assert.equal(await input.isChecked(),false);
  }
  assert.equal(await page.locator('.tufte-embedded').evaluate(node=>node.scrollWidth<=node.clientWidth+1),true,
   'Embedded content overflows at '+width);
 }
 await page.goto(base+'/full');
 assert.equal(await page.locator('html').evaluate(node=>getComputedStyle(node).fontSize),'15px');
 assert.equal(await page.locator('article > h1').evaluate(node=>getComputedStyle(node).fontSize),'48px');
 assert.equal(await page.locator('article').evaluate(node=>node.getAttribute('contenteditable')),null);
 assert.equal(await page.locator('script').count(),0);
 await page.goto(base+'/unstyled');
 assert.equal(await note.isVisible(),true,'Content stays readable without styles or scripts');
 console.log('P4 theme: standalone full page, host CSS isolation, local 761/760/759/375px modes, and no-JS toggle passed.');
} finally {
 await browser?.close();
 server.close();
}
