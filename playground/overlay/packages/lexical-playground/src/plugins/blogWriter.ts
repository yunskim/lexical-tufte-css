import {referenceScore,type Reference,type ReferenceProvider} from '@lexical-tufte/editor-ports';
import {registerReferenceCompletion} from '@lexical-tufte/lexical';
import {FigureCaptionSlots} from './FigureCaptionSlots';
import {$createLinkNode} from '@lexical/link';
import type {AssetRef,TufteDocument} from '@lexical-tufte/document';
import {$createFigureNode,$createImageQuiltNode,$createInlineImageNode,replaceEditorDocumentState,SectionNode} from '@lexical-tufte/lexical';
import {$isElementNode,$isTextNode,$createParagraphNode,$createTextNode,$getNodeByKey,$getRoot,$getSelection,$isRangeSelection,HISTORY_PUSH_TAG,type LexicalEditor} from 'lexical';
import {sameDocument,snapshotPlaygroundDocument} from './tufteDocumentIO';
import {playgroundEditorState} from './tufteSampleState';

export const staticDemo=location.pathname.startsWith('/lexical-tufte-css/');
export const embeddedBlog = location.pathname==='/admin/writer/' && window.parent!==window;
// Static examples point to real public pages. No queries leave the playground.
const project='https://github.com/yunskim/lexical-tufte-css';
const samples:Reference[]=[
 {kind:'document',title:'Tufte CSS',url:'https://edwardtufte.github.io/tufte-css/'},
 {kind:'document',title:'Installation guide',url:project+'/blob/main/docs/INSTALL.md'},
 {kind:'document',title:'Editor customization',url:project+'/blob/main/docs/CUSTOMIZE.md'},
 {kind:'asset',title:'Editor icon',url:'https://yunskim.github.io/lexical-tufte-css/lexical-tufte-css.svg'},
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

type Writer = {
  references:(provider:ReferenceProvider)=>void;
  open:(value:TufteDocument,changed:(value?:TufteDocument,error?:string)=>void)=>void;
  link:(url:string,label:string)=>void;
  insert:(asset:AssetRef,alt:string,credit?:{title:string;author:string;source:string;license:string;licenseUrl:string},quilt?:{width:number;height:number},description?:string)=>void;
  lock:(locked:boolean)=>void;
};

export function connectBlog(editor:LexicalEditor,metadata:{current:TufteDocument}){
  if(!embeddedBlog)return registerReferenceCompletion(editor,{provider:demoProvider,output:'link'});
  let removeReferences:(()=>void)|undefined;
  const host=window as Window & {blogWriter?:Writer};
  let notify:Parameters<Writer['open']>[1]|undefined;
  let slots=new FigureCaptionSlots();
  let target:string|undefined;
  let caret:{key:string;offset:number}|undefined;
  editor.setEditable(false);
  const remove=editor.registerUpdateListener(({editorState,dirtyElements,dirtyLeaves})=>{
    if(!notify)return;
    editorState.read(()=>{
      const selection=$getSelection();
      if(!$isRangeSelection(selection))return;
      let block=selection.anchor.getNode();
      caret=selection.isCollapsed()&&$isTextNode(block)&&block.getParent()?.getType()==='paragraph'
        ?{key:block.getKey(),offset:selection.anchor.offset}:undefined;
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
  host.blogWriter={
    references(provider){
      removeReferences?.();
      removeReferences=registerReferenceCompletion(editor,{provider,output:'link',query:{kinds:['document','asset']}});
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
      target=undefined;caret=undefined;
      replaceEditorDocumentState(editor,state);
      notify=changed;
      editor.setEditable(true);
    },
    lock(locked){editor.setEditable(!locked);},
    link(url,title){
      if(!notify||!editor.isEditable()||editor.isComposing())throw Error('Finish editing before linking.');
      editor.update(()=>{
        const point=caret&&$getNodeByKey(caret.key);
        const link=$createLinkNode(url).append($createTextNode(title));
        const block=target?$getNodeByKey(target):null;
        const section=$getRoot().getChildren().reverse().find(node=>node instanceof SectionNode);
        if(caret&&$isTextNode(point)&&point.getParent()?.getType()==='paragraph'){
          point.select(caret.offset,caret.offset).insertNodes([link]);
        }else if($isElementNode(block)&&block.getType()==='paragraph'&&block.isEmpty()){
          block.selectEnd().insertNodes([link]);
        }else if(section){
          const p=$createParagraphNode().append(link);
          if(block?.getParent() instanceof SectionNode)block.insertAfter(p);
          else section.append(p);
        }
        link.selectNext();
      },{tag:HISTORY_PUSH_TAG,discrete:true});
      queueMicrotask(()=>editor.focus());
    },
    insert(asset,alt,credit,quilt,description=alt){
      if(!notify||!editor.isEditable()||editor.isComposing())throw Error('Finish editing before inserting an asset.');
      const {id,src,mimeType,sha256,byteLength}=asset;
      editor.update(()=>{
        const block=target?$getNodeByKey(target):null;
        const section=$getRoot().getChildren().reverse().find(node=>node instanceof SectionNode);
        if(!section)throw Error('Choose a section in the post.');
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
          slots.$beforeCredit(caption);
          caption.append(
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
      },{tag:HISTORY_PUSH_TAG,discrete:true});
    },
  };
  window.dispatchEvent(new Event('blog-ready'));
  return ()=>{removeReferences?.();remove();delete host.blogWriter;};
}
