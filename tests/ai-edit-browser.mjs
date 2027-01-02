import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {createServer} from '../examples/editor/node_modules/vite/dist/node/index.js';

const {chromium,webkit}=await import(process.env.TUFTE_PLAYWRIGHT_MODULE||'playwright');
const pkg=process.env.AI_PACKAGE_DIR;
const server=await createServer({
 root:'examples/editor',logLevel:'error',
 server:{host:'127.0.0.1',port:0,...(pkg?{fs:{allow:[resolve('.'),resolve(pkg)]}}:{})},
 ...(pkg?{resolve:{alias:{
  '@lexical-tufte/editor-react/ai.css':resolve(pkg,'ai.css'),
  '@lexical-tufte/editor-react/ai':resolve(pkg,'ai.js')
 },dedupe:['react','react-dom']}}:{})
});
const original='회의에서 결정된 사항에 대한 확인을 부탁드립니다.';
const proposed='회의에서 정한 내용을 확인해 주세요.';
try{
 await server.listen();
 const url=server.resolvedUrls.local[0]+'ai.html';
 for(const [engine,width] of [[chromium,1280],[webkit,375]]){
  const phone=width===375;
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({viewport:{width,height:812},isMobile:phone,hasTouch:phone});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(4500);
   const byName=name=>page.getByRole('button',{name,exact:true});
   const click=name=>phone?byName(name).tap():byName(name).click();
   const editor=page.locator('.tufte-ai-body');
   const saved=page.getByTestId('saved');
   async function capture(stage){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.AI_CAPTURE_DIR)await page.screenshot({path:join(process.env.AI_CAPTURE_DIR,'ai-'+width+'-'+stage+'.png'),fullPage:true});
   }
   await page.goto(url);
   await editor.getByText(original).waitFor();
   assert.equal(await page.locator('[data-lexical-editor]').count(),1);
   if(phone)await click('+ 메모');
   else{
    await editor.click();
    await editor.dispatchEvent('keydown',{key:'Enter',ctrlKey:true,isComposing:true});
    assert.equal(await editor.locator('p').count(),1);
    await page.keyboard.press('Control+Shift+Enter');
   }
   await editor.getByText('@메모').waitFor();
   await page.keyboard.insertText('나만 보는 메모');
   await click('메모 저장');
   await page.getByRole('listitem').waitFor();
   assert.equal(await editor.innerText(),original);
   if(phone)await click('+ AI 요청');
   else{
    await editor.click();
    await page.keyboard.press('Meta+Enter');
   }
   await editor.getByText('@AI').waitFor();
   await page.keyboard.insertText('짧게');
   await capture('instruction');
   await click('AI에게 보내기');
   await click('요청 취소');
   await page.waitForTimeout(520);
   assert.equal(await page.locator('.tufte-ai-review').count(),0);
   await click('AI에게 보내기');
   await byName('승인').waitFor();
   assert.equal(await saved.innerText(),original);
   assert.equal(await page.locator('.tufte-ai-review:focus').count(),1);
   await capture('review');
   await click('반려');
   await page.waitForFunction(()=>document.activeElement?.classList.contains('tufte-ai-body'));
   assert.equal(await saved.innerText(),original);
   await click('+ AI 요청');
   await page.keyboard.insertText('짧게');
   await click('AI에게 보내기');
   await click('승인');
   await saved.filter({hasText:proposed}).waitFor();
   assert.equal(await saved.innerText(),proposed);
   await editor.getByText(proposed).waitFor();
   await editor.click();
   await page.keyboard.insertText('직접');
   await click('수정안 비교');
   await click('수정안 편집');
   await editor.getByText(/직접/).waitFor();
   await click('수정안 비교');
   await click('승인');
   await page.getByText('저장된 본문 · 버전 3').waitFor();
   assert.match(await saved.innerText(),/직접/);

   // Exercise the HTTP adapter, with no remote model or write access.
   const sent=[];
   await page.route('**/ai.html',async route=>{
    const r=await route.fetch();
    await route.fulfill({response:r,body:(await r.text()).replace('</head>','<meta name="ai-edit-endpoint" content="/revise"></head>')});
   });
   await page.route('**/revise',async route=>{
    sent.push(route.request().postDataJSON());
    if(sent.length===1)return route.fulfill({status:503});
    if(sent.length===2)return route.fulfill({json:{text:'two\nparagraphs',reason:'bad'}});
    await new Promise(r=>setTimeout(r,500));
    await route.fulfill({json:{text:'이전 초안',reason:'old reply'}});
   });
   await page.reload();
   await editor.getByText(original).waitFor();
   await click('+ 메모');
   await page.keyboard.insertText('secret');
   await click('메모 저장');
   await click('+ AI 요청');
   await page.keyboard.insertText('줄이기');
   assert.equal(sent.length,0);
   for(let i=0;i<2;i++){
    await click('AI에게 보내기');
    await page.getByRole('alert').waitFor();
    assert.match(await editor.innerText(),/줄이기/);
    assert.equal(sent.length,i+1);
   }
   assert.deepEqual(sent[0],{documentId:'sample',paragraphId:'opening',revision:'1',draft:original,instruction:'줄이기'});
   await capture('error');
   await click('AI에게 보내기');
   await editor.locator('p').first().click();
   await page.keyboard.insertText('새 글');
   await page.getByText(/새 문장으로 다시 요청/).waitFor();
   assert.match(await editor.innerText(),/새 글/);
   assert.equal(await saved.innerText(),original);
   assert.equal(await page.locator('.tufte-ai-review').count(),0);
   assert.deepEqual(errors,[]);
   console.log(engine.name(),width,'AI editing checks passed');
  }finally{await browser.close();}
 }
}finally{await server.close();}
