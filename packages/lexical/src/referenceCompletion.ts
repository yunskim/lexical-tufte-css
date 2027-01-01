import {isHostReferenceKind,isSafeURL,NODE_SCHEMA} from '@lexical-tufte/document';
import {parseReferenceTrigger,ReferenceSelection,type Reference,type ReferenceProvider,type ReferenceQuery} from '@lexical-tufte/editor-ports';
import {$createLinkNode} from '@lexical/link';
import {
 $addUpdateTag,$createTextNode,$setSelection,createCommand,type RangeSelection,$getSelection,$isRangeSelection,$isTextNode,COMMAND_PRIORITY_CRITICAL,
 HISTORY_PUSH_TAG,KEY_DOWN_COMMAND,type LexicalEditor,
} from 'lexical';
import {canonicalBlockType} from './blockSerialization.js';
import {$createHostLinkNode,HostLinkNode} from './HostLinkNode.js';

export type ReferenceCompletionOptions={
 provider:ReferenceProvider;
 /** Return true after replacing the query with a block in the current update. */
 $insertAsset?:(reference:Reference,selection:RangeSelection)=>boolean;
 /** Portable documents use a validated public URL. Workspace documents store stable host IDs. */
 output?:'host-link'|'link';
 query?:Pick<ReferenceQuery,'context'|'mode'|'kinds'>;
};
const names={document:'Page',asset:'Asset',thread:'Thread',task:'Task',note:'Note',revision:'Revision',external:'External'};

export const OPEN_REFERENCE_COMMAND=createCommand<void>('OPEN_REFERENCE');

export function $canInsertReference(output:'link'|'host-link'='link'){
 const selection=$getSelection();
 if(!$isRangeSelection(selection)||!selection.isCollapsed())return false;
 const node=selection.anchor.getNode();
 if($isTextNode(node)&&(!node.isSimpleText()||node.hasFormat('code')))return false;
 const parent=$isTextNode(node)?node.getParent():node;
 if(!parent||!NODE_SCHEMA[canonicalBlockType(parent.getType())]?.children?.includes(output))return false;
 return ![node,...node.getParents()].some(n=>['link','host-link','code','tufte-code'].includes(n.getType()));
}

function $trigger(output:'link'|'host-link'){
 const selection=$getSelection();
 if(!$isRangeSelection(selection)||selection.anchor.type!=='text'||!$canInsertReference(output))return null;
 const node=selection.anchor.getNode();
 if(!$isTextNode(node))return null;
 const end=selection.anchor.offset;
 const content=node.getTextContent();
 const match=parseReferenceTrigger(content.slice(0,end));
 return match&&{...match,node,end,token:JSON.stringify([node.getKey(),end,content])};
}

