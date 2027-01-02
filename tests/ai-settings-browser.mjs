import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';

const {chromium,webkit}=await import(process.env.TUFTE_PLAYWRIGHT_MODULE||'playwright');
const fixture=mkdtempSync(join(tmpdir(),'ai-settings-'));
const binary=join(fixture,'codex-test');
const book=process.env.AI_BOOK_ROOT;
const loginOnly=process.env.AI_LOGIN_ONLY==='1';
writeFileSync(binary,`#!/usr/bin/env node
 if(process.argv.slice(2).join(' ')==='login status')process.exit(0);
 process.stdin.resume().on('end',()=>console.log(JSON.stringify({text:'문장을 간단하게 바꾸었다.',reason:'간결하게 수정했습니다.'})));
`,{mode:0o700});
const args=book?[join(book,'editor/review.mjs'),'serve']:[resolve(process.env.AI_PACKAGE_DIR,'ai-local.mjs')];
const child=spawn(process.execPath,args,{
 env:{...process.env,BOOK_REVIEW_DIR:fixture,...(loginOnly?{}:{TUFTE_CODEX_BIN:binary,BOOK_CODEX_BIN:binary})},
 stdio:['ignore','pipe','inherit']
});
try{
 const url=await new Promise((ok,fail)=>{
  const timeout=setTimeout(()=>fail(Error('Server timeout')),15000);
  child.stdout.once('data',chunk=>{clearTimeout(timeout);ok(chunk.toString().trim());});
  child.once('exit',()=>{clearTimeout(timeout);fail(Error('Server stopped'));});
 });
 assert.ok(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url));
 const forbidden=await fetch(url+'api/ai/connect',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:'{"id":"codex"}'});
 assert.equal(forbidden.status,403);
 for(const [engine,width] of [[chromium,1280],[webkit,375]]){
  const phone=width===375;
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({viewport:{width,height:880},isMobile:phone,hasTouch:phone});
   page.setDefaultTimeout(5000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const requests=[];
   page.on('request',r=>{if(r.method()==='POST')requests.push(new URL(r.url()).pathname);});
   const box=page.locator('.tufte-ai-settings');
   const summary=box.locator('summary');
   const click=el=>phone?el.tap():el.click();
   const button=name=>page.getByRole('button',{name,exact:true});
   const toggle=()=>phone?summary.tap():summary.press('Enter');
   async function picture(name){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.AI_CAPTURE_DIR)await page.screenshot({path:join(process.env.AI_CAPTURE_DIR,
      (book?'book':'plugin')+'-'+width+'-'+name+'.png')});
   }
   await page.goto(url);
   const editor=page.locator('[data-lexical-editor]');
   await editor.locator('p').first().waitFor();
   const draft=await editor.innerText();
   await toggle();
   const select=box.locator('select');
   await select.waitFor();
   assert.ok((await select.boundingBox()).height>=44);
   await select.selectOption('openai');
   const key=box.locator('[type=password]');
   await key.fill('mock-key');
   await select.selectOption('claude');
   assert.equal(await key.inputValue(),'');
   await click(button(book?'확인 후 연결':'Check and connect')); // blank model must fail locally, no provider request
   await box.getByRole('alert').waitFor();
   await picture('error');
   await select.selectOption('ollama');
   assert.equal(await key.count(),0);
   await select.selectOption('codex');
   await click(button(book?'확인 후 연결':'Check and connect'));
   await summary.filter({hasText:book?'Codex CLI 연결됨':'Codex CLI connected'}).waitFor();
   assert.equal(await page.locator('.tufte-ai-settings summary:focus').count(),1);
   assert.equal(await editor.innerText(),draft);
   assert.ok(!requests.some(x=>x.includes('suggest')||x.includes('discussion')));
   await picture('connected');
   if(!loginOnly){
    await click(book?page.locator('#ask'):button('+ AI request'));
    await editor.locator('p').nth(1).waitFor();
    await page.keyboard.insertText('간결하게');
    await click(book?page.locator('#send'):button('Send to AI'));
    if(book)await page.locator('#showResult').waitFor();
    else await button('Approve').waitFor();
    assert.equal(requests.filter(x=>x.includes('suggest')||x.includes('discussion')).length,1);
    if(!book)await click(button('Reject'));
   }
   await toggle();
   await click(button(book?'연결 해제':'Disconnect'));
   await summary.filter({hasText:book?'연결 안 됨':'Disconnected'}).waitFor();
   assert.equal(await editor.locator('p').first().innerText(),draft);
   assert.deepEqual(errors,[]);
   console.log(book?'book':'installed',engine.name(),width,loginOnly?'login only':'simulated edit','PASS');
  }finally{await browser.close();}
 }
}finally{
 if(child.exitCode===null&&child.signalCode===null){
  const exit=once(child,'exit');child.kill();await exit;
 }
 rmSync(fixture,{recursive:true,force:true});
}
