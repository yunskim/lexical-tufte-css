import {AIProviderSettings,type AIConnection} from './aiSettings.js';
export {AIProviderSettings,type AIConnection,type AIProviderSettingsProps} from './aiSettings.js';
import {useRef,useState,useLayoutEffect,useEffect} from 'react';
import type {LexicalEditor} from 'lexical';
import type {TufteDocument} from '@lexical-tufte/document';
import {TufteEditor} from './TufteEditor.js';
import {clearInline,inlineShortcut,openInline,readInline,type InlineKind} from './aiCommands.js';

export interface ParagraphTarget {documentId:string;paragraphId:string;revision:string}
export interface AIEditRequest extends ParagraphTarget {draft:string;instruction:string}
export interface AIEditReply {text:string;reason:string}
export interface ParagraphChange extends ParagraphTarget {before:string;after:string}
export interface AIEditPluginProps extends ParagraphTarget {
 text:string;
 locale?:string;
 readonly?:boolean;
 providerEndpoint?:string;
 generate?:(request:AIEditRequest,signal:AbortSignal)=>Promise<AIEditReply>;
 onMemo?:(note:ParagraphTarget & {message:string})=>void|Promise<void>;
 onApprove:(change:ParagraphChange)=>void|Promise<void>;
}

function initial(text:string,locale:string):TufteDocument {
 const block={version:1,direction:null,format:'',indent:0} as const;
 return {id:'paragraph',schemaVersion:1,title:'Paragraph',locale,assets:[],lexicalState:{root:{
  ...block,type:'root',children:[{...block,type:'tufte-section',children:[
   {...block,type:'paragraph',textFormat:0,textStyle:'',children:text?[{type:'text',version:1,text,format:0,detail:0,mode:'normal',style:''}]:[]}
  ]}]
 }}};
}

// Scope transient input and asynchronous results to one immutable source version.
export function AIEditPlugin(props:AIEditPluginProps){
 const [connection,setConnection]=useState<AIConnection|null>(null);
 const {documentId,paragraphId,revision,text,locale,providerEndpoint}=props;
 return <>
  {providerEndpoint&&!props.readonly&&<AIProviderSettings endpoint={providerEndpoint} locale={locale} onConnection={setConnection}/>}
  <Session key={JSON.stringify([documentId,paragraphId,revision,text,locale])} {...props}
    generate={providerEndpoint?connection?.generate:props.generate}/>
 </>;
}

