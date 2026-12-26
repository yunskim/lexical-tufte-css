import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const directory=await mkdtemp(join(tmpdir(),'tufte-json-import-'));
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
 async function upload(path,expected){
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),actions.getByRole('button',{name:'Open JSON',exact:true}).click()]);
  await picker.setFiles(path);
  try{await status.getByText(expected,{exact:typeof expected==='string'}).waitFor();}
  catch(error){throw Error('Expected '+expected+', received '+await status.textContent(),{cause:error});}
 }
 async function fixture(name,contents){
  const path=join(directory,name+'.json');
  const original=JSON.stringify(contents,null,2)+'\n';
  await writeFile(path,original,'utf8');
  return {path,original};
 }
 async function action(name){
  await page.getByRole('button',{name:'More',exact:true}).click();
  await page.locator('.tufte-menu-group').getByRole('button',{name,exact:true}).click();
 }

 const original=JSON.parse(await download('Save JSON'));
 const candidate={...original,id:'stored-v2',title:'Stored version two',
  schemaVersion:2,editorFormat:{engine:'lexical',formatVersion:1}};
 const input=await fixture('stored-v2',candidate);
 await upload(input.path,'JSON document opened.');
 assert.deepEqual(JSON.parse(await download('Save JSON')),candidate);
 const published=await download('Export HTML');
 assert.match(published,/id="stored-v2-article"/);
 assert.match(published,/Stored version two/);
 assert.doesNotMatch(published,/editorFormat/);

 await editor.locator('h1').first().click();
 await page.keyboard.press('End');
 await page.keyboard.insertText(' edited');
 const edited=JSON.parse(await download('Save JSON'));
 assert.equal(edited.title,'Stored version two edited');
 assert.deepEqual(edited.editorFormat,candidate.editorFormat);
 const previousDOM=await editor.innerHTML();
 for(const [name,bad,code,path] of [
  ['future-schema',{...candidate,schemaVersion:3},'UNSUPPORTED_DOCUMENT_VERSION','schemaVersion'],
  ['future-format',{...candidate,editorFormat:{...candidate.editorFormat,formatVersion:2}},'UNSUPPORTED_EDITOR_FORMAT','editorFormat'],
  ['future-node',{...candidate,lexicalState:{root:{...candidate.lexicalState.root,version:2}}},'UNSUPPORTED_NODE_VERSION','lexicalState.root.version'],
 ]){
  const failed=await fixture(name,bad);
  await upload(failed.path,new RegExp(code+'.*'+path.replaceAll('.','\\.')));
  assert.equal(await editor.innerHTML(),previousDOM);
  assert.equal(await readFile(failed.path,'utf8'),failed.original);
 }
 assert.deepEqual(JSON.parse(await download('Save JSON')),edited);
 await action('Undo');
 assert.deepEqual(JSON.parse(await download('Save JSON')),candidate);
 await action('Redo');
 assert.deepEqual(JSON.parse(await download('Save JSON')),edited);
 await page.reload();
 await upload(input.path,'JSON document opened.');
 assert.equal(await download('Export HTML'),published);
 assert.equal(await readFile(input.path,'utf8'),input.original);

 // Reopen a retained legacy source and verify both historical note kinds migrate.
 const legacy=structuredClone(original);
 const notes=[];
 function historical(node){
  if(node.type==='tufte-sidenote'||node.type==='tufte-marginnote'){
   node.kind=node.type.slice('tufte-'.length);
   notes.push(node.kind);
   node.type='tufte-note';
  }
  for(const child of node.children??[])historical(child);
 }
 historical(legacy.lexicalState.root);
 assert.deepEqual(new Set(notes),new Set(['sidenote','marginnote']));
 const old=await fixture('legacy-source',legacy);
 await upload(old.path,'JSON document opened.');
 assert.deepEqual(JSON.parse(await download('Save JSON')),original);
 assert.equal(await readFile(old.path,'utf8'),old.original);
 await actions.getByRole('button',{name:'Preview Articles',exact:true}).click();
 const preview=page.getByRole('dialog');
 await preview.getByLabel('Additional JSON articles').setInputFiles(input.path);
 await preview.frameLocator('iframe').getByRole('heading',{name:'Stored version two',exact:true}).waitFor();
 console.log('P2.5.a JSON migration: v1 legacy notes, v2 open/save/preview, three version rejections, history and source recovery PASS.');
}finally{
 await browser?.close();
 await rm(directory,{recursive:true,force:true});
}
