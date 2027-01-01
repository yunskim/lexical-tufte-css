import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout} from 'node:timers/promises';
import {chromium} from 'playwright';

const url='http://127.0.0.1:5237/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5237','--strictPort','--config','../../tests/vite-publication.config.mjs'],{cwd:'examples/editor',stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw Error('Editor server exited');
  try{if((await fetch(url)).ok)break;}catch{}
  await setTimeout(100);
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 const p=await browser.newPage();
 p.setDefaultTimeout(4000);
 await p.goto(url);
 await p.evaluate(async path=>{
  const {mountPublicationHarness}=await import(path+'test/publication-browser-harness.mjs');
  const {registerReferenceCompletion}=await import(path+'src/index.ts');
  const harness=mountPublicationHarness();
  window.snapshot=()=>harness.snapshot().document;
  window.stopCompletion=registerReferenceCompletion(harness.editor,{provider:{
   async search({text,kinds}){
    if(text==='failure')throw Error('Offline');
    return {items:[{id:'same',namespace:'work',kind:kinds[0],title:text}],nextCursor:null};
   },
   async resolve(ref,signal){
    if(window.revoked)return null;
    if(window.delayed)await new Promise(done=>window.release=done);
    return {...ref,title:'회의 자료 정리'};
   },
  }});
 },'/@fs'+new URL('../packages/lexical/',import.meta.url).pathname);
 const title=p.locator('h2').first();
 await title.evaluate(el=>{el.closest('[contenteditable]').focus();getSelection().collapse(el.firstChild.firstChild,0);});
 const option=p.getByRole('option');
 for(const scope of ['page','asset','task','thread']){
  const kind=scope==='page'?'document':scope;
  await p.keyboard.insertText('[['+scope+':회의  자료 정리');
  await option.waitFor();
  assert.equal(await option.locator('span').textContent(),'회의 자료 정리');
  await p.keyboard.press('Tab');
  const link=title.locator('[data-host-kind="'+kind+'"]');
  await link.waitFor();
  await p.keyboard.insertText(' next ');
  assert.equal(await link.textContent(),'회의 자료 정리');
 }
 const nodes=await p.evaluate(()=>window.snapshot().lexicalState.root.children[0].children[0].children);
 assert.deepEqual(nodes.filter(n=>n.type==='host-link').map(n=>n.reference.kind),['document','asset','task','thread']);
 assert.equal(nodes.at(-1).text,' next 검증 제목');
 await p.keyboard.insertText('[[task:failure');
 await p.getByText(/Search unavailable/).waitFor();
 await p.keyboard.insertText(' retry');
 await option.waitFor();
 await p.evaluate(()=>window.revoked=true);
 await p.keyboard.press('Tab');
 await p.getByText(/Link unavailable/).waitFor();
 assert.match(await title.innerText(),/failure retry/);
 await p.evaluate(()=>{window.revoked=false;window.delayed=true;});
 await p.keyboard.insertText(' again');
 await option.waitFor();
 await p.keyboard.press('Tab');
 await p.waitForFunction(()=>!!window.release);
 await p.keyboard.insertText(' later');
 await p.evaluate(()=>window.release());
 await option.waitFor();
 await p.keyboard.press('Escape');
 assert.match(await title.innerText(),/again later/);
 const root=p.locator('[contenteditable=true]').first();
 await root.dispatchEvent('compositionstart',{data:'ㅎ'});
 assert.equal(await option.count(),0);
 await root.dispatchEvent('compositionend',{data:'회'});
 await option.waitFor();
 await p.keyboard.press('Escape');
 await p.evaluate(()=>window.stopCompletion());
 assert.equal(await p.locator('.tufte-reference-completion').count(),0);
 console.log('Four host kinds, Korean spaces, surrounding text, revoked access, stale completion and cleanup PASS');
}finally{await browser?.close();server.kill();}
