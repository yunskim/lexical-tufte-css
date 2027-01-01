import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.TUFTE_PLAYWRIGHT_MODULE??'playwright');
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const browser=await engine.launch(engine===webkit?{}:{executablePath:process.env.CHROMIUM_PATH});
try{
 for(const width of [375,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<500});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('ERR'))console.log(m.text().slice(0,160))});
  await p.goto(process.env.APP_URL??'http://localhost:5341/');
  const frame=p.frameLocator('iframe');
  const body=frame.locator('.tufte-document section p').first();
  await frame.getByText('Test article',{exact:true}).first().waitFor();
  if(process.env.EVIDENCE)await p.screenshot({path:process.env.EVIDENCE+'/app'+width+'.png'});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await body.evaluate(el=>el.ownerDocument.fonts.ready.then(()=>true));
  if(width<500)await body.tap();else await body.click();
  await frame.locator('[contenteditable=true]:focus').waitFor();
  await p.keyboard.type('Hello world');
  await p.waitForFunction(()=>localStorage.doc?.includes('Hello world'));
  await p.reload();
  await frame.getByText('Hello world',{exact:true}).waitFor();
  await p.evaluate(()=>window.lock(true));
  await frame.locator('[contenteditable=false].ContentEditable__root').waitFor();
  await p.evaluate(()=>window.lock(false));
  await body.click();await p.keyboard.press('End');await p.keyboard.type(' [[task:test task');
  await frame.getByText('Test task',{exact:true}).waitFor();
  await p.keyboard.press('Tab');
  await frame.locator('section a[href="/tasks/1"]').waitFor();
  await p.evaluate(()=>window.setDoc({...JSON.parse(localStorage.doc),lexicalState:null}));
  await p.getByRole('alert').waitFor();
  await p.evaluate(()=>window.setDoc(JSON.parse(localStorage.doc)));
  await p.getByRole('alert').waitFor({state:'hidden'});
  await p.evaluate(()=>window.handle.insertAsset(
    {id:'demo',src:'/tufte-editor/lexical-tufte-css.svg',mimeType:'image/svg+xml'},'Example image',
    {credit:{author:'Editor',title:'Icon',source:'https://commons.wikimedia.org/?curid=1',
      license:'MIT',licenseUrl:'https://opensource.org/license/mit'}}));
  await frame.getByText('Example image',{exact:true}).waitFor();
  assert.equal(await frame.locator('figcaption').evaluate(el=>
    Math.round(el.getBoundingClientRect().left-el.closest('figure').querySelector('img').getBoundingClientRect().left)),0);
  const note=frame.locator('figure .tufte-note-content');
  await note.waitFor();
  assert.equal(await note.locator('a').count(),2);
  if(width>760){
    const photo=await frame.locator('figure img').first().boundingBox();
    assert.ok((await note.boundingBox()).x>=photo.x+photo.width);
  }
  if(process.env.EVIDENCE)await p.screenshot({path:process.env.EVIDENCE+'/credit'+width+'.png'});
  await p.reload();
  await note.waitFor();
  assert.equal(await note.locator('a').count(),2);
  assert.deepEqual(errors.filter(s=>s!=='ResizeObserver loop completed with undelivered notifications.'),[]);
  console.log(engine.name(),width,'PASS');
  await p.close();
 }
}finally{await browser.close()}
