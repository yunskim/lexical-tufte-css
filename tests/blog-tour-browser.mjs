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
    await p.locator('.blog-nav .editor-brand img').evaluate(img=>img.decode());
    const preview=async selector=>{
      const url=await p.locator(selector).evaluate(async img=>{await img.decode();return img.currentSrc});
      assert.equal(url.endsWith('-dark.png'),width===390);
      return url;
    };
    await preview('figure.edit img');
    await p.locator('#edit').focus();
    await p.keyboard.press('ArrowRight');
    await p.locator('figure.read img').waitFor();
    await preview('figure.read img');
    await p.locator('label[for=edit]').click();
    await p.locator('figure.edit img').waitFor();
    await p.locator('a[href="#assets"]').first().click();
    for(const img of await p.locator('#assets img').all()){
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(el=>el.decode());
    }
    assert.equal(await preview('.library img'),await p.locator('.library a').evaluate(a=>a.href));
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
    const demo=p.locator('.link-demo');
    const control=demo.getByRole('button');
    const picker=demo.getByRole('combobox');
    const options=demo.getByRole('option');
    if(width===390)await p.emulateMedia({reducedMotion:'reduce'});
    await p.locator('#links').evaluate(el=>el.scrollIntoView());
    if(width===390){
      await demo.getByText('Play demo').waitFor();
      await control.tap();
    }
    await demo.locator('[aria-selected=true] small',{hasText:'Page'}).waitFor();
    if(width<500)await control.tap();
    else {
      await control.focus();
      await p.keyboard.press('Space');
    }
    await demo.getByText('Resume demo').waitFor();
    await fits();
    await control.click();
    await demo.locator('[aria-selected=true] small',{hasText:'Asset'}).waitFor();
    await fits();
    await demo.getByText('Replay demo').waitFor();
    const result=demo.getByRole('link');
    const verify=async kind=>{
      const chart=demo.locator('figure');
      if(kind==='Figure'){
        await chart.locator('img').evaluate(img=>img.decode());
        assert.ok(await chart.isVisible());
        assert.equal(await chart.locator('figcaption').innerText(),'Five mornings of rain');
        assert.equal(await result.count(),0);
        await fits();
        return;
      }
      assert.ok(await chart.isHidden());
      assert.equal(await result.count(),1);
      const response=await p.request.get(await result.evaluate(el=>el.href));
      assert.ok(response.ok(),response.url());
      assert.ok(response.headers()['content-type'].includes(kind==='Asset'?'image/png':'text/html'));
    };
    await verify('Figure');
    await control.focus();
    await p.keyboard.press('Enter');
    await demo.getByText('Pause demo').waitFor();
    await picker.focus();
    await p.keyboard.press('Enter');
    await options.nth(1).waitFor();
    await p.keyboard.press('ArrowDown');
    assert.equal(await options.nth(1).getAttribute('aria-selected'),'true');
    await p.keyboard.press('Tab');
    await verify('Figure');
    await picker.click();
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowUp');
    await p.keyboard.press('Enter');
    await verify('Page');
    await picker.click();
    if(width<500)await options.nth(1).tap();
    else await options.nth(1).click();
    await verify('Figure');
    await picker.click();
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Shift+Enter');
    await verify('Asset');
    await picker.click();
    await p.keyboard.press('Escape');
    assert.equal(await result.count(),2);
    assert.ok(await picker.evaluate(el=>el===document.activeElement));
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
