import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.TUFTE_PLAYWRIGHT_MODULE??'playwright');
const root=process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5329/lexical-tufte-css/';
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const browser=await engine.launch(engine===webkit?{}:{executablePath:process.env.CHROMIUM_PATH});
try {
  for(const width of [320,390,1280]){
    const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<500,colorScheme:width===390?'dark':'light'});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    const fits=async()=>{
      await p.evaluate(()=>document.fonts.ready);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
    };
    await p.goto(root);
    const tour=p.locator('.editor-brand a',{hasText:'Blog tour'});
    await tour.waitFor();
    await fits();
    await tour.click();
    await p.waitForURL('**/tour/');
    await fits();
    await p.locator('#edit').focus();
    await p.keyboard.press('ArrowRight');
    await p.locator('figure.read img').waitFor();
    await p.locator('figure.read img').evaluate(img=>img.decode());
    await p.locator('label[for=edit]').click();
    await p.locator('figure.edit img').waitFor();
    await p.locator('a[href="#assets"]').first().click();
    for(const img of await p.locator('#assets img').all()){
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(el=>el.decode());
    }
    if(width<500){
      const toggle=p.locator('label[for=source]');
      await toggle.tap();
      await p.locator('.marginnote').waitFor();
      await fits();
      await toggle.tap();
      await p.locator('.marginnote').waitFor({state:'hidden'});
    }else{
      await p.locator('.marginnote').waitFor();
    }
    await p.locator('a[href="#install"]').click();
    await fits();
    await p.evaluate(()=>document.documentElement.style.fontSize='200%');
    await fits();
    await p.locator('.blog-nav a[href="sample/"]').click();
    await p.locator('.blog-posts').waitFor();
    assert.equal(await p.locator('.blog-posts li').count(),3);
    await p.getByText('How one page leads to another',{exact:true}).click();
    await p.locator('article a[href$="/posts/figures/"]').first().click();
    await p.locator('figure img').evaluate(img=>img.decode());
    await p.getByText('Linked from',{exact:true}).waitFor();
    await p.locator('.blog-nav a',{hasText:'Blog tour'}).click();
    await p.locator('#assets').waitFor();
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'PASS');
    await p.close();
  }
}finally{await browser.close()}
