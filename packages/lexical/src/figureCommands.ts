import {canonicalBlockType} from './blockSerialization.js';
import {RootNode,$getRoot,$createParagraphNode,$addUpdateTag,$createTextNode,$getNodeByKey,$getSelection,$isParagraphNode,$isRangeSelection,$isNodeSelection,createCommand,COMMAND_PRIORITY_EDITOR,HISTORY_PUSH_TAG,type LexicalCommand,type LexicalEditor,type LexicalNode,type NodeKey} from 'lexical';
import {NODE_SCHEMA,isSafeURL,isIdentifier,type Diagnostic} from '@lexical-tufte/document';
import {$createSectionNode,SectionNode,FigureNode,CaptionNode,$createFigureNode,$createCaptionNode,type FigureWidth} from './LayoutNodes.js';
import {InlineImageNode,$createInlineImageNode} from './InlineImageNode.js';
import {MarginnoteNode,$createMarginnoteNode} from './MarginnoteNode.js';
import {$collectNoteIds} from './clipboardNotes.js';
import {$getContainingNote} from './noteOperations.js';

export type InsertTufteFigure={src:string;alt:string;assetId?:string;imageWidth?:number;imageHeight?:number;width?:FigureWidth;caption?:string};
export const INSERT_TUFTE_FIGURE_COMMAND:LexicalCommand<InsertTufteFigure>=createCommand('INSERT_TUFTE_FIGURE');
export const SET_TUFTE_FIGURE_WIDTH_COMMAND:LexicalCommand<FigureWidth>=createCommand('SET_TUFTE_FIGURE_WIDTH');
export const MOVE_TUFTE_FIGURE_IMAGE_COMMAND=createCommand<{
 key:NodeKey; destination:'margin'|'body';
}>('MOVE_TUFTE_FIGURE_IMAGE');

export function $canMoveTufteFigureImage(node:LexicalNode,destination:'margin'|'body'):boolean{
 if(destination==='margin'&&node instanceof FigureNode){
  const parent=node.getParent();
  const previous=node.getPreviousSibling();
  return parent instanceof SectionNode&&parent.getParent()?.getType()==='root'&&
   $isParagraphNode(previous)&&node.getChildrenSize()===1&&
   node.getFirstChild() instanceof InlineImageNode&&
   !node.getFormatType()&&!node.getDirection()&&!node.getIndent();
 }
 if(destination==='body'&&node instanceof MarginnoteNode){
  const parent=node.getParent();
  const section=parent?.getParent();
  return $isParagraphNode(parent)&&section instanceof SectionNode&&section.getParent()?.getType()==='root'&&
   node.getChildrenSize()===1&&node.getFirstChild() instanceof InlineImageNode&&
   !node.getFormatType()&&!node.getDirection()&&!node.getIndent();
 }
 return false;
}

export type InsertFigureMarginNote={noteId:string;text:string};
export const INSERT_TUFTE_FIGURE_MARGINNOTE_COMMAND:LexicalCommand<InsertFigureMarginNote>=createCommand('INSERT_TUFTE_FIGURE_MARGINNOTE');
export const REMOVE_TUFTE_FIGURE_MARGINNOTE_COMMAND:LexicalCommand<string>=createCommand('REMOVE_TUFTE_FIGURE_MARGINNOTE');
export type UpdateFigureMarginNote={noteId:string;text:string};
export const UPDATE_TUFTE_FIGURE_MARGINNOTE_COMMAND:LexicalCommand<UpdateFigureMarginNote>=createCommand('UPDATE_TUFTE_FIGURE_MARGINNOTE');