function Session(props:AIEditPluginProps){
 const {documentId,paragraphId,revision,text,locale='en',readonly=false,generate,onMemo,onApprove}=props;
 const target={documentId,paragraphId,revision};
 const ko=locale.startsWith('ko');
 const say=(en:string,kr:string)=>ko?kr:en;
 const editor=useRef<LexicalEditor|null>(null);
 const returnFocus=useRef(false);
 const comparison=useRef<HTMLDivElement>(null);
 const pending=useRef<AbortController|null>(null);
 const [value,setValue]=useState(()=>initial(text,locale));
 const current=useRef(value);
 const [busy,setBusy]=useState<'ask'|'comment'|'save'|null>(null);
 const [review,setReview]=useState<AIEditReply|null>(null);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [invalid,setInvalid]=useState(false);
 const [saved,setSaved]=useState(false);
 const locked=readonly||busy==='save'||saved;
 const draft=readInline(value);
 const {line,kind,message}=draft;
 const valid=!invalid&&!!draft.text?.trim();
 const canSend=valid&&!!message&&message.length<=2000&&(kind==='ask'?!!generate:kind==='comment'&&!!onMemo);

 useLayoutEffect(()=>{
  setBusy(null);
  return ()=>{pending.current?.abort();pending.current=null;};
 },[readonly]);

 useLayoutEffect(()=>{if(review)comparison.current?.focus();},[review]);
 useEffect(()=>{
  if(review||locked||!returnFocus.current)return;
  returnFocus.current=false;
  editor.current?.getRootElement()?.focus();
  editor.current?.focus();
 },[review,locked]);
 useLayoutEffect(()=>{
  if(props.providerEndpoint&&pending.current&&busy==='ask')cancel();
 },[generate]);
 function begin(action:InlineKind){
  if(pending.current||!(action==='ask'?generate:onMemo))return;
  if(!locked&&editor.current)openInline(editor.current,action==='ask'?'@AI':(ko?'@메모':'@memo'));
 }
 function clear(focus=true){
  if(editor.current&&line!==undefined){
   clearInline(editor.current,line);
   if(focus)editor.current.focus();
  }
 }
 function cancel(){
  pending.current?.abort();
  pending.current=null;
  setBusy(null);
  setNotice(say('Request cancelled.','요청을 취소했습니다.'));
 }
 async function run(action:'save'|InlineKind){
  if(!valid||locked||pending.current||editor.current?.isComposing()||!draft.text)return;
  if(action==='save'?!review||line!==undefined:!canSend||kind!==action)return;
  const token=new AbortController();
  pending.current=token;
  setBusy(action);
  setNotice('');
  setError('');
  try{
   if(action==='save'&&review){
    await onApprove({...target,before:text,after:review.text});
    if(token.signal.aborted)return;
    setSaved(true);
    setNotice(say('Approved.','승인했습니다.'));
    return;
   }
   if(!message)return;
   let reply:AIEditReply|undefined;
   if(action==='comment'&&onMemo)await onMemo({...target,message});
   if(action==='ask'&&generate){
    const result=await generate({...target,draft:draft.text,instruction:message},token.signal);
    if(token.signal.aborted)return;
    if(typeof result?.text!=='string'||typeof result.reason!=='string'||!result.reason.trim()||
       result.reason.length>4000||result.text.length>20000||/[\r\n\u2028\u2029]/u.test(result.text)||
       (result.text&&!result.text.trim()))throw Error('Invalid reply');
    reply={text:result.text,reason:result.reason};
   }
   if(token.signal.aborted)return;
   const latest=readInline(current.current);
   if(editor.current?.isComposing()||latest.line!==line||latest.text!==draft.text){
    setNotice(action==='comment'?say('Memo saved.','메모를 저장했습니다.'):
      say('Draft changed. Send again to review the new wording.','편집 중인 문장이 바뀌었습니다. 새 문장으로 다시 요청하세요.'));
    return;
   }
   const compare=!!reply?.text&&reply.text!==draft.text;
   clear(!compare);
   if(compare&&reply)setReview(reply);
   else setNotice(reply?.reason??say('Memo saved.','메모를 저장했습니다.'));
  }catch{
   if(!token.signal.aborted)setError(say('Could not complete the request. Check the connection or revision and retry.',
    '처리하지 못했습니다. 연결과 문서 버전을 확인한 뒤 다시 시도하세요.'));
  }finally{
   if(pending.current===token){pending.current=null;setBusy(null);}
  }
 }
 function hint(){
  if(draft.text===null)return say('Use one plain paragraph. Undo extra formatting or lines.','서식 없는 문단 하나만 지원합니다. 추가한 줄이나 서식을 취소해 주세요.');
  if(message&&message.length>2000)return say('Limit the last line to 2,000 characters.','요청과 메모는 2,000자까지 입력할 수 있습니다.');
  if(kind==='ask')return generate?say('Send this paragraph and the instruction to AI.','이 문단과 요청을 AI에 보냅니다.'):say('AI is not connected.','AI가 연결되지 않았습니다.');
  if(kind==='comment')return onMemo?say('Memo only. Not sent to AI.','메모는 AI에 보내지 않습니다.'):say('Memo storage is unavailable.','메모 저장이 연결되지 않았습니다.');
  if(!generate&&!onMemo)return say('Edit the paragraph, then compare.','문단을 고친 뒤 수정안을 비교하세요.');
  return [generate&&'@AI (Ctrl/⌘ Enter)',onMemo&&say('@memo','@메모')+' (Ctrl/⌘ Shift Enter)'].filter(Boolean).join(' · ');
 }
 function dismiss(){
  returnFocus.current=true;
  setError('');
  setReview(null);
 }
 function revise(){
  if(!review||locked)return;
  setValue(current.current=initial(review.text,locale));
  dismiss();
 }
 return <div className="tufte-ai" lang={locale}>
  <div className={line===undefined?'':'has-instruction'} hidden={!!review}
   onKeyDownCapture={e=>{if(!locked)inlineShortcut(e.nativeEvent,!!editor.current?.isComposing(),begin);}}>
   <TufteEditor value={value} editorRef={editor} readonly={locked||!!review}
    className="tufte-ai-body" ariaLabel={say('Edit paragraph','본문 편집')}
    onChange={next=>{setInvalid(false);current.current=next;setValue(next);setError('');setNotice('');}}
    onError={()=>{
     pending.current?.abort();
     pending.current=null;
     setBusy(null);
     setInvalid(true);
     setError(say('Cannot read this edit. Undo and try again.','편집 내용을 읽지 못했습니다. 실행 취소 후 다시 시도하세요.'));
    }}/>
  </div>
  {review?<div className="tufte-ai-review" ref={comparison} tabIndex={-1} role="group" aria-label={say('Compare changes','수정안 비교')}>
   <strong>{say('Original','원문')}</strong><p>{text}</p>
   {draft.text!==text&&draft.text!==review.text&&<><strong>{say('Your draft','내 초안')}</strong><p>{draft.text}</p></>}
   <strong>{say('Proposed','수정안')}</strong><p>{review.text}</p>
   {review.reason&&<p className="tufte-ai-hint">{review.reason}</p>}
   {!saved&&<div className="tufte-ai-actions">
    <button type="button" disabled={locked||!valid||review.text===text} onClick={()=>run('save')}>{say('Approve','승인')}</button>
    <button type="button" disabled={locked} onClick={revise}>{say('Edit proposal','수정안 편집')}</button>
    <button type="button" disabled={locked} onClick={dismiss}>{say('Reject','반려')}</button>
   </div>}
  </div>:!readonly&&<>
   <p className="tufte-ai-hint">{line!==undefined&&!kind&&say('Last line · ','마지막 줄 · ')}{hint()}</p>
   <div className="tufte-ai-actions">
    {line===undefined?<><button type="button" disabled={!generate||!!busy} aria-keyshortcuts="Meta+Enter Control+Enter" onClick={()=>begin('ask')}>{say('+ AI request','+ AI 요청')}</button>
     <button type="button" disabled={!onMemo||!!busy} aria-keyshortcuts="Meta+Shift+Enter Control+Shift+Enter" onClick={()=>begin('comment')}>{say('+ Memo','+ 메모')}</button>
     <button type="button" disabled={!valid||text===draft.text||!!busy} onClick={()=>{if(draft.text)setReview({text:draft.text,reason:''});}}>{say('Compare','수정안 비교')}</button></>:
     <>{kind&&<button type="button" disabled={!!busy||!canSend} onClick={()=>run(kind)}>{kind==='ask'?say('Send to AI','AI에게 보내기'):say('Save memo','메모 저장')}</button>}
      <button type="button" disabled={!!busy} onClick={()=>clear()}>{say('Remove last line','마지막 줄 지우기')}</button></>}
    {busy==='ask'&&<button type="button" onClick={cancel}>{say('Cancel','요청 취소')}</button>}
   </div>
  </>}
  <div role="status">{busy?say('Working…','처리 중입니다…'):notice}</div>
  {error&&<div role="alert">{error}</div>}
 </div>;
}

