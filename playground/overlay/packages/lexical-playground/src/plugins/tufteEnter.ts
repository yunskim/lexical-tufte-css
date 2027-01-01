import {
  $addUpdateTag,$createParagraphNode,$getSelection,$isElementNode,$isRangeSelection,
  $isNodeSelection,COMMAND_PRIORITY_CRITICAL,HISTORY_PUSH_TAG,INSERT_PARAGRAPH_COMMAND,
  KEY_ENTER_COMMAND,mergeRegister,type LexicalEditor,type LexicalNode,
} from 'lexical';
import {canonicalBlockType,NoteNode} from '@lexical-tufte/lexical';
import {DocumentHeadingNode} from '../nodes/DocumentHeadingNode';

function afterBlock(node:LexicalNode){
  let block=node;
  while(block.getParent()&&!['tufte-section','tufte-fullwidth'].includes(block.getParentOrThrow().getType()))
    block=block.getParentOrThrow();
  if(!block.getParent())return false;
  $addUpdateTag(HISTORY_PUSH_TAG);
  const next=$createParagraphNode();
  block.insertAfter(next);
  next.selectStart();
  return true;
}

// Only intercept contexts where a default sibling paragraph would violate
// the document schema or Lexical has no split operation for a custom node.
export function registerTufteEnter(editor:LexicalEditor){
  function handle(){
    if(!editor.isEditable()||editor.isComposing())return false;
    const selection=$getSelection();
    if($isNodeSelection(selection)){
      const nodes=selection.getNodes();
      if(nodes.length===1&&['horizontalrule','tufte-embed','tufte-inline-image','tufte-imagequilt'].includes(nodes[0].getType()))
        return afterBlock(nodes[0]);
      return false;
    }
    if(!$isRangeSelection(selection))return false;
    const anchor=selection.anchor.getNode();
    if(!selection.isCollapsed()){
      // Accept the preselected caption without deleting it or the credit below.
      const parent=anchor.getParent();
      if(parent?.getType()==='tufte-caption'&&anchor.is(parent.getFirstChild())&&
        anchor.is(selection.focus.getNode())&&selection.anchor.offset===0&&
        selection.focus.offset===anchor.getTextContentSize())return afterBlock(parent);
      return false;
    }
    const path=[anchor,...anchor.getParents()];
    const heading=path.find(n=>n instanceof DocumentHeadingNode);
    if(heading instanceof DocumentHeadingNode){
      const atEnd=anchor.is(heading)
        ? selection.anchor.offset===heading.getChildrenSize()
        : anchor.is(heading.getLastDescendant())&&selection.anchor.offset===anchor.getTextContentSize();
      if(atEnd&&heading.getKind()==='title'){
        const next=heading.getNextSibling();
        if(next instanceof DocumentHeadingNode&&next.getKind()==='subtitle'){
          next.selectEnd();
          return true;
        }
      }
      if(atEnd&&heading.getKind()==='subtitle'&&!heading.getTextContent().trim()){
        $addUpdateTag(HISTORY_PUSH_TAG);
        heading.insertNewAfter().selectStart();
        heading.remove();
        return true;
      }
      if(selection.anchor.offset===0&&(anchor.is(heading)||anchor.is(heading.getFirstDescendant()))){
        heading.insertNewAfter().selectStart();
        return true;
      }
      return false;
    }
    const note=path.find(n=>n instanceof NoteNode);
    if(note&&note.getParent()?.getType()!=='tufte-figure')return false;
    for(const node of path){
      const type=canonicalBlockType(node.getType());
      if(type==='tufte-code'){
        selection.insertLineBreak();
        return true;
      }
      if(type==='tufte-term'){
        const definition=node.getNextSiblings().find(n=>n.getType()==='tufte-definition');
        if($isElementNode(definition)){definition.selectStart();return true;}
      }
      if(type==='tufte-attribution'||type==='tufte-section-footer'||type==='tufte-caption'||
        type==='tufte-figure'||(type==='quote'&&node.getParent()?.getType()==='tufte-epigraph')){
        return afterBlock(node);
      }
      if(type==='paragraph')return false;
    }
    return false;
  }
  return mergeRegister(
    editor.registerCommand(INSERT_PARAGRAPH_COMMAND,handle,COMMAND_PRIORITY_CRITICAL),
    editor.registerCommand(KEY_ENTER_COMMAND,event=>{
      if(event?.isComposing||event?.keyCode===229||event?.key==='Process'||event?.shiftKey||
        event?.altKey||event?.ctrlKey||event?.metaKey)return false;
      if(!handle())return false;
      event?.preventDefault();
      return true;
    },COMMAND_PRIORITY_CRITICAL),
  );
}
