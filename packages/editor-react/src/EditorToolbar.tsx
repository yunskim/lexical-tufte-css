import {useEffect,useRef,useState,useLayoutEffect,type KeyboardEvent} from 'react';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {$getSelection,$isRangeSelection,$getNodeByKey,$setSelection,type RangeSelection,type LexicalEditor,UNDO_COMMAND,REDO_COMMAND,FORMAT_TEXT_COMMAND} from 'lexical';
import {SET_TUFTE_BLOCK_COMMAND,INSERT_TUFTE_NOTE_COMMAND,INSERT_TUFTE_LIST_COMMAND,
 INSERT_TUFTE_QUOTATION_COMMAND,INSERT_TUFTE_HORIZONTAL_RULE_COMMAND,INSERT_TUFTE_SECTION_COMMAND,
 SPLIT_TUFTE_SECTION_COMMAND,MERGE_TUFTE_SECTION_COMMAND} from '@lexical-tufte/lexical';
import {ToolbarButton,type ToolbarButtonProps} from './ToolbarButton.js';

export interface EditorMenuItem {
 id:string;
 label:string;
 disabled?:boolean;
 run:(editor:LexicalEditor)=>void;
}
export interface EditorMenu {
 id:string;
 label:string;
 items:readonly EditorMenuItem[];
}

