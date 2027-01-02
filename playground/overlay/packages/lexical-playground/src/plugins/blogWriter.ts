import {pluginsFor} from './pluginMenus';
import {defaultAssetCaption,referenceScore,type Reference,type ReferenceProvider} from '@lexical-tufte/editor-ports';
import {isManagedVideo} from '@lexical-tufte/document';
import {$createVideoNode,registerReferenceCompletion} from '@lexical-tufte/lexical';
import {FigureCaptionSlots} from './FigureCaptionSlots';
import {$isLinkNode,$createLinkNode} from '@lexical/link';
import type {AssetRef,TufteDocument} from '@lexical-tufte/document';
import {$createMarginnoteNode,$createFigureNode,$createImageQuiltNode,$createInlineImageNode,replaceEditorDocumentState,SectionNode} from '@lexical-tufte/lexical';
import {setDOMUnmanaged,$isParagraphNode,$createParagraphNode,$createTextNode,$getNodeByKey,$getRoot,$getSelection,$isRangeSelection,HISTORY_PUSH_TAG,type LexicalEditor,type LexicalNode,type RangeSelection} from 'lexical';
import {sameDocument,snapshotPlaygroundDocument} from './tufteDocumentIO';
import {playgroundEditorState} from './tufteSampleState';

export const staticDemo=location.pathname.startsWith('/lexical-tufte-css/');
const standalone=document.documentElement.hasAttribute('data-tufte-embed');
export const embeddedBlog = (standalone||location.pathname==='/admin/writer/') && window.parent!==window;
// Static examples point to real public pages. No queries leave the playground.
const project='https://github.com/yunskim/lexical-tufte-css';
const chart='/lexical-tufte-css/tour/sample/assets/622684ba83150542d4f5c6182e90a02b3aab6fa5e5421de3b304173949665d0d.png';
const samples:Reference[]=[
 {kind:'document',title:'Tufte CSS',url:'https://edwardtufte.github.io/tufte-css/'},
 {kind:'document',title:'Installation guide',url:project+'/blob/main/docs/INSTALL.md'},
 {kind:'document',title:'Editor customization',url:project+'/blob/main/docs/CUSTOMIZE.md'},
 {kind:'asset',title:'Editor icon',url:'/lexical-tufte-css/lexical-tufte-css.svg',asset:{id:'sample-icon',src:'/lexical-tufte-css/lexical-tufte-css.svg',mimeType:'image/svg+xml'}},
 {kind:'document',title:'Five mornings of rain',url:'/lexical-tufte-css/tour/sample/posts/figures/'},
 {kind:'asset',title:'Five mornings of rain',url:chart,asset:{id:'sample-rain',src:chart,mimeType:'image/png',alt:'Rainfall over five mornings in millimeters: 2, 5, 3, 9 and 6.'}},
 {kind:'task',title:'Verify editor accessibility',url:project+'/issues/7'},
 {kind:'thread',title:'Full page baseline discussion',url:project+'/pull/11'},
].map((item,i)=>({...item,kind:item.kind as Reference['kind'],namespace:'example',id:String(i)}));
const demoProvider:ReferenceProvider={
 async search({text,kinds}){
  const items=samples.filter(item=>!kinds||kinds.includes(item.kind))
    .map(item=>({...item,score:referenceScore(text,item.title)}))
    .filter(item=>Number.isFinite(item.score)).sort((a,b)=>a.score-b.score);
  return {items,nextCursor:null};
 },
 async resolve(ref){return samples.find(item=>item.id===ref.id&&item.kind===ref.kind&&item.namespace===ref.namespace)??null;},
 async backlinks(){return {items:[],nextCursor:null};},
};

