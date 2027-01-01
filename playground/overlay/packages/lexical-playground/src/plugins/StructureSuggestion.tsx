import {autoUpdate,offset,shift,useFloating} from '@floating-ui/react';
import {SectionNode,$createTufteHeadingNode} from '@lexical-tufte/lexical';
import {HeadingNode} from '@lexical/rich-text';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {
  $addUpdateTag,$getRoot,$getSelection,$isRangeSelection,$isParagraphNode,
  COMMAND_PRIORITY_CRITICAL,HISTORY_PUSH_TAG,KEY_ENTER_COMMAND,KEY_ESCAPE_COMMAND,mergeRegister,
} from 'lexical';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {DocumentHeadingNode,$createDocumentHeadingNode} from '../nodes/DocumentHeadingNode';
import {tufteActions} from './tufteActions';

// Only suggest in a vacant slot. Never add a placeholder node to the document.
function $candidate(){
  const selection=$getSelection();
  if(!$isRangeSelection(selection)||!selection.isCollapsed())return;
  const line=selection.anchor.getNode();
  if(!$isParagraphNode(line)||!line.isEmpty())return;
  const section=line.getParent();
  if(!(section instanceof SectionNode)||!section.getParent()?.is($getRoot()))return;
  const children=$getRoot().getChildren();
  const title=children[0];
  if(!(title instanceof DocumentHeadingNode)||title.getKind()!=='title'||!title.getTextContent().trim())return;
  const sections=children.filter((n):n is SectionNode=>n instanceof SectionNode);
  const first=section.getFirstChild()?.is(line);
  if(first&&sections[0]===section&&!children.some(n=>n instanceof DocumentHeadingNode&&n.getKind()==='subtitle'))
    return {kind:'subtitle' as const,line,title};
  const blocks=section.getChildren();
  const headings=blocks.filter((n):n is HeadingNode=>n instanceof HeadingNode);
  if(first&&!headings.length&&sections.some(other=>other.getChildren().some(n=>n instanceof HeadingNode&&n.getTag()==='h2')))
    return {kind:'h2' as const,line,title};
  // Continue a repeated subsection pattern at the end of a section.
  if(section.getLastChild()?.is(line)&&line.getPreviousSibling()?.getTextContent().trim()&&
    !(line.getPreviousSibling() instanceof HeadingNode)&&headings[0]?.getTag()==='h2'&&
    headings.at(-1)?.getTag()==='h3')
    return {kind:'h3' as const,line,title};
}

function $accept(key:string){
  const slot=$candidate();
  if(!slot||key!==slot.line.getKey()+slot.kind)return false;
  $addUpdateTag(HISTORY_PUSH_TAG);
  if(slot.kind==='subtitle'){
    const subtitle=$createDocumentHeadingNode('subtitle');
    slot.title.insertAfter(subtitle);
    subtitle.selectStart();
  }else{
    const heading=$createTufteHeadingNode(slot.kind);
    slot.line.replace(heading);
    heading.selectStart();
  }
  return true;
}

export function StructureSuggestion(){
  const [editor]=useLexicalComposerContext();
  const [hint,setHint]=useState<{key:string;label:string;anchor:HTMLElement}>();
  const {refs,floatingStyles}=useFloating({
    placement:'bottom-start',whileElementsMounted:autoUpdate,
    middleware:[offset(({rects})=>({mainAxis:-(rects.reference.height+rects.floating.height)/2,crossAxis:12})),shift({padding:8})],
  });
  useEffect(()=>refs.setReference(hint?.anchor??null),[hint,refs]);
  useEffect(()=>editor.registerUpdateListener(({editorState})=>{
    const slot=editorState.read($candidate);
    const anchor=slot&&editor.getElementByKey(slot.line.getKey());
    if(!slot||!anchor||editor.isComposing()||!editor.isEditable()){setHint(undefined);return;}
    const key=slot.line.getKey()+slot.kind;
    setHint(old=>old?.key===key?old:{key,label:tufteActions[slot.kind].title,anchor});
  }),[editor]);
  useEffect(()=>{
    if(!hint)return;
    return mergeRegister(
      editor.registerCommand(KEY_ESCAPE_COMMAND,()=>{setHint(undefined);return true;},COMMAND_PRIORITY_CRITICAL),
      editor.registerCommand(KEY_ENTER_COMMAND,event=>{
        if(!event?.altKey||event.shiftKey||event.ctrlKey||event.metaKey||event.isComposing||
          event.keyCode===229||editor.isComposing()||!editor.isEditable()||!$accept(hint.key))return false;
        event.preventDefault();return true;
      },COMMAND_PRIORITY_CRITICAL),
    );
  },[editor,hint]);
  if(!hint)return null;
  return createPortal(
    <button type="button" className="tufte-structure-suggestion" ref={refs.setFloating} style={floatingStyles}
      aria-keyshortcuts="Alt+Enter" onMouseDown={event=>event.preventDefault()}
      onClick={()=>{if(editor.isEditable()&&!editor.isComposing())editor.update(()=>{$accept(hint.key);});}}>
      + {hint.label} <span aria-hidden="true">Alt ↵</span>
    </button>,document.body);
}
