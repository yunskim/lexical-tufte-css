import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const {chromium,webkit}=await import(process.env.TUFTE_PLAYWRIGHT_MODULE??'playwright');
const pkg=resolve(process.argv[2]);
const {initialize}=await import(join(pkg,'examples.mjs'));
const {startBlog}=await import(join(pkg,'server.mjs'));
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const browser=await engine.launch(engine===webkit?{}:{executablePath:process.env.CHROMIUM_PATH});
try{
 for(const width of [1280,375]){
  const home=await mkdtemp(join(tmpdir(),'links-'));
  const adminToken=randomBytes(32).toString('hex');
  await initialize(home);
  const app=await startBlog({dataDirectory:join(home,'blog'),adminToken,locale:'en-US'});
  const page=await browser.newPage({viewport:{width,height:850},hasTouch:width<500});
  page.setDefaultTimeout(7000);
  try{
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const button=name=>page.getByRole('button',{name,exact:true});
   await page.goto(app.origin+'/admin/');
   await page.getByLabel('Admin token').fill(adminToken);
   await button('Sign in').click();
   const library=button('Asset library');
   await library.waitFor();
   assert.equal(await page.locator('.post-navigation').getByRole('button',{name:'Asset library'}).count(),1);
   if(process.env.EVIDENCE)await page.screenshot({path:join(process.env.EVIDENCE,'posts'+width+'.png')});
   await library.click();await page.getByLabel('Search assets').waitFor();
   await page.getByRole('dialog').getByText('Five mornings of rain',{exact:true}).first().waitFor();
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>document.activeElement?.textContent==='Asset library');
   await button('How one page leads to another').click();
   const frame=page.frameLocator('.blog-writer');
   const paragraph=frame.locator('.tufte-document section > p').last();
   await paragraph.waitFor();
   await paragraph.scrollIntoViewIfNeeded();
   await paragraph.evaluate(el=>{
    el.closest('[contenteditable=true]').focus();
    getSelection().collapse(el.lastChild.firstChild,el.lastChild.firstChild.length);
   });
   const type=text=>page.keyboard.insertText(text);
   const menu=frame.getByRole('listbox',{name:'Link suggestions'});
   const choice=menu.getByRole('option').first();
   await type(' See [[page:Five ');
   await choice.waitFor();
   await type('mornings');
   await choice.waitFor();
   if(process.env.EVIDENCE)await page.screenshot({path:join(process.env.EVIDENCE,'completion'+width+'.png')});
   assert.ok((await choice.innerText()).includes('Five mornings of rain'));
   await page.keyboard.press('Tab');
   const link=paragraph.locator('a[href="/posts/figures/"]');
   await link.waitFor();
   assert.equal(await link.innerText(),'Five mornings of rain');
   await type(' and [[asset:five mornings');
   await choice.waitFor();
   if(width<500)await choice.tap();else await page.keyboard.press('Enter');
   await paragraph.locator('a[href^="/assets/"]').waitFor();
   assert.equal(await link.innerText(),'Five mornings of rain');
   await type(' [[five mornings');
   await menu.getByRole('option').nth(1).waitFor();
   await page.keyboard.press('ArrowDown');
   assert.equal(await menu.getByRole('option').nth(1).getAttribute('aria-selected'),'true');
   await page.keyboard.press('Escape');
   await menu.waitFor({state:'hidden'});
   assert.ok((await paragraph.textContent()).endsWith('[[five mornings'));
   await type('noresultszz');
   await frame.getByText(/No matches/).waitFor();
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.deepEqual(errors.filter(s=>!s.startsWith('ResizeObserver loop')),[]);
   console.log(engine.name(),width,'PASS');
  }finally{
   await page.close();await app.close();await rm(home,{recursive:true,force:true});
  }
 }
}finally{await browser.close();}
