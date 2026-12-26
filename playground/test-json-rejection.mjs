import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const directory=await mkdtemp(join(tmpdir(),'tufte-json-rejected-'));
let browser;
try{
 browser=await launchPlaygroundBrowser();
 const page=await browser.newPage({acceptDownloads:true});
 page.setDefaultTimeout(8000);
 await page.route(/^https?:\/\/(player\.vimeo\.com|www\.youtube-nocookie\.com)\//,route=>route.fulfill({body:''}));
 await page.goto(process.env.TUFTE_PLAYGROUND_URL??'http://127.0.0.1:5173/');
 const actions=page.locator('.tufte-playground-actions');
 const status=actions.getByRole('status');
 const editor=page.locator('.editor [contenteditable=true]').first();
 async function download(label){
  const [file]=await Promise.all([
   page.waitForEvent('download').catch(async()=>{throw Error(label+': '+await status.textContent());}),
   actions.getByRole('button',{name:label,exact:true}).click(),
  ]);
  return readFile(await file.path(),'utf8');
 }
 async function choose(){
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),actions.getByRole('button',{name:'Open JSON',exact:true}).click()]);
  return picker;
 }
 async function expectStatus(message){
  try{await status.getByText(message,{exact:typeof message==='string'}).waitFor();}
  catch(error){throw Error('Expected '+message+', received '+await status.textContent(),{cause:error});}
 }
 async function editCommand(name){
  await page.getByRole('button',{name:'More',exact:true}).click();
  await page.locator('.tufte-menu-group').getByRole('button',{name,exact:true}).click();
 }
 const initial=await download('Save JSON');
 await editor.locator('h1').first().click();
 await page.keyboard.press('End');
 await page.keyboard.insertText(' rejection history');
 const current=await download('Save JSON');
 const publication=await download('Export HTML');
 const before=await editor.innerHTML();
 const parsed=JSON.parse(current);
 const withTitle=title=>JSON.stringify({...parsed,title});
 const files=[
  ['partial',Buffer.from(current.slice(0,-17)),/INVALID_JSON/],
  ['bad-encoding',Buffer.from(withTitle('Original marker')),/INVALID_JSON.*UTF-8/],
  ['too-many-characters',Buffer.from(current.padEnd(5_000_001)),/INVALID_JSON.*allowed size/],
  ['too-many-bytes',Buffer.alloc(15_000_004,0x20),/INVALID_JSON.*allowed size/],
  ['unknown',Buffer.from(JSON.stringify({...parsed,unknownField:1})),/UNKNOWN_FIELD.*unknownField/],
 ];
 files[1][1][files[1][1].indexOf('Original marker')]=0xff;
 for(const [label,bytes,expected] of files){
  const path=join(directory,label+'.json');
  await writeFile(path,bytes);
  await (await choose()).setFiles(path);
  await expectStatus(expected);
  assert.equal(await editor.innerHTML(),before,label);
  assert.deepEqual(await readFile(path),bytes,label);
 }

 // Hold the first read inside the browser while a second chooser is cancelled.
 await page.evaluate(()=>{
  for(const method of ['text','arrayBuffer']){
   const original=File.prototype[method];
   File.prototype[method]=async function(){
    if(this.name!=='delayed.json')return original.call(this);
    await new Promise(resolve=>{window.releaseJSONRead=resolve;});
    const data=await original.call(this);
    window.finishedJSONRead=true;
    return data;
   };
  }
 });
 await (await choose()).setFiles({name:'delayed.json',mimeType:'application/json',buffer:Buffer.from(withTitle('Stale title'))});
 await page.waitForFunction(()=>typeof window.releaseJSONRead==='function');
 await (await choose()).setFiles([]);
 await page.evaluate(()=>window.releaseJSONRead());
 await page.waitForFunction(()=>window.finishedJSONRead===true);
 // The older async completion must never install its title or reset history.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await editor.innerHTML(),before);
 assert.equal(await download('Save JSON'),current);
 assert.equal(await download('Export HTML'),publication);
 await editCommand('Undo');
 assert.equal(await download('Save JSON'),initial);
 await editCommand('Redo');
 assert.equal(await download('Save JSON'),current);
 await actions.getByRole('button',{name:'Preview Articles',exact:true}).click();
 const preview=page.getByRole('dialog');
 const extra=preview.getByLabel('Additional JSON articles');
 const namedExtra={name:'valid.json',mimeType:'application/json',buffer:Buffer.from(withTitle('Retained preview article'))};
 await extra.setInputFiles(namedExtra);
 const previewFrame=preview.frameLocator('iframe');
 await previewFrame.getByRole('heading',{name:'Retained preview article',exact:true}).waitFor();
 await extra.setInputFiles([
  {name:'replacement.json',mimeType:'application/json',buffer:Buffer.from(withTitle('Replacement preview article'))},
  {name:'broken.json',mimeType:'application/json',buffer:files[1][1]},
 ]);
 await preview.getByRole('alert').getByText(/broken.json.*UTF-8/).waitFor();
 assert.equal(await previewFrame.getByRole('heading',{name:'Replacement preview article',exact:true}).count(),0);
 await previewFrame.getByRole('heading',{name:'Retained preview article',exact:true}).waitFor();
 console.log('P2.5.b JSON rejection: invalid bytes, partial JSON, byte/character limits, cancel/stale read, DOM/HTML/JSON/original file and Undo/Redo PASS.');
}finally{
 await browser?.close();
 await rm(directory,{recursive:true,force:true});
}
