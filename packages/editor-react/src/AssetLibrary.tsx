import {useEffect,useId,useRef,useState} from 'react';
import {parseAssetPage,type AssetCatalog,type AssetQuery,type AssetSummary} from '@lexical-tufte/editor-ports';
import {isImeKeyboardEvent} from './imeKeyboard.js';

export type AssetChoice={namespace:string;assetId:string;revisionId?:string};
export type AssetLibraryProps={
 namespace:string;
 catalog:AssetCatalog;
 filters?:readonly {label:string;mediaTypes?:string[];kinds?:string[]}[];
 canSelect?:(item:AssetSummary)=>boolean;
 /** Selection only. Reauthorize the locator before inserting or accessing bytes. */
 onSelect:(choice:AssetChoice,summary:AssetSummary)=>void;
};

export function AssetLibrary(props:AssetLibraryProps){
 const [opened,setOpened]=useState<Pick<AssetLibraryProps,'catalog'|'namespace'>|null>(null);
 const active=opened?.catalog===props.catalog&&opened.namespace===props.namespace;
 useEffect(()=>{if(!active)setOpened(null);},[active]);
 if(!props.namespace.trim())return null;
 return <>
  <button type="button" aria-haspopup="dialog" aria-expanded={active}
   onMouseDown={e=>e.preventDefault()} onClick={()=>setOpened({catalog:props.catalog,namespace:props.namespace})}>자산 라이브러리</button>
  {active&&<CatalogDialog {...props} close={()=>setOpened(null)}/>}
 </>;
}

function CatalogDialog({catalog,namespace,filters=[],canSelect,onSelect,close}:AssetLibraryProps&{close:()=>void}){
 const id=useId();
 const dialog=useRef<HTMLDialogElement>(null);
 const input=useRef<HTMLInputElement>(null);
 const [text,setText]=useState('');
 const [filter,setFilter]=useState('');
 const [items,setItems]=useState<AssetSummary[]>([]);
 const [selected,setSelected]=useState('');
 const [cursor,setCursor]=useState<string|null>(null);
 const [request,setRequest]=useState<AssetQuery>({text:'',limit:40});
 const [error,setError]=useState(false);
 const [busy,setBusy]=useState(true);
 const seen=useRef(new Set<string>());
 const cursors=useRef(new Set<string>());
 const choice=items.find(item=>item.id===selected);
 const enabled=(item:AssetSummary)=>canSelect?.(item)??true;

 useEffect(()=>{
  const panel=dialog.current!;
  panel.showModal();
  input.current?.focus();
  return ()=>panel.close();
 },[]);

 useEffect(()=>{
  const controller=new AbortController();
  const {signal}=controller;
  async function load(){
   try{
    const data=await catalog.search(request,signal);
    if(signal.aborted)return;
    const {items:page,nextCursor}=parseAssetPage(data);
    if((nextCursor&&cursors.current.has(nextCursor))||page.some(item=>seen.current.has(item.id)))
     throw Error('Inconsistent catalog page');
    if(nextCursor)cursors.current.add(nextCursor);
    for(const item of page)seen.current.add(item.id);
    setItems(old=>request.cursor?[...old,...page]:page);
    setCursor(nextCursor);
   }catch{
    if(signal.aborted)return;
    // A failed page may mean the user no longer has access to the catalog.
    setItems([]);setCursor(null);setSelected('');setError(true);
   }finally{
    if(!signal.aborted)setBusy(false);
   }
  }
  void load();
  return ()=>controller.abort();
 },[catalog,request]);

 function search(){
  const group=filter===''?undefined:filters[Number(filter)];
  seen.current.clear();cursors.current.clear();
  setBusy(true);setError(false);setItems([]);setSelected('');setCursor(null);
  setRequest({text:text.trim(),limit:40,
   ...(group?.mediaTypes?{mediaTypes:group.mediaTypes}:{}),...(group?.kinds?{kinds:group.kinds}:{})});
 }
 function finish(){
  dialog.current?.close();
  close();
 }
 return <dialog ref={dialog} aria-labelledby={id} className="note-image-dialog host-asset-dialog"
  onCancel={e=>{e.preventDefault();finish();}}>
  <header className="note-image-dialog-head">
   <h2 id={id}>자산 라이브러리</h2>
   <button type="button" onClick={finish}>닫기</button>
  </header>
  <div className="host-asset-fields">
   <label htmlFor={id+'-query'}>자산 검색</label>
   <input ref={input} type="search" id={id+'-query'} value={text} onChange={e=>setText(e.target.value)}
    onKeyDown={e=>{if(e.key==='Enter'&&!isImeKeyboardEvent(e.nativeEvent)){e.preventDefault();search();}}}/>
   {filters.length>0&&<label>유형 <select value={filter} onChange={e=>setFilter(e.target.value)}>
    <option value="">전체</option>
    {filters.map((group,i)=><option key={i} value={i}>{group.label}</option>)}
   </select></label>}
   <button type="button" onClick={search}>{error?'다시 검색':'검색'}</button>
   {busy&&<span role="status">검색 중…</span>}
   {error&&<span role="alert">자산 목록을 불러오지 못했습니다.</span>}
   {!busy&&!error&&!items.length&&!cursor&&<span role="status">검색 결과가 없습니다.</span>}
   {!!items.length&&<fieldset><legend>검색 결과</legend>
    {items.map(item=><label key={item.id}>
     <input name={id+'-item'} type="radio" disabled={!enabled(item)} checked={selected===item.id}
      onChange={()=>setSelected(item.id)}/>
     {item.title} · {item.kind||item.mediaType}{item.currentRevision?' · '+item.currentRevision:''}
    </label>)}
   </fieldset>}
   {cursor&&<button type="button" disabled={busy} onClick={()=>{
    setBusy(true);setRequest({...request,cursor});
   }}>더 보기</button>}
   <div className="note-image-actions">
    <button type="button" onClick={finish}>취소</button>
    <button type="button" className="note-image-primary" disabled={busy||!choice||!enabled(choice)}
     onClick={()=>{
      if(!choice||!enabled(choice)||busy)return;
      finish();
      onSelect({namespace,assetId:choice.id,...(choice.currentRevision?{revisionId:choice.currentRevision}:{})},choice);
     }}>선택</button>
   </div>
  </div>
 </dialog>;
}