// Keep the stored document portable. Only the blog serves these managed URLs.
function $syncMedia(editor:LexicalEditor,block:LexicalNode){
  if(!$isParagraphNode(block))return;
  const el=editor.getElementByKey(block.getKey());
  if(!el)return;
  const link=block.getFirstChild();
  const url=block.getChildrenSize()===1&&$isLinkNode(link)&&link.getTarget()!=='_blank'?link.getURL():'';
  const existing=el.querySelector<HTMLElement>(':scope > .blog-media');
  if(!/^\/assets\/[a-f0-9]{64}\.(pdf|mp4|webm)$/.test(url)){
    existing?.remove();
    return;
  }
  const label=link!.getTextContent();
  if(existing?.dataset.src===url){
    existing.firstElementChild?.setAttribute('title',label);
    return;
  }
  existing?.remove();
  const preview=document.createElement('span');
  preview.className='blog-media';
  preview.contentEditable='false';
  preview.dataset.src=url;
  setDOMUnmanaged(preview,{captureSelection:true});
  if(url.endsWith('.pdf')){
    const frame=document.createElement('iframe');
    frame.src=url;
    frame.title=label||'PDF';
    frame.loading='lazy';
    const download=document.createElement('a');
    download.href=url;
    download.download='';
    download.textContent='Download PDF';
    preview.append(frame,download);
  }else{
    const video=document.createElement('video');
    video.controls=true;
    video.playsInline=true;
    video.preload='metadata';
    video.title=label||'Video';
    video.src=url;
    preview.append(video);
  }
  el.append(preview);
}

type Writer = {
  registerPlugin:ReturnType<typeof pluginsFor>['register'];
  references:(provider:ReferenceProvider)=>void;
  open:(value:TufteDocument,changed:(value?:TufteDocument,error?:string)=>void)=>void;
  insert:(asset:AssetRef,alt:string,credit?:{title:string;author:string;source:string;license:string;licenseUrl:string},quilt?:{width:number;height:number},description?:string)=>void;
  lock:(locked:boolean)=>void;
};