/** Explicit host adapter. The application server authenticates and selects the model. */
export function createAIEditClient(endpoint:string):NonNullable<AIEditPluginProps['generate']>{
 return async (request,signal)=>{
  const response=await fetch(endpoint,{
   method:'POST',mode:'same-origin',redirect:'error',credentials:'same-origin',
   headers:{'Content-Type':'application/json'},body:JSON.stringify(request),signal
  });
  if(!response.ok)throw Error('AI request failed');
  return response.json();
 };
}

/** Convert one approved change to a Document API v1 request. The host picks the plugin. */
export function toParagraphPatch(plugin:string,change:ParagraphChange){
 const {documentId,paragraphId,revision,before,after}=change;
 if(!/^[a-z][a-z0-9-]*$/.test(plugin)||![documentId,paragraphId,revision,after].every(v=>typeof v==='string'&&v.trim())||
    typeof before!=='string'||after===before||/[\r\n\u2028\u2029]/u.test(after))throw Error('Invalid paragraph change');
 return {apiVersion:1 as const,plugin,id:documentId,baseRevision:revision,edits:[{id:paragraphId,text:after}]};
}

/** The optional provider contributes commands, never an automatic send. */
export function aiMenu(request:(instruction:string)=>void,settings:()=>void):import('./EditorToolbar.js').EditorMenu {
 return {id:'ai',label:'AI',items:[
  {id:'request',label:'직접 요청하기',run:()=>request('')},
  {id:'clarify',label:'쉽게 설명하기',run:()=>request('기술 용어와 수치를 유지하면서 쉽게 설명해 주세요.')},
  {id:'shorten',label:'간결하게 다듬기',run:()=>request('뜻과 수치를 유지하면서 문장을 간결하게 다듬어 주세요.')},
  {id:'check',label:'논리와 단위 검토',run:()=>request('논리와 단위가 일치하는지 검토하고 불확실한 부분을 짚어 주세요.')},
  {id:'settings',label:'AI 연결 설정',run:settings}
 ]};
}
