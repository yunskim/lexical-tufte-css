import type {TufteDocument} from '@lexical-tufte/document';
import {$createParagraphNode,$createTextNode,$getRoot,$isElementNode,$isParagraphNode,HISTORY_PUSH_TAG,type LexicalEditor} from 'lexical';
import {isImeKeyboardEvent} from './imeKeyboard.js';

export type InlineKind='ask'|'comment';
export type InlineDraft={text:string|null;line?:string;kind?:InlineKind|null;message?:string};

// Only two plain paragraphs are allowed. The second never enters the proposal.
export function readInline(doc:TufteDocument):InlineDraft {
 const sections=doc.lexicalState.root.children;
 const section=sections[0];
 if(sections.length!==1||section?.type!=='tufte-section'||doc.assets.length||
    !section.children.length||section.children.length>2)return {text:null};
 const lines:string[]=[];
 for(const p of section.children){
  if(p.type!=='paragraph'||p.format||p.indent||p.textFormat||p.textStyle||p.tufteClass)return {text:null};
  let text='';
  for(const n of p.children){
   if(n.type!=='text'||n.format||n.style||n.detail||(n.mode&&n.mode!=='normal'))return {text:null};
   text+=n.text;
  }
  if(/[\r\n\u2028\u2029]/u.test(text))return {text:null};
  lines.push(text);
 }
 const [text,line]=lines;
 if(line===undefined)return {text};
 const match=/^@(ai|메모|memo)(?:[ \t]+(.*))?$/iu.exec(line);
 return {text,line,kind:match?(match[1].toLowerCase()==='ai'?'ask':'comment'):null,message:match?.[2]?.trim()||''};
}

export function openInline(editor:LexicalEditor,prefix:'@AI'|'@메모'|'@memo'){
 if(!editor.isEditable()||editor.isComposing())return;
 editor.update(()=>{
  const section=$getRoot().getFirstChild();
  if(!$isElementNode(section)||section.getType()!=='tufte-section')return;
  if(section.getChildrenSize()===1)section.append($createParagraphNode());
  const last=section.getLastChild();
  if(section.getChildrenSize()!==2||!$isParagraphNode(last))return;
  if(!last.getTextContent())last.append($createTextNode(prefix+' '));
  last.selectEnd();
 },{tag:HISTORY_PUSH_TAG,discrete:true});
}

export function clearInline(editor:LexicalEditor,line:string){
 if(!editor.isEditable()||editor.isComposing())return;
 editor.update(()=>{
  const section=$getRoot().getFirstChild();
  if(!$isElementNode(section)||section.getType()!=='tufte-section'||section.getChildrenSize()!==2)return;
  const last=section.getLastChild();
  if($isParagraphNode(last)&&last.getTextContent()===line)last.remove();
 },{tag:HISTORY_PUSH_TAG,discrete:true});
}

export function inlineShortcut(event:KeyboardEvent,composing:boolean,begin:(kind:InlineKind)=>void){
 if(event.key!=='Enter'||!(event.ctrlKey||event.metaKey)||event.altKey)return;
 // Keep Lexical from splitting a paragraph while the IME commits a syllable.
 event.stopPropagation();
 if(isImeKeyboardEvent(event)||composing)return;
 event.preventDefault();
 if(!event.repeat)begin(event.shiftKey?'comment':'ask');
}
