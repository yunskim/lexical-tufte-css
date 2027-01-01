import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';

const base=process.env.EDITOR_URL??'http://127.0.0.1:5197/';
const url=new URL('host-assets.html',base).href;
const server=process.env.EDITOR_URL?null:spawn(process.execPath,[
 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5197','--strictPort'
],{cwd:'examples/editor',stdio:'ignore'});
let browser;
try{
 for(let n=0;n<100;n++){
  try{if((await fetch(url)).ok)break;}catch{}
  if(n===99)throw Error('Host asset fixture server not ready');
  await sleep(100);
 }
 browser=await chromium.launch({
  headless:true,
  ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
  args:['--no-sandbox']
 });
 const page=await browser.newPage({hasTouch:true});
 page.setDefaultTimeout(6000);
 const calls=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const pdf={id:'opaque',title:'검토 자료',mediaType:'application/pdf',currentRevision:'r2',url:'private'};
 await page.route('**/api/catalog/search',async route=>{
  const query=route.request().postDataJSON();
  calls.push(query);
  if(query.text==='거부')return route.fulfill({status:403,body:'private'});
  if(query.text==='지연')await sleep(650);
  if(query.text==='없음')return route.fulfill({json:{items:[],nextCursor:null}});
  if(query.mediaTypes)return route.fulfill({json:{items:[pdf],nextCursor:null}});
  if(query.cursor)return route.fulfill({json:{items:[{id:'audio',title:'소리',mediaType:'audio/flac'}],nextCursor:null}});
  return route.fulfill({json:{items:[
   pdf,{id:'mov',title:'시안',mediaType:'video/mp4'},
   {id:'img',title:'길게 표시되는 이름'.repeat(12),mediaType:'image/jpeg'},
   {id:'mesh',title:'입체',mediaType:'model/gltf+json',kind:'model'},
   {id:'other',title:'알 수 없음',mediaType:'application/octet-stream',kind:'unavailable'}
  ],nextCursor:'opaque:2'}});
 });
 await page.goto(url+'?catalog');
 const trigger=page.getByRole('button',{name:'자산 라이브러리',exact:true});
 await trigger.waitFor();
 const original=await page.getByTestId('host-first-json').textContent();
 assert.equal(calls.length,0);
 await trigger.focus();await page.keyboard.press('Enter');
 const dialog=page.getByRole('dialog',{name:'자산 라이브러리'});
 const input=dialog.getByRole('searchbox');
 const button=name=>dialog.getByRole('button',{name,exact:true});
 const radio=name=>dialog.getByRole('radio',{name});
 await radio(/검토 자료/).waitFor();
 assert.equal(await dialog.locator('input[type=file]').count(),0);
 assert.equal(await radio(/알 수 없음/).isDisabled(),true);
 assert.equal(calls[0].text,'');
 for(const width of [1280,760,375,320,1280]){
  await page.setViewportSize({width,height:750});
  await page.emulateMedia({colorScheme:width===320?'dark':'light'});
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth));
 }
 await button('더 보기').tap();
 await radio(/소리/).waitFor();
 assert.equal(calls.at(-1).cursor,'opaque:2');
 await input.fill('거부');await input.press('Enter');
 await dialog.getByRole('alert').waitFor();
 assert.equal(await dialog.getByRole('radio').count(),0);
 await input.fill('없음');await button('다시 검색').click();
 await dialog.getByText('검색 결과가 없습니다.').waitFor();
 await input.fill('지연');await input.press('Enter');
 await dialog.getByRole('status').waitFor();
 await input.fill('자료');await dialog.getByRole('combobox').selectOption({label:'PDF'});
 await button('검색').click();await radio(/검토 자료/).waitFor();
 await sleep(750);
 assert.equal(await dialog.getByRole('radio').count(),1);
 assert.deepEqual(calls.at(-1).mediaTypes,['application/pdf']);
 await radio(/검토 자료/).check();await button('선택').click();
 await dialog.waitFor({state:'hidden'});
 assert.deepEqual(JSON.parse(await page.getByTestId('catalog-choice').textContent()),{namespace:'alpha',assetId:'opaque',revisionId:'r2'});
 assert.equal(await page.getByTestId('host-first-json').textContent(),original);
 await trigger.focus();await page.keyboard.press('Enter');await input.waitFor();
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 assert.ok(await trigger.evaluate(el=>document.activeElement===el));
 assert.deepEqual(errors,[]);
 console.log('Catalog discovery, paging, cancellation, retry, host selection and focus OK');
}finally{await browser?.close();server?.kill();}
