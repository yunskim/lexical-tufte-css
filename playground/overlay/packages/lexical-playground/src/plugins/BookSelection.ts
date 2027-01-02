import {useLayoutEffect,useState} from 'react';
import {$getNodeByKey,$isTextNode,$getSelection,$getNearestNodeFromDOMNode,HISTORY_MERGE_TAG,$isRangeSelection,CLICK_COMMAND,COMMAND_PRIORITY_LOW,type LexicalEditor,type LexicalNode} from 'lexical';
import {FigureNode,InlineImageNode,NoteNode} from '@lexical-tufte/lexical';
import {tufteActions as actions} from './tufteActions';

const labels:Record<string,string>={
 'tufte-sidenote':actions.sidenote.title,'tufte-marginnote':actions.marginnote.title,
 'tufte-caption':actions.caption.title,'tufte-figure':actions.figure.title,
 table:actions.table.title,
};

export function useBookSelection(editor:LexicalEditor,enabled:boolean){
 const [label,setLabel]=useState('');
 useLayoutEffect(()=>{
  if(!enabled)return;
  const click=editor.registerCommand(CLICK_COMMAND,event=>{
   if(!editor.isEditable()||editor.isComposing()||!(event.target instanceof HTMLImageElement))return false;
   const image=$getNearestNodeFromDOMNode(event.target);
   if(!(image instanceof InlineImageNode)||!(image.getParent() instanceof FigureNode))return false;
   image.getParentOrThrow().select(0,0);
   return true;
  },COMMAND_PRIORITY_LOW);
  let prompt:string|undefined;
  const unsubscribe=editor.registerUpdateListener(({editorState,prevEditorState})=>{
   editorState.read(()=>{
    // Registering a global TextNode transform normalizes unrelated text on mount.
    if(prompt&&!editor.isComposing()){
     const id=prompt;
     const current=$getNodeByKey(id);
     if(!$isTextNode(current))prompt=undefined;
     else if(current.getTextContent()!=='새 노트'){
      prompt=undefined;
      const value=current.getTextContent();
      if(value.endsWith('새 노트')&&value.length>4)editor.update(()=>{
       const text=$getNodeByKey(id);
       if($isTextNode(text)&&text.getTextContent()===value)text.spliceText(value.length-4,4,'',false);
      },{tag:HISTORY_MERGE_TAG});
     }
    }
    const selection=$getSelection();
    let node:LexicalNode|null=$isRangeSelection(selection)?selection.anchor.getNode():selection?.getNodes()[0]??null;
    while(node&&!labels[node.getType()])node=node.getParent();
    setLabel(node?labels[node.getType()]:'');
    // Replace the editor's initial note prompt on the first keystroke.
    const key=node?.getKey();
    if(key && node instanceof NoteNode && node.getTextContent()==='새 노트' && $isRangeSelection(selection)
       && selection.isCollapsed() && !prevEditorState.read(()=>!!$getNodeByKey(key))){

     const text=node.getFirstChild();
     if($isTextNode(text))prompt=text.getKey();
    }
   });
  });
  return ()=>{click();unsubscribe();};
 },[editor,enabled]);
 return enabled?label:"";
}
