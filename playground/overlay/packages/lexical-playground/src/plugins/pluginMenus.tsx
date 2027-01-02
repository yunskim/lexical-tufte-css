import {$parseSerializedNode,$setSelection,$getNodeByKey,$isRangeSelection,$getSelection,$createParagraphNode,$createTextNode,$isTextNode,HISTORY_PUSH_TAG,type LexicalEditor,type RangeSelection} from 'lexical';
import {useState,useSyncExternalStore} from 'react';
import DropDown,{DropDownItem} from '../ui/DropDown';
import './pluginMenus.css';

function tools(editor:LexicalEditor){
 return {editor,$parseSerializedNode,$setSelection,$getNodeByKey,$isRangeSelection,$getSelection,$createParagraphNode,$createTextNode,$isTextNode,HISTORY_PUSH_TAG};
}
type Item={id:string;label:string;disabled?:boolean;selection?:boolean;context?:boolean;run:(range?:RangeSelection,text?:string)=>void};
export type Plugin={
 id:string;label:string;items?:readonly Item[];bookSelection?:boolean;
 prompt?:{label:string;submit:string;run:(text:string,range:RangeSelection,selected?:string)=>void};
 setup?:(api:ReturnType<typeof tools>)=>void|(()=>void);
};
function createRegistry(editor:LexicalEditor){
 const entries=new Map<string,Plugin>();
 const cleanups=new Set<()=>void>();
 const listeners=new Set<()=>void>();
 let list:Plugin[]=[];
 const emit=()=>{list=Array.from(entries.values());listeners.forEach(fn=>fn());};
 const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn);};};
 const register=(plugin:Plugin)=>{
  const {id,label,prompt}=plugin,items=plugin.items??[];
  if(!id?.trim()||!label?.trim()||entries.has(id))throw Error('Invalid or duplicate plugin: '+id);
  if(new Set(items.map(i=>i.id)).size!==items.length||items.some(i=>!i.id?.trim()||!i.label?.trim()||typeof i.run!=='function')||
    (prompt&&(!prompt.label||!prompt.submit||typeof prompt.run!=='function')))throw Error('Invalid plugin actions: '+id);
  let active=true;
  const allowed=()=>active&&editor.isEditable()&&!editor.isComposing();
  function selected(range?:RangeSelection){
   return editor.read('latest',()=>{
    const s=range??$getSelection();
    return $isRangeSelection(s)?s.getTextContent():'';
   });
  }
  const entry={...plugin,items:items.map(item=>({...item,run:(range?:RangeSelection)=>{
   if(allowed()&&!item.disabled)item.run(range,selected(range));
  }})),prompt:prompt&&{...prompt,run:(text:string,range:RangeSelection)=>{if(allowed())prompt.run(text,range,selected(range));}}};
  const cleanup=plugin.setup?.(tools(editor));
  const remove=()=>{
   if(!active)return;
   active=false;entries.delete(id);cleanups.delete(remove);
   try{cleanup?.();}finally{emit();}
  };
  entries.set(id,entry);cleanups.add(remove);emit();
  return remove;
 };
 return {register,subscribe,snapshot:()=>list,clear:()=>{for(const remove of [...cleanups].reverse())remove();}};
}
const stores=new WeakMap<LexicalEditor,ReturnType<typeof createRegistry>>();
export function pluginsFor(editor:LexicalEditor){
 let store=stores.get(editor);
 if(!store){store=createRegistry(editor);stores.set(editor,store);}
 return store;
}
export function usePlugins(editor:LexicalEditor){
 const store=pluginsFor(editor);
 return useSyncExternalStore(store.subscribe,store.snapshot);
}
export function PluginMenus({editor}:{editor:LexicalEditor}){
 const plugins=usePlugins(editor);
 return <>{plugins.filter(p=>p.items?.length).map(menu=>
  <DropDown key={menu.id} disabled={!editor.isEditable()} buttonClassName="toolbar-item host-menu" buttonLabel={menu.label}>
   {menu.items?.map(item=>item.disabled
    ? <button type="button" disabled className="item wide" key={item.id}>{item.label}</button>
    : <DropDownItem key={item.id} className="item wide" onClick={()=>item.run()}><span className="text">{item.label}</span></DropDownItem>)}
  </DropDown>
 )}</>;
}
export function SelectionActions({plugin,selection}:{plugin:Plugin;selection:RangeSelection}){
 const [text,setText]=useState('');
 const {prompt}=plugin;
 return <div className="tufte-selection-styles plugin-actions">
  {prompt&&<form onSubmit={event=>{
   event.preventDefault();
   if(text.trim())prompt.run(text.trim(),selection.clone());
  }}>
   <input aria-label={prompt.label} placeholder={prompt.label+'…'} maxLength={1900} value={text}
    onMouseDown={e=>e.stopPropagation()} onKeyDown={e=>{
     if(e.key==='Enter'&&(e.nativeEvent.isComposing||e.keyCode===229))e.preventDefault();
    }} onChange={e=>setText(e.target.value)}/>
   <button type="submit" disabled={!text.trim()}>{prompt.submit}</button>
  </form>}
  {plugin.items?.filter(i=>i.selection).map(item=>
   <button type="button" key={item.id} disabled={item.disabled} onClick={()=>item.run(selection.clone())}>{item.label}</button>)}
 </div>;
}
