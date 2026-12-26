import {defaultTreeAdapter,parse,parseFragment,type DefaultTreeAdapterTypes,type ParserError} from 'parse5';
import {DOCUMENT_LIMITS} from './schema.js';
import type {Diagnostic} from './types.js';

type SourceNode=DefaultTreeAdapterTypes.ChildNode;
export type SourceElement=DefaultTreeAdapterTypes.Element;
export type HTMLSourceEntry={node:SourceNode;path:string};
export type HTMLElementEntry={node:SourceElement;path:string};
export const isElement:(node:SourceNode)=>node is SourceElement=defaultTreeAdapter.isElementNode;
export const isText:(node:SourceNode)=>node is DefaultTreeAdapterTypes.TextNode=defaultTreeAdapter.isTextNode;
export const isSpace=(value:string)=>/^[\t\n\f\r ]*$/.test(value);

export class HTMLDocumentImportError extends Error {
 constructor(readonly diagnostic:Diagnostic){super(diagnostic.message);}
}
export function reject(code:string,path:string,message:string):never{
 throw new HTMLDocumentImportError({code,path,message});
}
export function attributes({node,path}:HTMLElementEntry,allowed:readonly string[]):Partial<Record<string,string>>{
 const result:Partial<Record<string,string>>=Object.create(null);
 for(const attribute of node.attrs){
  if(attribute.namespace||!allowed.includes(attribute.name))
   reject('UNSUPPORTED_HTML_ATTRIBUTE',path+'.attributes.'+attribute.name,'Unsupported HTML attribute');
  result[attribute.name]=attribute.value;
 }
 return result;
}
export function meaningful(entries:HTMLSourceEntry[]){
 return entries.filter(({node})=>!isText(node)||!isSpace(node.value));
}
export function elements(entries:HTMLSourceEntry[]):HTMLElementEntry[]{
 return meaningful(entries).map(({node,path})=>{
  if(!isElement(node))reject('UNSUPPORTED_HTML_STRUCTURE',path,'Expected an HTML element');
  return {node,path};
 });
}

const paragraphFollowers=new Set(['blockquote','div','dl','figure','footer','h2','h3','hr','ol','p','pre','section','table','ul']);
const paragraphParents=new Set(['section','div','blockquote','dd','td','th','figcaption']);
const voidTags=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);

/** Verify the parse tree covers the source without parser-inserted or moved nodes. */
export function readHTMLDocumentSource(source:string){
 if(typeof source!=='string'||source.length>DOCUMENT_LIMITS.jsonCharacters)
  reject('LIMIT_EXCEEDED','$.html','HTML document exceeds the allowed size');
 const fullDocument=/^\s*<!doctype[\t\n\f\r ]+html[\t\n\f\r ]*>/i.test(source);
 let firstError:ParserError|undefined;
 const options={sourceCodeLocationInfo:true,onParseError(error:ParserError){firstError??=error;}};
 const tree=fullDocument?parse(source,options):parseFragment(source,options);
 if(firstError)reject('INVALID_HTML_STRUCTURE','$.html',
  `Invalid HTML at ${firstError.startLine}:${firstError.startCol} (${firstError.code})`);
 const childEntries=new WeakMap<SourceElement,HTMLSourceEntry[]>();
 let count=0;
 function walk(nodes:SourceNode[],path:string,start:number,end:number,depth:number,parent?:string):HTMLSourceEntry[]{
  let offset=start;
  const entries=nodes.map((node,index)=>{
   const childPath=`${path}.children[${index}]`;
   const location=node.sourceCodeLocation;
   if(depth>DOCUMENT_LIMITS.depth||++count>DOCUMENT_LIMITS.nodes)
    reject('LIMIT_EXCEEDED',childPath,'HTML document node or depth limit exceeded');
   // The document parser coalesces whitespace after body/html into the
   // last body text node. Only those two explicit closing tags may occur
   // in the overshoot, and the outer walk still verifies their boundaries.
   const trailingBodySpace=location&&parent==='body'&&index===nodes.length-1&&
    isText(node)&&isSpace(node.value)&&location.startOffset<=end&&location.endOffset>end&&
    isSpace(source.slice(location.startOffset,end))&&
    /^<\/body[\t\n\f\r ]*>[\t\n\f\r ]*<\/html[\t\n\f\r ]*>[\t\n\f\r ]*$/i.test(source.slice(end,location.endOffset));
   if(!location||location.startOffset<offset||(!trailingBodySpace&&location.endOffset>end)||
      !isSpace(source.slice(offset,location.startOffset)))
    reject('INVALID_HTML_STRUCTURE',childPath,'HTML contains markup that the parser changed or ignored');
   offset=trailingBodySpace?end:location.endOffset;
   if(isElement(node)){
    const startTag=node.sourceCodeLocation?.startTag,endTag=node.sourceCodeLocation?.endTag;
    const isVoid=node.namespaceURI==='http://www.w3.org/1999/xhtml'&&voidTags.has(node.tagName);
    const next=nodes[index+1];
    // HTML permits an omitted p end tag before these blocks or at the end
    // of these parents. The pinned Tufte document uses the former.
    const optionalParagraphEnd=node.tagName==='p'&&(
     next&&isElement(next)&&paragraphFollowers.has(next.tagName)&&location.endOffset===next.sourceCodeLocation?.startOffset||
     !next&&parent!==undefined&&paragraphParents.has(parent)&&location.endOffset===end
    );
    if(!startTag||(!isVoid&&!endTag&&!optionalParagraphEnd))
     reject('INVALID_HTML_STRUCTURE',childPath,'An explicit closing tag is required');
    childEntries.set(node,walk(node.childNodes,childPath,startTag.endOffset,
     endTag?.startOffset??(isVoid?startTag.endOffset:location.endOffset),depth+1,node.tagName));
   }else if(isText(node)&&source.slice(location.startOffset,offset).includes('<')){
    reject('INVALID_HTML_STRUCTURE',childPath,'Use &lt; for literal less-than signs in text');
   }
   return {node,path:childPath};
  });
  if(!isSpace(source.slice(offset,end)))
   reject('INVALID_HTML_STRUCTURE',path,'HTML contains markup that the parser ignored');
  return entries;
 }
 const roots=walk(tree.childNodes,'$.html',0,source.length,0);
 return {
  fullDocument,roots,
  children:({node}:HTMLElementEntry)=>childEntries.get(node)!,
  original:({node}:HTMLElementEntry)=>source.slice(node.sourceCodeLocation!.startOffset,node.sourceCodeLocation!.endOffset),
 };
}