export function EditorToolbar({menus=[]}:{menus?:readonly EditorMenu[]}) {
 const [editor]=useLexicalComposerContext();
 const bar=useRef<HTMLDivElement>(null);
 const saved=useRef<RangeSelection|null>(null);
 const [open,setOpen]=useState('');
 const [block,setBlock]=useState('문단');
 const [index,setIndex]=useState(0);
 const last=useRef(false);
 useEffect(()=>editor.registerUpdateListener(({editorState})=>editorState.read(()=>{
  const selection=$getSelection();
  if(!$isRangeSelection(selection))return;
  saved.current=selection.clone();
  const node=selection.anchor.getNode();
  const parent=node.getType()==='text'?node.getParent():node;
  const tag=parent&&'getTag' in parent&&typeof parent.getTag==='function'?parent.getTag():'';
  setBlock(tag==='h2'?'절 제목':tag==='h3'?'소제목':'문단');
 })),[editor]);
 const groups:EditorMenu[]=[
  {id:'block',label:block,items:[
   {id:'p',label:'문단',run:e=>e.dispatchCommand(SET_TUFTE_BLOCK_COMMAND,'paragraph')},
   {id:'h2',label:'절 제목',run:e=>e.dispatchCommand(SET_TUFTE_BLOCK_COMMAND,'h2')},
   {id:'h3',label:'소제목',run:e=>e.dispatchCommand(SET_TUFTE_BLOCK_COMMAND,'h3')}]},
  {id:'insert',label:'삽입',items:[
   {id:'side',label:'사이드노트',run:e=>e.dispatchCommand(INSERT_TUFTE_NOTE_COMMAND,'sidenote')},
   {id:'margin',label:'마진노트',run:e=>e.dispatchCommand(INSERT_TUFTE_NOTE_COMMAND,'marginnote')},
   {id:'bullet',label:'글머리 목록',run:e=>e.dispatchCommand(INSERT_TUFTE_LIST_COMMAND,'bullet')},
   {id:'number',label:'번호 목록',run:e=>e.dispatchCommand(INSERT_TUFTE_LIST_COMMAND,'number')},
   {id:'quote',label:'인용문',run:e=>e.dispatchCommand(INSERT_TUFTE_QUOTATION_COMMAND,'quote')},
   {id:'line',label:'구분선',run:e=>e.dispatchCommand(INSERT_TUFTE_HORIZONTAL_RULE_COMMAND,undefined)},
   {id:'section',label:'새 절',run:e=>e.dispatchCommand(INSERT_TUFTE_SECTION_COMMAND,undefined)}]},
  {id:'more',label:'더보기',items:[
   {id:'code',label:'인라인 코드',run:e=>e.dispatchCommand(FORMAT_TEXT_COMMAND,'code')},
   {id:'sup',label:'위 첨자',run:e=>e.dispatchCommand(FORMAT_TEXT_COMMAND,'superscript')},
   {id:'split',label:'여기서 절 나누기',run:e=>e.dispatchCommand(SPLIT_TUFTE_SECTION_COMMAND,undefined)},
   {id:'merge',label:'앞 절과 합치기',run:e=>e.dispatchCommand(MERGE_TUFTE_SECTION_COMMAND,undefined)}]},
 ];
 for(const menu of menus){
  if(menu.id&&menu.items.length&&!groups.some(g=>g.id===menu.id))groups.push(menu);
 }
 const active=groups.find(g=>g.id===open);
 const controls=()=>Array.from(bar.current!.querySelectorAll<HTMLButtonElement>(':scope > button'));
 const entries=()=>Array.from(bar.current!.querySelectorAll<HTMLButtonElement>('[role=menuitem]:enabled'));
 useLayoutEffect(()=>{
  if(!open)return;
  const box=bar.current!;
  const list=box.querySelector<HTMLElement>('[role=menu]');
  const button=box.querySelector<HTMLElement>('[aria-expanded=true]');
  if(!list||!button){setOpen('');return;}
  function position(){
   const r=box.getBoundingClientRect();
   list!.style.left=Math.max(0,Math.min(button!.offsetLeft,r.width-list!.offsetWidth))+'px';
   const up=r.top>innerHeight-r.bottom;
   list!.style.top=up?'auto':'100%';
   list!.style.bottom=up?'100%':'auto';
   list!.style.maxHeight=Math.max(48,(up?r.top:innerHeight-r.bottom)-12)+'px';
  }
  position();
  const observer=new ResizeObserver(position);
  observer.observe(box);
  entries().at(last.current?-1:0)?.focus({preventScroll:true});
  const close=(e:Event)=>{if(!box.contains(e.target as Node))setOpen('');};
  document.addEventListener('pointerdown',close);
  document.addEventListener('focusin',close);
  window.addEventListener('resize',position);
  return ()=>{observer.disconnect();document.removeEventListener('pointerdown',close);document.removeEventListener('focusin',close);window.removeEventListener('resize',position);};
 },[open,!!active]);
 function run(action:EditorMenuItem['run']){
  setOpen('');
  const selection=saved.current;
  editor.update(()=>{
   if(selection&&$getNodeByKey(selection.anchor.key)&&$getNodeByKey(selection.focus.key))$setSelection(selection.clone());
  },{discrete:true});
  action(editor);
 }
 function keys(e:KeyboardEvent){
  const inside=(e.target as Element).closest('[role=menu]');
  const buttons=inside?entries():controls();
  const i=buttons.indexOf(e.target as HTMLButtonElement);
  if(i<0)return;
  const key=e.key;
  if(key==='Tab'){setOpen('');return;}
  if(key==='Escape'&&open){setOpen('');controls()[index]?.focus();}
  else if(!inside&&['ArrowDown','ArrowUp'].includes(key)&&buttons[i]?.dataset.menu){
   last.current=key==='ArrowUp';setOpen(buttons[i]!.dataset.menu!);
  }else{
   const next=key==='Home'?0:key==='End'?buttons.length-1:
    key===(inside?'ArrowDown':'ArrowRight')?(i+1)%buttons.length:
    key===(inside?'ArrowUp':'ArrowLeft')?(i+buttons.length-1)%buttons.length:-1;
   if(next<0)return;
   buttons[next]?.focus();
  }
  e.preventDefault();e.stopPropagation();
 }
 const icons:Pick<ToolbarButtonProps,'name'|'label'|'onClick'>[]=[
  {name:'undo',label:'실행 취소',onClick:()=>editor.dispatchCommand(UNDO_COMMAND,undefined)},
  {name:'redo',label:'다시 실행',onClick:()=>editor.dispatchCommand(REDO_COMMAND,undefined)},
  {name:'bold',label:'굵게',onClick:()=>run(e=>e.dispatchCommand(FORMAT_TEXT_COMMAND,'bold'))},
  {name:'italic',label:'기울임',onClick:()=>run(e=>e.dispatchCommand(FORMAT_TEXT_COMMAND,'italic'))},
  {name:'sidenote',label:'사이드노트',onClick:()=>run(e=>e.dispatchCommand(INSERT_TUFTE_NOTE_COMMAND,'sidenote'))},
  {name:'marginnote',label:'마진노트',onClick:()=>run(e=>e.dispatchCommand(INSERT_TUFTE_NOTE_COMMAND,'marginnote'))}
 ];
 return <div className="tufte-menu-bar" role="toolbar" aria-label="원고 편집" ref={bar} onKeyDown={keys}
  onFocus={e=>{const i=controls().findIndex(button=>button.isSameNode(e.target));if(i>=0)setIndex(i);}}>
  {icons.map((item,i)=><ToolbarButton {...item} key={item.name} tabIndex={i===index?0:-1}
   onMouseDown={e=>e.preventDefault()} onClick={()=>{setOpen('');item.onClick();}}/>)}
  {groups.map((g,i)=><button key={g.id} type="button" data-menu={g.id} tabIndex={i+icons.length===index?0:-1}
   aria-haspopup="menu" aria-expanded={g.id===open} onClick={()=>{
    last.current=false;setIndex(i+icons.length);setOpen(open===g.id?'':g.id);
   }}>{g.label} ▾</button>)}
  {active&&<div role="menu" aria-label={active.label}>
   {active.items.map(item=><button type="button" role="menuitem" tabIndex={-1} disabled={item.disabled}
    key={item.id} onClick={()=>run(item.run)}>{item.label}</button>)}
  </div>}
 </div>;
}
