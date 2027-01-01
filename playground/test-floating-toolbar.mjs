import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser=await launchPlaygroundBrowser();
try{
 for(const width of [1440,375]){
  const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true});
  try{
   page.setDefaultTimeout(6500);
   await page.route(/^https?:\/\/(player\.vimeo\.com|www\.youtube-nocookie\.com)\//,route=>route.fulfill({body:''}));
   await page.goto(process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5173/');
   const editor=page.locator('.editor [contenteditable=true]').first();
   const paragraph=editor.locator(':scope > section > p').first();
   const toolbar=page.getByRole('toolbar',{name:'Floating text format toolbar',exact:true});
   const fileActions=page.locator('.tufte-playground-actions');
   const note=editor.locator('[data-kind="sidenote"]');
   const marginNote=editor.locator('[data-kind="marginnote"]');
   async function select(target,start,end,backward=false){
    await target.scrollIntoViewIfNeeded();
    await editor.focus();
    await target.evaluate((node,{start,end,backward})=>{
     const text=document.createTreeWalker(node,NodeFilter.SHOW_TEXT).nextNode();
     if(!text||text.length<end)throw Error('Missing test text');
     const selection=getSelection();
     selection.setBaseAndExtent(text,backward?end:start,text,backward?start:end);
    },{start,end,backward});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   }
   async function download(name){
    const [file]=await Promise.all([page.waitForEvent('download'),fileActions.getByRole('button',{name,exact:true}).click()]);
    return readFile(await file.path(),'utf8');
   }
   await select(paragraph,5,6);
   await toolbar.waitFor({state:'hidden'});
   const lead = editor.locator(':scope > section > p').nth(2);
   await select(lead,0,9);
   await toolbar.waitFor();
   for(const name of ['Bold','Italic','Link','Inline Code','Superscript','Sidenote','Margin Note']){
    const button=toolbar.getByRole('button',{name,exact:true});
    assert.equal(await button.locator('svg[aria-hidden=true]').count(),1,name);
   }
   for(const name of ['Sans Serif','New Thought','Old-style Numerals','Danger']){
    assert.equal(await toolbar.getByRole('button',{name,exact:true}).innerText(),name);
   }
   const bounds=await toolbar.boundingBox();
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width,JSON.stringify(bounds));
   await toolbar.getByRole('button',{name:'New Thought',exact:true}).click();
   await lead.locator('.newthought').first().waitFor();
   const before=await lead.textContent();
   await select(lead.locator('.newthought').first(),1,5,true);
   const danger=toolbar.getByRole('button',{name:'Danger',exact:true});
   await danger.click();
   assert.equal(await lead.locator('.danger').first().textContent(),before.slice(1,5));
   await toolbar.locator('button[aria-pressed=true]').filter({hasText:'Danger'}).click();
   assert.equal(await lead.locator('.danger').count(),0);
   assert.equal(await lead.textContent(),before);
   assert.equal(await lead.locator('.newthought').first().textContent(),before.slice(0,1));

   await select(paragraph,0,4);
   await toolbar.waitFor();
   await page.keyboard.press('Alt+Shift+f');
   await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Bold');
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Italic');
   await page.keyboard.press('ArrowLeft');
   await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Bold');
   await page.keyboard.press('Enter');
   await paragraph.locator('strong').first().waitFor();
   await page.keyboard.press('Escape');
   await toolbar.waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.activeElement?.matches('.editor [contenteditable=true]'));

   const original=await paragraph.textContent();
   const sidenotes=await note.count(),marginnoteCount=await marginNote.count();
   await select(paragraph,1,3,true);
   await toolbar.getByRole('button',{name:'Sidenote',exact:true}).click();
   assert.equal(await note.count(),sidenotes+1);
   const appended=paragraph.locator('[data-kind="sidenote"]').first();
   await appended.waitFor();
   assert.equal(await appended.evaluate(node=>node.previousSibling.textContent),original.slice(0,3));
   async function history(action){
    await page.getByRole('toolbar',{name:'Editor toolbar',exact:true})
     .getByRole('button',{name:'More',exact:true}).click();
    await page.locator('.tufte-menu-group').getByRole('button',{name:action,exact:true}).click();
   }
   await history('Undo');
   assert.equal(await note.count(),sidenotes);
   assert.equal(await paragraph.textContent(),original);
   await history('Redo');
   assert.equal(await note.count(),sidenotes+1);
   await select(appended,0,2);
   await toolbar.waitFor({state:'hidden'});

   const nextParagraph=editor.locator(':scope > section > p').nth(1);
   await select(nextParagraph,0,5);
   await toolbar.getByRole('button',{name:'Margin Note',exact:true}).click();
   assert.equal(await marginNote.count(),marginnoteCount+1);

   const linkParagraph=editor.locator(':scope > section > p').nth(2);
   await select(linkParagraph.locator('[data-lexical-text=true]').filter({hasText: /.{10}/}).first(),0,5);
   await toolbar.getByRole('button',{name:'Link',exact:true}).click();
   const linkInput=page.locator('.link-editor .link-input');
   await linkInput.waitFor();
   await toolbar.waitFor({state:'hidden'});
   await linkInput.fill('https://example.com/tufte');
   await linkInput.press('Enter');
   await linkParagraph.locator('a[href="https://example.com/tufte"]').waitFor();

   const linked=linkParagraph.locator('a[href="https://example.com/tufte"]').first();
   await select(linked,0,3);
   await toolbar.waitFor();
   assert.equal(await toolbar.getByRole('button',{name:'Link',exact:true}).count(),0);
   assert.equal(await page.locator('.link-editor .link-view').isVisible(),false);
   await toolbar.getByRole('button',{name:'Edit Link',exact:true}).click();
   await linkInput.waitFor();
   assert.equal(await linkInput.inputValue(),'https://example.com/tufte');
   await linkInput.press('Escape');
   await select(linked,0,3);
   await toolbar.getByRole('button',{name:'Sans Serif',exact:true}).click();
   await linked.locator('.sans').waitFor();
   assert.equal(await linked.locator('a').count(),0);
   await select(linked,1,1);
   await page.locator('.link-editor .link-view').waitFor();

   const code=editor.locator('[data-tufte-editor-code], pre').first();
   await select(code,0,3);
   await toolbar.waitFor({state:'hidden'});

   const title=editor.locator(':scope > h1');
   await select(title,0,5);
   await toolbar.getByRole('button',{name:'Inline Code',exact:true}).waitFor();
   assert.equal(await toolbar.getByRole('button',{name:'Sidenote',exact:true}).count(),0);
   assert.equal(await toolbar.getByRole('button',{name:'Bold',exact:true}).count(),0);
   await toolbar.getByRole('button',{name:'Inline Code',exact:true}).click();
   const saved=await download('Save JSON');
   assert.deepEqual(JSON.parse(saved).titleCode,[{start:0,end:5}]);
   const html=await download('Export HTML');
   assert.match(html,/<h1[^>]*><code>Tufte<\/code>/);
   assert.match(html,/class="newthought"/);
   assert.match(html,/href="https:\/\/example.com\/tufte"/);
   const [file]=await Promise.all([page.waitForEvent('filechooser'),fileActions.getByRole('button',{name:'Open JSON',exact:true}).click()]);
   await file.setFiles({name:'floating.json',mimeType:'application/json',buffer:Buffer.from(saved)});
   await fileActions.getByText('JSON document opened.',{exact:true}).waitFor();
   assert.equal(await download('Export HTML'),html);

   await select(nextParagraph,0,3);
   await toolbar.waitFor();
   await nextParagraph.dispatchEvent('compositionstart',{data:''});
   await toolbar.waitFor({state:'hidden'});
   await nextParagraph.dispatchEvent('compositionend',{data:''});
   await select(nextParagraph,0,0);
   await toolbar.waitFor({state:'hidden'});
  }catch(error){throw Error('Floating toolbar failed at '+width+'px',{cause:error});}
  finally{await page.close();}
 }
 console.log('P3.1.b floating toolbar: 1440/375px, formatting, keyboard focus, two non-destructive note insertions, composition/title guards, JSON/HTML round trip PASS');
}finally{await browser.close();}
