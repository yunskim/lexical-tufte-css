import assert from 'node:assert/strict';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser=await launchPlaygroundBrowser();
try{
 for(const width of [1440,375]){
  const page=await browser.newPage({viewport:{width,height:900}});
  try{
   page.setDefaultTimeout(7000);
   await page.goto(process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5173/');
   const editor=page.locator('.editor [contenteditable=true]').first();
   const paragraph=editor.locator(':scope > section > p').first();
   const search=page.getByPlaceholder('Filter document elements…');
   const moveCaret=async()=>{
    await paragraph.scrollIntoViewIfNeeded();
    await paragraph.click();
    await paragraph.evaluate(node=>{
     const leaf=document.createTreeWalker(node,NodeFilter.SHOW_TEXT).nextNode();
     getSelection().setBaseAndExtent(leaf,0,leaf,0);
    });
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   };
   async function open(){
    await moveCaret();
    await page.keyboard.press('/');
    await search.waitFor();
   }
   async function placeIn(target) {
    await target.click();
    await target.evaluate(node => {
     const leaf = document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode();
     getSelection().setBaseAndExtent(leaf, 0, leaf, 0);
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
   }
   await moveCaret();
   assert.equal(await editor.evaluate(node => node.dispatchEvent(new KeyboardEvent('keydown', {
    key: '/', bubbles: true, cancelable: true, isComposing: true,
   }))), true);
   for (const protectedTarget of [
    editor.locator('.tufte-note-content [data-lexical-text]').first(),
    editor.locator('pre [data-lexical-text]').first(),
   ]) {
    await placeIn(protectedTarget);
    assert.equal(await editor.evaluate(node => node.dispatchEvent(new KeyboardEvent('keydown', {
      key: '/', bubbles: true, cancelable: true,
    }))), true);
    assert.equal(await search.count(), 0);
   }
   const original=await paragraph.textContent();
   await open();
   await search.press('Escape');
   assert.equal(await paragraph.textContent(),'/'+original);
   await moveCaret();
   await page.keyboard.press('Delete');
   assert.equal(await paragraph.textContent(),original);
   await open();
   await search.fill('Figure');
   await search.press('Enter');
   const dialog=page.getByRole('dialog',{name:'Insert Figure'});
   await dialog.waitFor();
   await page.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
   assert.equal(await paragraph.textContent(),'/'+original);
   await moveCaret();
   await page.keyboard.press('Delete');
   await open();
   await search.fill('Definition List');
   await search.press('Enter');
   await paragraph.locator('xpath=following-sibling::*[1][self::dl]').waitFor();
   assert.equal(await paragraph.textContent(),original);
  }finally{await page.close();}
 }
 console.log('P3.1.g.2 Slash search, cancelled picker/dialog and committed trigger handling at both widths PASS.');
}finally{await browser.close();}