export function registerFigureCommands(editor:LexicalEditor,onDiagnostic?:(diagnostic:Diagnostic)=>void):()=>void{
 if(!editor.hasNodes([SectionNode,FigureNode,CaptionNode]))throw Error('Figure commands require TUFTE_NODES');
 const reject=(code:string,message:string)=>{onDiagnostic?.({code,path:'$.selection',message});return true;};
 const ancestor=(node:LexicalNode,type:string):LexicalNode|null=>{
  for(let n:LexicalNode|null=node;n;n=n.getParent())if(canonicalBlockType(n.getType())===type)return n;
  return null;
 };
 const selection=()=>{
  const s=$getSelection();
  return $isRangeSelection(s)&&s.isCollapsed()&&!editor.isComposing()&&!$getContainingNote(s.anchor.getNode())?s:null;
 };
 const selectedFigure=():FigureNode|null=>{
  const current=$getSelection();
  if(editor.isComposing())return null;
  if($isRangeSelection(current)&&current.isCollapsed()&&!$getContainingNote(current.anchor.getNode())){
   const anchor=current.anchor.getNode();
   const figure=ancestor(anchor,'tufte-figure');
   if(figure instanceof FigureNode)return figure;
   if(anchor instanceof SectionNode&&current.anchor.type==='element'){
    const candidate=anchor.getChildAtIndex(current.anchor.offset);
    return candidate instanceof FigureNode?candidate:null;
   }
  }else if($isNodeSelection(current)){
   const nodes=current.getNodes();
   if(nodes.length===1){const node=nodes[0]!;
    if(node instanceof FigureNode)return node;
    if(node instanceof InlineImageNode){const figure=ancestor(node,'tufte-figure');return figure instanceof FigureNode?figure:null;}
   }
  }
  return null;
 };
 // Native range deletion may leave an empty figure or only its caption.
 // Repair only a previously valid figure in this edit, never imported data.
 const isImage=(n:LexicalNode)=>n.getType()==='tufte-inline-image'||n.getType()==='tufte-imagequilt';
 const registrations=[
  editor.registerNodeTransform(FigureNode,figure=>{
   if(!editor.isEditable()||!figure.isAttached())return;
   const children=figure.getChildren();
   // Range deletion across block images may unwrap a caption into inline children.
   const phrasing=NODE_SCHEMA.paragraph.children!;
   if(children.some(n=>isImage(n)||(!(n instanceof CaptionNode)&&!phrasing.includes(n.getType()))))return;
   const key=figure.getKey();
   const hadImage=editor.getEditorState().read(()=>{
    const old=$getNodeByKey(key);
    return old instanceof FigureNode&&old.getChildren().filter(isImage).length===1;
   });
   if(!hadImage)return;
   const current=$getSelection();
   const inside=$isRangeSelection(current)&&current.isCollapsed()&&current.anchor.key===key;
   const paragraph=$createParagraphNode();
   for(const child of children){
    if(child instanceof CaptionNode)paragraph.append(...child.getChildren());
    else paragraph.append(child);
   }
   figure.replace(paragraph);
   if(inside)paragraph.selectStart();
  }),
  editor.registerNodeTransform(RootNode,root=>{
   if(!editor.isEditable()||root.getChildren().some(n=>n.getType()!=='document-heading'))return;
   const hadFigure=editor.getEditorState().read(()=>$getRoot().getChildren().some(
    n=>n instanceof SectionNode&&n.getChildren().some(child=>child instanceof FigureNode)));
   if(!hadFigure)return;
   const paragraph=$createParagraphNode();
   root.append($createSectionNode().append(paragraph));
   if($getSelection())paragraph.selectStart();
  }),
  editor.registerCommand(INSERT_TUFTE_FIGURE_COMMAND,payload=>{
   if(!payload||!isSafeURL(payload.src,'image')||typeof payload.alt!=='string'
     ||(payload.assetId!==undefined&&!isIdentifier(payload.assetId))
     ||(payload.imageWidth!==undefined&&(!Number.isSafeInteger(payload.imageWidth)||payload.imageWidth<=0))
     ||(payload.imageHeight!==undefined&&(!Number.isSafeInteger(payload.imageHeight)||payload.imageHeight<=0))
     ||(payload.width!==undefined&&!['body','fullwidth'].includes(payload.width))
     ||(payload.caption!==undefined&&(typeof payload.caption!=='string'||payload.caption.length>2000)))
    return reject('INVALID_FIGURE_PAYLOAD','그림 URL, 대체 텍스트, 너비 또는 설명이 올바르지 않습니다.');
   const s=selection();if(!s)return reject('INVALID_FIGURE_SELECTION','섹션 본문에서 한 삽입 위치를 선택하세요.');
   const section=ancestor(s.anchor.getNode(),'tufte-section');
   if(!(section instanceof SectionNode)||section.getParent()?.getType()!=='root')return reject('INVALID_FIGURE_SELECTION','최상위 섹션 안에서만 그림을 삽입할 수 있습니다.');
   let block:LexicalNode=s.anchor.getNode();
   while(block.getParent()&&!block.getParent()!.is(section))block=block.getParent()!;
   if(!block.getParent()?.is(section)||!NODE_SCHEMA['tufte-section']!.children!.includes(canonicalBlockType(block.getType())))
    return reject('INVALID_FIGURE_SELECTION','유효한 섹션 블록을 선택하세요.');
   $addUpdateTag(HISTORY_PUSH_TAG);
   const figure=$createFigureNode(payload.width??'body').append($createInlineImageNode(payload.src,payload.alt,payload.assetId,payload.imageWidth,payload.imageHeight));
   if(payload.caption!==undefined)figure.append($createCaptionNode().append($createTextNode(payload.caption)));
   block.insertAfter(figure);figure.selectEnd();return true;
  },COMMAND_PRIORITY_EDITOR),
  editor.registerCommand(SET_TUFTE_FIGURE_WIDTH_COMMAND,width=>{
   if(width!=='body'&&width!=='fullwidth')return reject('INVALID_FIGURE_WIDTH','그림 너비는 body/fullwidth만 허용합니다.');
   const figure=selectedFigure();
   if(!(figure instanceof FigureNode))return reject('INVALID_FIGURE_SELECTION','그림 안에서만 너비를 변경할 수 있습니다.');
   if(figure.getWidth()===width)return true;
   $addUpdateTag(HISTORY_PUSH_TAG);figure.setWidth(width);return true;
  },COMMAND_PRIORITY_EDITOR),
  editor.registerCommand(MOVE_TUFTE_FIGURE_IMAGE_COMMAND,({key,destination})=>{
   const node=$getNodeByKey(key);
   if(!editor.isEditable()||editor.isComposing()||!node||!$canMoveTufteFigureImage(node,destination)){
    return reject('INVALID_FIGURE_IMAGE_PLACEMENT','Choose a single image without a caption or other note content.');
   }
   if(node instanceof FigureNode){
    const previous=node.getPreviousSibling();
    const image=node.getFirstChild();
    if(!$isParagraphNode(previous)||!(image instanceof InlineImageNode))return true;
    const ids=$collectNoteIds();
    let id:string;
    do id=crypto.randomUUID();while(ids.has(id));
    $addUpdateTag(HISTORY_PUSH_TAG);
    const note=$createMarginnoteNode(id).append(image);
    previous.append(note);
    node.remove();
    note.selectEnd();
   }else if(node instanceof MarginnoteNode){
    const paragraph=node.getParent();
    const image=node.getFirstChild();
    if(!$isParagraphNode(paragraph)||!(image instanceof InlineImageNode))return true;
    $addUpdateTag(HISTORY_PUSH_TAG);
    const figure=$createFigureNode('body').append(image);
    paragraph.insertAfter(figure);
    node.remove();
    figure.selectEnd();
   }
   return true;
  },COMMAND_PRIORITY_EDITOR),
  editor.registerCommand(INSERT_TUFTE_FIGURE_MARGINNOTE_COMMAND,payload=>{
   if(!payload||!isIdentifier(payload.noteId)||typeof payload.text!=='string'||!payload.text.trim()||payload.text.length>2000)
    return reject('INVALID_FIGURE_NOTE','여백 주석 ID와 내용을 확인하세요.');
   const figure=selectedFigure();
   if(!figure)return reject('INVALID_FIGURE_SELECTION','그림을 선택한 후 여백 주석을 삽입하세요.');
   const ids=$collectNoteIds();
   if(ids.has(payload.noteId))return reject('DUPLICATE_NOTE_ID','이미 사용 중인 여백 주석 ID입니다.');
   $addUpdateTag(HISTORY_PUSH_TAG);
   const note=$createMarginnoteNode(payload.noteId).append($createTextNode(payload.text));
   const caption=figure.getChildren().find(child=>child instanceof CaptionNode);
   if(caption)caption.insertBefore(note);
   else figure.append(note);
   note.selectEnd();return true;
  },COMMAND_PRIORITY_EDITOR),
  editor.registerCommand(REMOVE_TUFTE_FIGURE_MARGINNOTE_COMMAND,noteId=>{
   if(!isIdentifier(noteId))return reject('INVALID_FIGURE_NOTE','삭제할 주석 ID가 올바르지 않습니다.');
   const figure=selectedFigure();
   if(!figure)return reject('INVALID_FIGURE_SELECTION','그림을 선택한 후 여백 주석을 삭제하세요.');
   const note=figure.getChildren().find(child=>child instanceof MarginnoteNode&&child.getNoteId()===noteId);
   if(!(note instanceof MarginnoteNode))return reject('FIGURE_NOTE_NOT_FOUND','선택한 그림에 해당 여백 주석이 없습니다.');
   $addUpdateTag(HISTORY_PUSH_TAG);
   note.remove();
   figure.selectEnd();return true;
  },COMMAND_PRIORITY_EDITOR),
  editor.registerCommand(UPDATE_TUFTE_FIGURE_MARGINNOTE_COMMAND,payload=>{
   if(!payload||!isIdentifier(payload.noteId)||typeof payload.text!=='string'||!payload.text.trim()||payload.text.length>2000)
    return reject('INVALID_FIGURE_NOTE','수정할 주석 ID와 내용을 확인하세요.');
   const figure=selectedFigure();
   if(!figure)return reject('INVALID_FIGURE_SELECTION','그림을 선택한 후 여백 주석을 수정하세요.');
   const note=figure.getChildren().find(child=>child instanceof MarginnoteNode&&child.getNoteId()===payload.noteId);
   if(!(note instanceof MarginnoteNode))return reject('FIGURE_NOTE_NOT_FOUND','선택한 그림에 해당 여백 주석이 없습니다.');
   if(note.getTextContent()===payload.text)return true;
   $addUpdateTag(HISTORY_PUSH_TAG);
   const previous=note.getChildren();
   const replacement=$createTextNode(payload.text);
   note.append(replacement);
   replacement.selectEnd();
   for(const child of previous)child.remove();
   return true;
  },COMMAND_PRIORITY_EDITOR)
 ];
 return ()=>registrations.forEach(dispose=>dispose());
}
