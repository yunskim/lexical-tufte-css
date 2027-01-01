import {isHostReferenceKind,isSafeURL,NODE_SCHEMA} from '@lexical-tufte/document';
import {parseReferenceTrigger,ReferenceSelection,type Reference,type ReferenceProvider,type ReferenceQuery} from '@lexical-tufte/editor-ports';
import {$createLinkNode} from '@lexical/link';
import {
 $addUpdateTag,$createTextNode,$getSelection,$isRangeSelection,$isTextNode,COMMAND_PRIORITY_CRITICAL,
 HISTORY_PUSH_TAG,KEY_DOWN_COMMAND,type LexicalEditor,
} from 'lexical';
import {canonicalBlockType} from './blockSerialization.js';
import {$createHostLinkNode,HostLinkNode} from './HostLinkNode.js';

export type ReferenceCompletionOptions={
 provider:ReferenceProvider;
 /** Portable documents use a validated public URL. Workspace documents store stable host IDs. */
 output?:'host-link'|'link';
 query?:Pick<ReferenceQuery,'context'|'mode'|'kinds'>;
};
const names={document:'Page',asset:'Asset',thread:'Thread',task:'Task',note:'Note',revision:'Revision',external:'External'};

function $trigger(output:'link'|'host-link'){
 const selection=$getSelection();
 if(!$isRangeSelection(selection)||!selection.isCollapsed()||selection.anchor.type!=='text')return null;
 const node=selection.anchor.getNode();
 if(!$isTextNode(node)||!node.isSimpleText()||node.hasFormat('code'))return null;
 const parent=node.getParent();
 if(!parent||!NODE_SCHEMA[canonicalBlockType(parent.getType())]?.children?.includes(output))return null;
 for(const ancestor of node.getParents())if(['link','host-link','code','tufte-code'].includes(ancestor.getType()))return null;
 const end=selection.anchor.offset;
 const content=node.getTextContent();
 const match=parseReferenceTrigger(content.slice(0,end));
 return match&&{...match,node,end,token:JSON.stringify([node.getKey(),end,content])};
}

/** One controller per editor. The caller owns the permission-filtered provider. */
export function registerReferenceCompletion(editor:LexicalEditor,{provider,output='host-link',query={}}:ReferenceCompletionOptions){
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
  doc.body.append(menu);
  let token='',dismissed='',index=0,timer=0,composing=false,resolving=false;
  let items:Reference[]=[];
  const focused=()=>editor.isEditable()&&!editor.isComposing()&&!composing&&root.contains(doc.activeElement);
  function close(){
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
   if(menu.hidden)return;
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
   root!.setAttribute('aria-activedescendant',current.id);
   const top=current.offsetTop;
   if(top<menu.scrollTop)menu.scrollTop=top;
   else if(top+current.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=top+current.offsetHeight-menu.clientHeight;
  }
  function message(text:string){
   items=[];list.replaceChildren();root!.removeAttribute('aria-activedescendant');
   status.textContent=text;menu.hidden=false;position();
  }
  async function accept(item:Reference){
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
    editor.update(()=>{
     const match=$trigger(output);
     if(!match||match.token!==saved||!focused())return;
     const link=output==='link'?$createLinkNode(url!):$createHostLinkNode({namespace,kind,id});
     link.append($createTextNode(title));
     $addUpdateTag(HISTORY_PUSH_TAG);
     match.node.select(match.start,match.end).insertNodes([link]);
     // A default text selection would put the caret after the entire trailing sentence.
     link.selectNext(0,0);
    },{discrete:true});
    close();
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
    status.textContent='↑ ↓ Choose · Tab Insert · Esc Cancel';
    menu.hidden=false;position();select(0);
   }catch{if(saved===token)message('Search unavailable. Edit the search or press Esc.');}
  }
  function sync(){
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
  const unregisterKey=editor.registerCommand(KEY_DOWN_COMMAND,event=>{
   if(!token||event.isComposing||event.keyCode===229||!focused()||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return false;
   if(event.key==='Escape'){dismissed=token;close();}
   else if(resolving&&(event.key==='Tab'||event.key==='Enter')){event.preventDefault();return true;}
   else if(!items.length)return false;
   else if(event.key==='ArrowDown'||event.key==='ArrowUp')select(index+(event.key==='ArrowDown'?1:-1));
   else if(event.key==='Tab'||event.key==='Enter')void accept(items[index]);
   else return false;
   event.preventDefault();return true;
  },COMMAND_PRIORITY_CRITICAL);
  const removeUpdate=editor.registerUpdateListener(sync);
  const removeEditable=editor.registerEditableListener(close);
  const events=new AbortController();
  const opts={signal:events.signal};
  root.addEventListener('blur',close,opts);
  root.addEventListener('compositionstart',()=>{composing=true;close();},opts);
  root.addEventListener('compositionend',()=>{composing=false;queueMicrotask(sync);},opts);
  view.addEventListener('resize',position,opts);
  view.visualViewport?.addEventListener('resize',position,opts);
  doc.addEventListener('scroll',position,{...opts,capture:true});
  return ()=>{events.abort();removeUpdate();removeEditable();unregisterKey();close();menu.remove();};
 });
}