export function connectBlog(editor:LexicalEditor,metadata:{current:TufteDocument}){
  let removeReferences:(()=>void)|undefined;
  const host=window as Window & {blogWriter?:Writer};
  let notify:Parameters<Writer['open']>[1]|undefined;
  let slots=new FigureCaptionSlots();
  let target:string|undefined;
  function $insertBlock(block:LexicalNode|null,...[asset,alt,credit,quilt,description=alt]:Parameters<Writer['insert']>){
    const {id,src,mimeType,sha256,byteLength}=asset;
    const section=$getRoot().getChildren().reverse().find(node=>node instanceof SectionNode);
    if(!section)throw Error('Choose a section in the post.');
    if(mimeType?.startsWith('video/')&&isManagedVideo(src)){
      const video=asset as AssetRef & {title?:string;caption?:string;duration?:number;poster?:string};
      const title=video.title?.trim()||alt.trim()||'Video';
      const caption=video.caption?.trim()||description.trim();
      const node=$createVideoNode({type:'tufte-video',version:1,src,title,
        linkLabel:metadata.current.locale.startsWith('ko')?'영상 파일 열기':'Open video',
        ...(caption&&caption!==title?{caption}:{}),
        ...(asset.width&&asset.height?{width:asset.width,height:asset.height}:{}),
        ...(video.poster?{poster:video.poster}:{}),...(video.duration?{duration:video.duration}:{})});
      if(block?.getParent() instanceof SectionNode)block.insertAfter(node);
      else section.append(node);
      return;
    }
    if(!mimeType?.startsWith('image/')){
      const label=$createTextNode(alt);
      const paragraph=$createParagraphNode().append($createLinkNode(src).append(label));
      if(block?.getParent() instanceof SectionNode)block.insertAfter(paragraph);
      else section.append(paragraph);
      label.select(0,alt.length);
      queueMicrotask(()=>{if(editor.isEditable())editor.focus();});
      return;
    }
    if(!metadata.current.assets.some(item=>item.id===id))
      metadata.current.assets.push({id,src,mimeType,sha256,byteLength});
    const figure=$createFigureNode('body').append(
      quilt?$createImageQuiltNode(src,alt,id,quilt.width,quilt.height):$createInlineImageNode(src,alt,id),
    );
    const caption=slots.$add(figure);
    if(credit){
      const link=(url:string,text:string)=>$createLinkNode(url).append($createTextNode(text));
      const note=$createMarginnoteNode('credit-'+crypto.randomUUID());
      figure.splice(0,0,[note]);
      note.append(
        $createTextNode(credit.author+' · '),link(credit.source,credit.title+' (Wikimedia Commons)'),
        $createTextNode(' · '),link(credit.licenseUrl,credit.license),
      );
    }
    const initial=$createTextNode(description);
    caption.splice(0,0,[initial]);
    if(block?.getParent() instanceof SectionNode)block.insertAfter(figure);
    else section.append(figure);
    initial.select(0,description.length);
    // The parent dialog returns focus to its trigger as it closes.
    queueMicrotask(()=>{
      const element=editor.getElementByKey(caption.getKey());
      if(element&&editor.isEditable()){
        editor.focus();
        element.scrollIntoView({block:'nearest'});
      }
    });
  }

  function $insertAsset(ref:Reference,selection:RangeSelection){
    const asset=ref.asset;
    if(!asset||asset.src!==ref.url||!editor.isEditable())return false;
    let block=selection.anchor.getNode();
    while(block.getParent()&&!(block.getParent() instanceof SectionNode))block=block.getParentOrThrow();
    if(!(block.getParent() instanceof SectionNode))return false;
    const alt=asset.mimeType.startsWith('image/')?asset.alt?.trim()||ref.title:ref.title;
    const description=defaultAssetCaption({title:ref.title,caption:asset.caption,alt});
    selection.removeText();
    const empty=$isParagraphNode(block)&&block.getChildrenSize()===0;
    $insertBlock(block,asset,alt,asset.credit,undefined,description);
    if(empty)block.remove();
    return true;
  }
  if(!embeddedBlog)return registerReferenceCompletion(editor,{provider:demoProvider,output:'link',$insertAsset});
  editor.setEditable(false);
  const remove=editor.registerUpdateListener(({editorState,dirtyElements,dirtyLeaves})=>{
    if(!standalone&&dirtyElements.size)editorState.read(()=>{
      for(const key of dirtyElements.keys()){
        const node=$getNodeByKey(key);
        if(node)$syncMedia(editor,node);
      }
    });
    if(!notify)return;
    editorState.read(()=>{
      const selection=$getSelection();
      if(!$isRangeSelection(selection))return;
      let block=selection.anchor.getNode();
      while(block.getParent()&&!(block.getParent() instanceof SectionNode))block=block.getParentOrThrow();
      target=block.getParent() instanceof SectionNode?block.getKey():undefined;
    });
    if(!dirtyElements.size&&!dirtyLeaves.size)return;
    try{
      const doc=snapshotPlaygroundDocument(editorState,metadata.current);
      notify(slots.clean(editorState,doc));
    }
    catch(error){notify(undefined,String(error));}
  });
  const plugins=pluginsFor(editor);
  host.blogWriter={
    registerPlugin:plugins.register,
    references(provider){
      removeReferences?.();
      removeReferences=registerReferenceCompletion(editor,{provider,output:'link',$insertAsset,query:standalone?{}:{kinds:['document','asset']}});
    },
    open(value,changed){
      const doc=structuredClone(value);
      const next=new FigureCaptionSlots();
      const state=editor.parseEditorState(playgroundEditorState(doc),()=>{
        next.$prepare(url=>url.startsWith('https://commons.wikimedia.org/?curid='));
      });
      if(!sameDocument(doc,next.clean(state,snapshotPlaygroundDocument(state,doc))))
        throw Error('Cannot open this post without changing its content.');
      notify=undefined;
      slots=next;
      metadata.current=doc;
      target=undefined;
      replaceEditorDocumentState(editor,state);
      notify=changed;
      editor.setEditable(true);
    },
    lock(locked){editor.setEditable(!locked);},
    insert(asset,alt,credit,quilt,description=alt){
      if(!notify||!editor.isEditable()||editor.isComposing())throw Error('Finish editing before inserting an asset.');
      editor.update(()=>{
        $insertBlock(target?$getNodeByKey(target):null,asset,alt,credit,quilt,description);
      },{tag:HISTORY_PUSH_TAG,discrete:true});
    },
  };
  window.dispatchEvent(new Event('blog-ready'));
  return ()=>{plugins.clear();removeReferences?.();remove();delete host.blogWriter;};
}
