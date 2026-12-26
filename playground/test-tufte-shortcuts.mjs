import assert from 'node:assert/strict';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser=await launchPlaygroundBrowser();
try{
 for(const [platform,key,aria,redo,redoAria] of [
  ['MacIntel','Meta','Meta','Meta+Shift+z','Meta+Shift+Z'],
  ['Win32','Control','Control','Control+y','Control+Y Control+Shift+Z'],
  ['Linux x86_64','Control','Control','Control+Shift+z','Control+Y Control+Shift+Z'],
 ]){
  const page=await browser.newPage();
  try{
   page.setDefaultTimeout(6500);
   await page.addInitScript(value=>Object.defineProperty(navigator,'platform',{get:()=>value}),platform);
   await page.goto(process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5173/');
   const body=page.locator('.editor [contenteditable=true]').first();
   const paragraph=body.locator(':scope > section p').first();
   await paragraph.click();
   const before=await body.innerHTML();
   const original=await paragraph.innerHTML();
   for(const [character,modifiers] of [
    ['1',{metaKey:true,altKey:true}],['1',{ctrlKey:true,altKey:true}],
    ['9',{metaKey:true,shiftKey:true}],['9',{ctrlKey:true,shiftKey:true}],
    ['c',{metaKey:true,altKey:true}],['c',{ctrlKey:true,altKey:true}],
    ['c',{metaKey:true,shiftKey:true}],['c',{ctrlKey:true,shiftKey:true}],
   ]){
    const handled=await paragraph.evaluate((node,{character,modifiers})=>{
     const event=new KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:character,...modifiers});
     node.dispatchEvent(event);
     return event.defaultPrevented;
    },{character,modifiers});
    assert.equal(handled,false,`${platform}: ${character} should stay available to the browser or OS`);
    assert.equal(await body.innerHTML(),before);
   }

   const toolbar=page.getByRole('toolbar',{name:'Editor toolbar'});
   for(const group of ['Document Elements','Formatting & Layout','Editing']){
    const control=toolbar.getByRole('button',{name:group,exact:true});
    assert.equal(await control.locator('svg[aria-hidden=true]').count(),1,group+' menu icon');
   }
   await toolbar.getByRole('button',{name:'Formatting & Layout',exact:true}).click();
   const textStyle=page.getByRole('group',{name:'Text Style',exact:true});
   for(const [label,letter] of [['Bold','B'],['Italic','I'],['Underline','U']]){
    const action=textStyle.getByRole('button',{name:label,exact:true});
    assert.equal(await action.getAttribute('aria-keyshortcuts'),aria+'+'+letter);
    assert.equal(await action.locator('svg[aria-hidden=true]').count(),1);
    const keyLabel=(platform==='MacIntel'?'⌘':'Ctrl+')+letter;
    assert.equal(await action.getAttribute('title'),label+' ('+keyLabel+')');
    const badge=action.locator('kbd[aria-hidden=true]');
    await badge.waitFor();
    assert.equal(await badge.textContent(),keyLabel);
   }
   const strike = textStyle.getByRole('button',{name:'Strikethrough',exact:true});
   assert.equal(await strike.getAttribute('aria-keyshortcuts'),aria+'+Shift+X');
   await page.keyboard.press('Escape');
   await paragraph.click();
   await paragraph.evaluate(node=>{
    const text=node.querySelector('[data-lexical-text]').firstChild;
    getSelection().setBaseAndExtent(text,0,text,5);
   });
   const selectionSettled=()=>page.evaluate(()=>
    new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))),
   );
   await selectionSettled();
   assert.equal(await page.evaluate(()=>getSelection().toString().length),5,platform+' native selection');
   await page.keyboard.press(key+'+b');
   await paragraph.locator('strong').first().waitFor();
   await toolbar.getByRole('button',{name:'Editing',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'Undo',exact:true}).getAttribute('aria-keyshortcuts'),aria+'+Z');
   await page.keyboard.press('Escape');
   await paragraph.click();
   await page.keyboard.press(key+'+z');
   assert.equal(await paragraph.innerHTML(),original);
   await toolbar.getByRole('button',{name:'Editing',exact:true}).click();
   const redoAction=page.getByRole('button',{name:'Redo',exact:true});
   assert.equal(await redoAction.getAttribute('aria-keyshortcuts'),redoAria);
   const redoBadge=redoAction.locator('kbd');
   assert.equal(await redoBadge.textContent(),platform==='MacIntel'?'⌘⇧Z':'Ctrl+Y / Ctrl+Shift+Z');
   const rowBounds=await redoAction.boundingBox();
   const badgeBounds=await redoBadge.boundingBox();
   assert.ok(badgeBounds.x+badgeBounds.width<=rowBounds.x+rowBounds.width,'Redo keys fit within the menu item');
   await page.keyboard.press('Escape');
   await paragraph.click();
   await page.keyboard.press(redo);
   await paragraph.locator('strong').first().waitFor();
   await paragraph.evaluate(node=>{
    const text=node.querySelector('[data-lexical-text]').firstChild;
    getSelection().setBaseAndExtent(text,0,text,text.length);
   });
   await selectionSettled();
   const handledDuringComposition=await paragraph.evaluate((node,apple)=>{
    const event=new KeyboardEvent('keydown',{bubbles:true,cancelable:true,
     key:'X',shiftKey:true,isComposing:true,metaKey:apple,ctrlKey:!apple,
    });
    node.dispatchEvent(event);
    return event.defaultPrevented;
   },platform==='MacIntel');
   assert.equal(handledDuringComposition,false);
   await page.keyboard.press(key+'+Shift+x');
   await paragraph.locator("[class*='textStrikethrough'], [class*='textUnderlineStrikethrough'], s").first().waitFor();
   if(platform==='MacIntel'){
    await page.setViewportSize({width:375,height:820});
    await toolbar.getByRole('button',{name:'Formatting & Layout',exact:true}).click();
    const mobileBold=textStyle.getByRole('button',{name:'Bold',exact:true});
    await mobileBold.waitFor();
    const bounds=await mobileBold.boundingBox();
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=375,'formatting item stays inside mobile viewport');
    assert.equal(await mobileBold.getAttribute('aria-keyshortcuts'),'Meta+B');
    const badge=await mobileBold.locator('kbd').boundingBox();
    assert.ok(badge.x+badge.width<=bounds.x+bounds.width,'shortcut stays inside the mobile menu item');
    await page.keyboard.press('Escape');
   }
  }catch(error){
   throw new Error(platform+' shortcut verification failed',{cause:error});
  }finally{await page.close();}
 }
 console.log('P3.1.a macOS/Windows/Linux platform mappings: accessible hints, real formatting/undo/redo, no upstream unsupported shortcut dispatch PASS.');
}finally{await browser.close();}