/** One controller per editor. The caller owns the permission-filtered provider. */
export function registerReferenceCompletion(editor:LexicalEditor,{provider,output='host-link',query={},$insertAsset}:ReferenceCompletionOptions){
 if(output==='host-link'&&!editor.hasNodes([HostLinkNode]))throw Error('Register HostLinkNode before enabling references.');
 const picker=new ReferenceSelection(provider);
 return editor.registerRootListener(root=>{
  if(!root)return;
  const doc=root.ownerDocument,view=doc.defaultView!;
  const menu=doc.createElement('div'),list=doc.createElement('div'),status=doc.createElement('div');
  menu.className='tufte-reference-completion';
  menu.hidden=true;
  list.id='reference-'+editor.getKey();
  list.setAttribute('role','listbox');
  list.setAttribute('aria-label','Link suggestions');
  status.setAttribute('role','status');
  status.className='reference-status';
  menu.append(list,status);
  const dialog=doc.createElement('dialog');
  dialog.className='tufte-reference-dialog';
  dialog.setAttribute('aria-label','Insert reference');
  const heading=doc.createElement('strong');
  heading.textContent='Insert reference';
  const field=doc.createElement('input'),cancel=doc.createElement('button');
  field.type='search';
  field.setAttribute('aria-label','Search references');
  field.setAttribute('aria-controls',list.id);
  field.placeholder=query.kinds?.every(kind=>kind==='asset'||kind==='document')?'Search pages and assets':'Search pages, assets, tasks and threads';
  cancel.type='button';cancel.textContent='Close';
  dialog.append(heading,cancel,field);
  doc.body.append(menu,dialog);
  let savedCaret:RangeSelection|null=null;
  let requestId=0;
  const control=()=>savedCaret?field:root!;

  let token='',dismissed='',index=0,timer=0,composing=false,resolving=false;
  let items:Reference[]=[];
  const focused=()=>editor.isEditable()&&!editor.isComposing()&&!composing&&(savedCaret?dialog.open:root.contains(doc.activeElement));
  function close(){
   if(savedCaret){
    savedCaret=null;
    dialog.close();
    field.value='';
    field.removeAttribute('aria-activedescendant');
    doc.body.append(menu);
   }
   picker.cancel();
   view.clearTimeout(timer);
   token='';items=[];resolving=false;
   menu.hidden=true;list.replaceChildren();status.textContent='';
   if(root!.getAttribute('aria-controls')===list.id){
    root!.removeAttribute('aria-controls');
    root!.removeAttribute('aria-activedescendant');
   }
  }
  function position(){
   if(menu.hidden||savedCaret)return;
   const sel=doc.getSelection();
   if(!sel?.rangeCount||!root!.contains(sel.anchorNode))return close();
   const rect=sel.getRangeAt(0).getBoundingClientRect();
   const height=view.visualViewport?.height??view.innerHeight;
   const below=height-rect.bottom-12,above=rect.top-12;
   const up=below<Math.min(menu.scrollHeight,280)&&above>below;
   menu.style.maxHeight=Math.max(0,Math.min(280,up?above:below))+'px';
   menu.style.top=(up?rect.top-menu.offsetHeight-6:rect.bottom+6)+'px';
   menu.style.left=Math.max(8,Math.min(rect.left,view.innerWidth-menu.offsetWidth-8))+'px';
  }
  function select(next:number){
   index=(next+items.length)%items.length;
   Array.from(list.children).forEach((el,i)=>el.setAttribute('aria-selected',String(i===index)));
   const current=list.children[index] as HTMLElement;
   control().setAttribute('aria-activedescendant',current.id);
   const top=current.offsetTop;
   if(top<menu.scrollTop)menu.scrollTop=top;
   else if(top+current.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=top+current.offsetHeight-menu.clientHeight;
  }
  function message(text:string){
   items=[];list.replaceChildren();control().removeAttribute('aria-activedescendant');
   status.textContent=text;menu.hidden=false;position();
  }
  async function accept(item:Reference,linkOnly=false){
   if(resolving||!focused()||!items.includes(item))return;
   const saved=token;
   resolving=true;
   message('Checking link…');
   try{
    const ref=await picker.resolve(item);
    if(saved!==token||!focused())return;
    if(!ref||!isHostReferenceKind(ref.kind)||!ref.title?.trim()||
       (output==='link'&&!isSafeURL(ref.url,'link'))){
     message('Link unavailable. Edit the search or press Esc.');return;
    }
    const {namespace,kind,id,title,url}=ref;
    const caret=savedCaret;
    if(caret)close();
    editor.update(()=>{
     let insertion:RangeSelection;
     if(caret){
      insertion=caret.clone();
      $setSelection(insertion);
      if(!$canInsertReference(output))return;
     }else{
      const match=$trigger(output);
      if(!match||match.token!==saved||!focused())return;
      insertion=match.node.select(match.start,match.end);
     }
     $addUpdateTag(HISTORY_PUSH_TAG);
     if(kind==='asset'&&!linkOnly&&$insertAsset?.(ref,insertion))return;
     // A standalone local media link with a new-window target stays a link on publication.
     const separate=kind==='asset'&&linkOnly&&/\.(pdf|mp4|webm)$/.test(url??'');
     const link=output==='link'?$createLinkNode(url!,separate?{target:'_blank',rel:'noopener noreferrer'}:{}):$createHostLinkNode({namespace,kind,id});
     link.append($createTextNode(title));
     insertion.insertNodes([link]);
     // A default text selection would put the caret after the entire trailing sentence.
     link.selectNext(0,0);
    },{discrete:true});
    close();
    if(caret)editor.focus();
   }catch{if(saved===token)message('Could not check this link. Edit the search or press Esc.');}
   finally{if(saved===token)resolving=false;}
  }
  async function search(saved:string,params:ReferenceQuery){
   try{
    const page=await picker.search(params);
    if(!page||token!==saved||!focused())return;
    items=page.items.filter(item=>isHostReferenceKind(item.kind)&&(!params.kinds||params.kinds.includes(item.kind))).slice(0,8);
    if(!items.length)return message('No matches. Keep typing or press Esc.');
    for(const [i,item] of items.entries()){
     const row=doc.createElement('div'),label=doc.createElement('span'),type=doc.createElement('small');
     row.id=list.id+'-'+i;row.setAttribute('role','option');
     label.textContent=item.title;
     type.textContent=names[item.kind];
     row.append(label,type);
     row.onmousedown=e=>e.preventDefault();
     row.onclick=()=>void accept(item);
     list.append(row);
    }
    status.textContent='↑ ↓ Choose · Tab / Enter Insert'+
      ($insertAsset&&items.some(item=>item.kind==='asset')?' · Shift+Enter Link only':'')+' · Esc Cancel';
    menu.hidden=false;position();select(0);
   }catch{if(saved===token)message('Search unavailable. Edit the search or press Esc.');}
  }
  function sync(){
   if(savedCaret)return;
   const match=focused()?editor.getEditorState().read(()=>$trigger(output)):null;
   if(!match){dismissed='';if(token)close();return;}
   if(match.token===token||match.token===dismissed)return;
   close();dismissed='';
   const {kind,text}=match;
   if(kind&&query.kinds&&!query.kinds.includes(kind))return;
   token=match.token;
   root!.setAttribute('aria-controls',list.id);
   timer=view.setTimeout(()=>void search(match.token,{...query,text,kinds:kind?[kind]:query.kinds,limit:8}),120);
  }
  function dismiss(){
   const caret=savedCaret;
   dismissed=token;close();
   if(caret&&editor.isEditable()){
    editor.update(()=>$setSelection(caret.clone()),{discrete:true});
    editor.focus();
   }
  }
  function lookup(){
   picker.cancel();view.clearTimeout(timer);resolving=false;
   const match=parseReferenceTrigger('[['+field.value);
   const saved=token='dialog-'+(++requestId);
   if(!match||(match.kind&&query.kinds&&!query.kinds.includes(match.kind))){
    message('No matching references.');return;
   }
   message('Searching…');
   timer=view.setTimeout(()=>void search(saved,{...query,text:match.text,kinds:match.kind?[match.kind]:query.kinds,limit:8}),120);
  }
  const unregisterOpen=editor.registerCommand(OPEN_REFERENCE_COMMAND,()=>{
   const selection=$getSelection();
   if(!editor.isEditable()||editor.isComposing()||!$isRangeSelection(selection)||!$canInsertReference(output))return false;
   close();
   savedCaret=selection.clone();
   view.requestAnimationFrame(()=>{
    if(!savedCaret||!dialog.isConnected)return;
    dialog.append(menu);
    menu.removeAttribute('style');
    dialog.showModal();field.focus();lookup();
   });
   return true;
  },COMMAND_PRIORITY_CRITICAL);
  field.oninput=lookup;
  cancel.onclick=dismiss;
  dialog.oncancel=e=>{e.preventDefault();dismiss();};
  function handleKey(event:KeyboardEvent){
   if(!token||event.isComposing||event.keyCode===229||!focused()||event.altKey||event.metaKey||event.ctrlKey||(event.shiftKey&&(event.key!=='Enter'||!$insertAsset||items[index]?.kind!=='asset')))return false;
   if(event.key==='Escape'){dismiss();}
   else if(resolving&&(event.key==='Tab'||event.key==='Enter')){event.preventDefault();return true;}
   else if(!items.length)return false;
   else if(event.key==='ArrowDown'||event.key==='ArrowUp')select(index+(event.key==='ArrowDown'?1:-1));
   else if(event.key==='Tab'||event.key==='Enter')void accept(items[index],event.shiftKey);
   else return false;
   event.preventDefault();return true;
  }
  field.onkeydown=e=>{if(handleKey(e))e.stopPropagation();};
  const unregisterKey=editor.registerCommand(KEY_DOWN_COMMAND,handleKey,COMMAND_PRIORITY_CRITICAL);
  const removeUpdate=editor.registerUpdateListener(({dirtyElements,dirtyLeaves})=>{
   if(savedCaret&&(dirtyElements.size||dirtyLeaves.size))close();
   else sync();
  });
  const removeEditable=editor.registerEditableListener(close);
  const events=new AbortController();
  const opts={signal:events.signal};
  root.addEventListener('blur',()=>{if(!savedCaret)close();},opts);
  root.addEventListener('compositionstart',()=>{composing=true;close();},opts);
  root.addEventListener('compositionend',()=>{composing=false;queueMicrotask(sync);},opts);
  view.addEventListener('resize',position,opts);
  view.visualViewport?.addEventListener('resize',position,opts);
  doc.addEventListener('scroll',position,{...opts,capture:true});
  return ()=>{events.abort();removeUpdate();removeEditable();unregisterKey();unregisterOpen();close();menu.remove();dialog.remove();};
 });
}
