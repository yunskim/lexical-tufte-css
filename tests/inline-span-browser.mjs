import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {setTimeout} from 'node:timers/promises';
import {renderArticle} from '../packages/render/dist/index.js';

const representative=JSON.parse(readFileSync(new URL('../fixtures/tufte/server-document.json',import.meta.url),'utf8'));
const url='http://127.0.0.1:5178/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5178','--strictPort','--force','--config','../../tests/vite-publication.config.mjs'],{cwd:'examples/editor',stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){
  try{if((await fetch(url)).ok)break;}catch{}
  if(i===99)throw Error('Editor server not ready');await setTimeout(100);
 }
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 for(const width of [1440,375]){
 const page=await browser.newPage();await page.setViewportSize({width,height:1000});page.setDefaultTimeout(6000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(url);
 const editor=page.locator('.editor');await editor.waitFor();
 const toolbar=page.getByRole('toolbar',{name:'노트 편집',exact:true});
 const action=name=>toolbar.getByRole('button',{name,exact:true});
 const snapshot=async()=>{
  // Export is a refresh action, not a panel toggle. Every snapshot must
  // regenerate JSON after the latest Lexical update, including Undo/Redo.
  await page.getByRole('button',{name:'JSON·HTML 확인',exact:true}).click();
  const details=page.locator('details').filter({has:page.locator('summary', {hasText:'JSON과 발행 HTML 검사'})});
  if(!await details.evaluate(element=>element.open))
   await details.locator('summary').click();
  return JSON.parse(await page.getByRole('textbox',{name:'문서 JSON',exact:true}).inputValue());
 };
 const collect=node=>[node,...(node.children?.flatMap(collect)??[])];
 // Exercise the prototype's real localStorage restore path with the F01-F09
 // representative document before the existing composition scenario.
 await page.goto(url);
 await page.evaluate(state=>localStorage.setItem('lexical-tufte-p1',JSON.stringify(state)),representative.lexicalState);
 await page.reload();
 await page.getByRole('button',{name:'불러오기',exact:true}).click();
 const representativeState=await snapshot();
 assert.deepEqual(representativeState,representative.lexicalState,'prototype restore must retain representative canonical fixture');
 // Run composition cancellation on the loaded representative itself, not only
 // on the separately constructed inline-span example below.
 const representativeText=editor.locator('section p').filter({hasText:/./}).first();
 await representativeText.evaluate(paragraph=>{
  const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT);
  const node=walker.nextNode();
  if(!node)throw Error('Representative fixture needs editable paragraph text');
  const selection=window.getSelection(),range=document.createRange();
  range.setStart(node,Math.min(1,node.textContent.length));
  range.collapse(true);
  selection.removeAllRanges();selection.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
 });
 await editor.focus();
 const representativeCDP=await page.context().newCDPSession(page);
 try{
  await representativeCDP.send('Input.imeSetComposition',{text:'한',selectionStart:1,selectionEnd:1});
  // Structural toolbar commands must not mutate the representative document
  // while its text selection is in an active IME composition.
  const sectionsBeforeCommand=await editor.locator('section').count();
  await action('다음 섹션 추가').click();
  assert.equal(await editor.locator('section').count(),sectionsBeforeCommand,'section insertion must be blocked during composition');
  await representativeCDP.send('Input.imeSetComposition',{text:'',selectionStart:0,selectionEnd:0});
 }finally{await representativeCDP.detach();}
 const afterIMEState=await snapshot();
 assert.deepEqual(afterIMEState,representativeState,'cancelled composition must preserve representative canonical JSON');
 const representativePublication=renderArticle({...representative,lexicalState:representativeState});
 const afterRepresentativeIME=renderArticle({...representative,lexicalState:afterIMEState});
 assert.equal(afterRepresentativeIME.ok,representativePublication.ok,'IME cancellation must preserve representative publication status');
 assert.deepEqual(afterRepresentativeIME.diagnostics,representativePublication.diagnostics,'IME cancellation must preserve publication diagnostics');
 assert.equal(afterRepresentativeIME.html,representativePublication.html,'IME cancellation must preserve representative published HTML');
 // Run real structural toolbar commands against the restored representative fixture.
 // Reload the fixture for each case to avoid sharing History or selection state.
 for(const [buttonName,nodeType] of [['번호 목록 삽입','list'],['인용문 삽입','quote'],['노트 삽입','tufte-sidenote']]){
  await page.evaluate(state=>localStorage.setItem('lexical-tufte-p1',JSON.stringify(state)),representative.lexicalState);
  await page.reload();
  await page.getByRole('button',{name:'불러오기',exact:true}).click();
  const baseline=await snapshot();
  assert.deepEqual(baseline,representative.lexicalState,buttonName+' fixture reload must start from canonical representative JSON');
  const paragraph=editor.locator('section[data-tufte-editor="section"] > p').filter({hasText:/./}).first();
  assert.equal(await editor.locator('section[data-tufte-editor="section"] > p').filter({hasText:/./}).count(),2,'representative fixture must expose its two direct section paragraphs');
  const placeCaret=async()=>{
   await paragraph.evaluate(el=>{
    el.closest('.editor').focus();const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),text=walker.nextNode();
    if(!text)throw Error('Expected editable paragraph text');
    const selection=window.getSelection(),range=document.createRange();range.setStart(text,text.textContent.length);range.collapse(true);selection.removeAllRanges();selection.addRange(range);document.dispatchEvent(new Event('selectionchange'));
   });await page.evaluate(()=>new Promise(requestAnimationFrame));
  };
  await placeCaret();
  const changedBefore=await snapshot();
  assert.deepEqual(changedBefore,baseline,'caret positioning must not modify representative fixture');
  // snapshot() clicks an inspector control and may steal focus/selection.
  // Restore the insertion caret immediately before dispatching the command.
  await placeCaret();
  assert.equal(await page.evaluate(()=>{
   const selection=window.getSelection();
   const anchor=selection?.anchorNode;
   const editor=document.querySelector('.editor');
   const section=anchor?.parentElement?.closest('section[data-tufte-editor="section"]');
   return Boolean(selection?.rangeCount===1&&selection.isCollapsed&&anchor&&editor?.contains(anchor)&&section&&editor.contains(section));
  }),true,buttonName+' requires a collapsed caret in an editable Tufte section before toolbar dispatch');
  await action(buttonName).click();
  const changed=await snapshot();
  assert.notDeepEqual(changed,baseline,buttonName+' must modify representative JSON');
  assert.equal(await editor.locator('section[data-tufte-editor="section"]').count(),collect(changed.root).filter(node=>node.type==='tufte-section').length,'representative DOM section count must match canonical section nodes');
  const matchingNodes=state=>collect(state.root).filter(node=>node.type===nodeType||(nodeType==='quote'&&node.type==='tufte-quote'));
  if(nodeType==='tufte-sidenote'){
   const beforeIds=new Set(matchingNodes(baseline).map(node=>node.noteId));
   const afterIds=matchingNodes(changed).map(node=>node.noteId);
   assert.equal(afterIds.length,matchingNodes(baseline).length+1,buttonName+' must add exactly one sidenote');
   assert.ok(afterIds.some(id=>typeof id==='string'&&id.length>0&&!beforeIds.has(id)),'toolbar must generate a fresh nonempty sidenote identifier');
  }
  else{
   assert.ok(matchingNodes(changed).length>0,buttonName+' must leave the requested semantic block in the document');
   assert.notDeepEqual(matchingNodes(changed),matchingNodes(baseline),buttonName+' must create or transform the requested structural block');
  }
  const beforeHTML=renderArticle({...representative,lexicalState:baseline});
  const changedHTML=renderArticle({...representative,lexicalState:changed});
  assert.equal(beforeHTML.ok,true,JSON.stringify(beforeHTML.diagnostics));
  assert.equal(changedHTML.ok,true,JSON.stringify(changedHTML.diagnostics));
  assert.notEqual(changedHTML.html,beforeHTML.html,buttonName+' must modify representative publication');
  await page.getByRole('button',{name:'실행 취소',exact:true}).click();
  const undone=await snapshot();
  assert.deepEqual(undone,baseline,buttonName+' undo must restore representative JSON');
  assert.equal(renderArticle({...representative,lexicalState:undone}).html,beforeHTML.html,buttonName+' undo must restore representative publication');
  await page.getByRole('button',{name:'다시 실행',exact:true}).click();
  const redone=await snapshot();
  assert.deepEqual(redone,changed,buttonName+' redo must restore representative JSON');
  assert.equal(renderArticle({...representative,lexicalState:redone}).html,changedHTML.html,buttonName+' redo must restore representative publication');
 }
 await page.evaluate(()=>localStorage.removeItem('lexical-tufte-p1'));
 await page.reload();
 await editor.waitFor();
 await editor.click();await page.keyboard.press('Control+Home');
 await action('본문을 섹션으로 묶기').click();
 await action('다음 섹션 추가').click();
 await page.keyboard.insertText('Before selected After');
 // Select exactly one part of one text node using the browser's real DOM selection.
 await page.evaluate(()=>{
  const paragraph=[...document.querySelectorAll('.editor section p')].find(p=>p.textContent==='Before selected After');
  const node=paragraph?document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT).nextNode():null;
  if(!node||node.nodeType!==Node.TEXT_NODE)throw Error('Expected a simple text node');
  const range=document.createRange();range.setStart(node,7);range.setEnd(node,15);
  const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
 });
 await page.waitForFunction(()=>window.getSelection()?.toString()==='selected');
 if(width===375){await action('선택 텍스트 newthought').focus();await page.keyboard.press('Space');}
 else await action('선택 텍스트 newthought').click();
 const wrapped=await snapshot();
 const span=collect(wrapped.root).find(node=>node.type==='tufte-span'&&node.kind==='newthought');
 assert.ok(span,'Selection should create a semantic Tufte span');
 assert.equal(span.children.map(node=>node.text).join(''),'selected');
 assert.equal(await editor.locator('.newthought').innerText(),'selected');
 // Wrapping must form a single undoable history boundary before persistence.
 await page.getByRole('button',{name:'실행 취소',exact:true}).click();
 const undoneWrap=await snapshot();
 assert.equal(collect(undoneWrap.root).some(node=>node.type==='tufte-span'),false,'Undo must remove the newly created wrapper');
 assert.equal(await editor.locator('section').last().innerText(),'Before selected After');
 await page.getByRole('button',{name:'다시 실행',exact:true}).click();
 assert.deepEqual(await snapshot(),wrapped,'Redo must restore the same semantic wrapper');
 const published=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:wrapped});
 assert.equal(published.ok,true,JSON.stringify(published.diagnostics));
 assert.match(published.html,/class="newthought"/);
 await page.getByRole('button',{name:'저장',exact:true}).click();
 await page.reload();await editor.waitFor();
 await page.getByRole('button',{name:'불러오기',exact:true}).click();
 assert.deepEqual(await snapshot(),wrapped,'Browser save/reopen must preserve the wrapper');
 // Actual browser composition must not let a toolbar action remove its span.
 await editor.locator('.newthought').evaluate(span=>{
  const node=document.createTreeWalker(span,NodeFilter.SHOW_TEXT).nextNode();
  const range=document.createRange();range.setStart(node,2);range.collapse(true);
  const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
 });
 await editor.focus();
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Input.imeSetComposition',{text:'한',selectionStart:1,selectionEnd:1});
 assert.match(await editor.locator('.newthought').innerText(),/한/);
 await action('인라인 속성 해제').click();
 assert.equal(await editor.locator('.newthought').count(),1,'Composition keeps the span intact');
 await cdp.send('Input.imeSetComposition',{text:'',selectionStart:0,selectionEnd:0});
 const afterCancel=await snapshot();
 assert.deepEqual(afterCancel,wrapped,'Cancelled composition and rejected unwrap preserve canonical JSON');
 // The representative edited document has multiple sections and a semantic
 // inline node; cancellation must preserve their placement, not just text.
 const beforeSections=collect(wrapped.root).filter(node=>node.type==='tufte-section').length;
 const afterSections=collect(afterCancel.root).filter(node=>node.type==='tufte-section').length;
 assert.ok(beforeSections>=2,'IME regression requires a multi-section editor document');
 assert.equal(afterSections,beforeSections,'IME cancellation must preserve section structure');
 assert.equal(collect(afterCancel.root).filter(node=>node.type==='tufte-span'&&node.kind==='newthought').length,1,'IME cancellation must preserve the inline node');

 const compositionPublication=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:afterCancel});
 assert.equal(compositionPublication.ok,true,JSON.stringify(compositionPublication.diagnostics));
 assert.equal(compositionPublication.html,published.html,'Cancelled IME and rejected command must preserve published HTML');

 await cdp.detach();
 for(const kind of ['sans','numeral','danger']){
  await editor.locator('.newthought').click();await action(`인라인 ${kind}`).click();
  const changed=await snapshot();
  const inlineSpans=collect(changed.root).filter(node=>node.type==='tufte-span');
  assert.equal(inlineSpans.length,1,'Changing inline kind must not duplicate semantic spans');
  assert.equal(inlineSpans[0].kind,kind,'Toolbar must update the existing inline span kind');
  assert.equal(inlineSpans[0].children.map(node=>node.text).join(''),'selected','Changing inline kind must preserve selected text');
  const changedPublication=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:changed});
  assert.equal(changedPublication.ok,true,JSON.stringify(changedPublication.diagnostics));
  assert.notEqual(changedPublication.html,published.html,'Changing inline kind must update published HTML');
  await page.getByRole('button',{name:'실행 취소',exact:true}).click();
  const undoneKind=await snapshot();
  assert.deepEqual(undoneKind,wrapped,'Kind change is one undo step');
  const undoPublication=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:undoneKind});
  assert.equal(undoPublication.ok,true,JSON.stringify(undoPublication.diagnostics));
  assert.equal(undoPublication.html,published.html,'Undo must restore published HTML after inline kind change');
  await page.getByRole('button',{name:'다시 실행',exact:true}).click();
  const redoneKind=await snapshot();
  assert.deepEqual(redoneKind,changed,'Redo retains the changed inline kind');
  const redoPublication=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:redoneKind});
  assert.equal(redoPublication.ok,true,JSON.stringify(redoPublication.diagnostics));
  assert.equal(redoPublication.html,changedPublication.html,'Redo must restore published HTML after inline kind change');
  await page.getByRole('button',{name:'실행 취소',exact:true}).click();
  const resetKind=await snapshot();
  assert.deepEqual(resetKind,wrapped,'Kind change cleanup restores the original wrapper');
 }
 await editor.locator('.newthought').click();
 if(width===375){await action('인라인 속성 해제').focus();await page.keyboard.press('Space');}
 else await action('인라인 속성 해제').click();
 const unwrapped=await snapshot();
 assert.equal(collect(unwrapped.root).some(node=>node.type==='tufte-span'&&node.kind==='newthought'),false);
 assert.equal(await editor.locator('.newthought').count(),0);
 assert.equal(await editor.locator('section').last().innerText(),'Before selected After');
 await page.getByRole('button',{name:'실행 취소',exact:true}).click();
 assert.deepEqual(await snapshot(),wrapped,'Undo must restore original wrapper');
 await page.getByRole('button',{name:'다시 실행',exact:true}).click();
 assert.deepEqual(await snapshot(),unwrapped,'Redo must remove wrapper again');
 // Give each structural command a collapsed caret inside editable body text.
 // Clicking a section container can leave Lexical without a range selection.
 const focusInsertionPoint=async()=>{
  const paragraph=editor.locator('section p').last();
  await paragraph.click();
  await page.keyboard.press('End');
  assert.equal(await page.evaluate(()=>{
   const selection=window.getSelection();
   const anchor=selection?.anchorNode;
   const editor=document.querySelector('.editor');
   return Boolean(selection?.rangeCount===1&&selection.isCollapsed&&anchor&&editor?.contains(anchor)&&anchor.parentElement?.closest('section[data-tufte-editor="section"]'));
  }),true,'structural toolbar commands require a collapsed caret inside an editable Tufte section');
 };
 // Exercise real toolbar commands and History rather than direct node edits.
 for(const [buttonName,nodeType] of [['번호 목록 삽입','list'],['인용문 삽입','quote']]){
  await focusInsertionPoint();
  const baseline=await snapshot();
  const publish=state=>{
   const result=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:state});
   assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
   return result.html;
  };
  const baselineHTML=publish(baseline);
  await focusInsertionPoint(); // Inspector snapshot may move focus away from Lexical.
  await action(buttonName).click();
  const changed=await snapshot();
  const changedHTML=publish(changed);
  assert.notEqual(changedHTML,baselineHTML,buttonName+' must change published HTML');
  assert.notDeepEqual(changed,baseline,buttonName+' must change canonical editor JSON');
  const structuralNodes=state=>collect(state.root).filter(node=>node.type===nodeType||(nodeType==='quote'&&node.type==='tufte-quote'));
  assert.ok(structuralNodes(changed).length>0,buttonName+' must leave the requested semantic node in the document');
  assert.notDeepEqual(structuralNodes(changed),structuralNodes(baseline),buttonName+' must create or transform the requested semantic node');
  await page.getByRole('button',{name:'실행 취소',exact:true}).click();
  const undone=await snapshot();
  assert.deepEqual(undone,baseline,buttonName+' undo must restore JSON');
  assert.equal(publish(undone),baselineHTML,buttonName+' undo must restore published HTML');
  await page.getByRole('button',{name:'다시 실행',exact:true}).click();
  const redone=await snapshot();
  assert.deepEqual(redone,changed,buttonName+' redo must restore JSON');
  assert.equal(publish(redone),changedHTML,buttonName+' redo must restore published HTML');
  await page.getByRole('button',{name:'실행 취소',exact:true}).click();
  const cleaned=await snapshot();
  assert.deepEqual(cleaned,baseline,buttonName+' cleanup undo must restore baseline before next command');
  assert.equal(publish(cleaned),baselineHTML,buttonName+' cleanup undo must restore baseline publication');
 }
 // Note insertion uses the real editor toolbar and generates a fresh ID.
 await focusInsertionPoint();
 const noteBaseline=await snapshot();
 const noteDoc=state=>{
  const result=renderArticle({schemaVersion:1,id:'inline-span-case',locale:'ko-KR',title:'인라인 속성',assets:[],lexicalState:state});
  assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
  return result.html;
 };
 const noteBaselineHTML=noteDoc(noteBaseline);
 await focusInsertionPoint(); // Restore collapsed selection after inspector snapshot.
 await action('노트 삽입').click();
 const noteChanged=await snapshot();
 assert.notDeepEqual(noteChanged,noteBaseline,'note toolbar insertion must modify canonical JSON');
 const noteIds=state=>collect(state.root).filter(node=>node.type==='tufte-sidenote').map(node=>node.noteId);
 const baselineNoteIds=noteIds(noteBaseline);
 const existingNoteIds=new Set(baselineNoteIds);
 const insertedNoteIds=noteIds(noteChanged);
 assert.equal(insertedNoteIds.length,baselineNoteIds.length+1,'one toolbar action must insert exactly one sidenote');
 assert.ok(insertedNoteIds.some(id=>typeof id==='string'&&id.length>0&&!existingNoteIds.has(id)),'note toolbar must create a sidenote with a fresh nonempty ID');
 const noteChangedHTML=noteDoc(noteChanged);
 assert.notEqual(noteChangedHTML,noteBaselineHTML,'note insertion must change published HTML');
 await page.getByRole('button',{name:'실행 취소',exact:true}).click();
 const noteUndone=await snapshot();
 assert.deepEqual(noteUndone,noteBaseline,'note undo must restore canonical JSON');
 assert.equal(noteDoc(noteUndone),noteBaselineHTML,'note undo must restore published HTML');
 await page.getByRole('button',{name:'다시 실행',exact:true}).click();
 const noteRedone=await snapshot();
 assert.deepEqual(noteRedone,noteChanged,'note redo must preserve generated note ID and JSON');
 assert.equal(noteDoc(noteRedone),noteChangedHTML,'note redo must restore published HTML');
 assert.deepEqual(errors,[]);
 console.log(`P2.2.b.1 ${width}px: real selection, wrap/unwrap undo/redo, save/reopen and composition cancellation/guard PASS.`);
 await page.close();
 }
}finally{await browser?.close();server.kill();}
