import {defaultTreeAdapter,parseFragment,type DefaultTreeAdapterTypes,type ParserError} from 'parse5';
import {DOCUMENT_LIMITS,isEmbedURL} from './schema.js';
import {EMBED_FRAME_POLICY} from './embedFramePolicy.js';
import type {Alignment,Diagnostic,JsonNode} from './types.js';

type HTMLNode=DefaultTreeAdapterTypes.ChildNode;
type HTMLElement=DefaultTreeAdapterTypes.Element;
export type TufteMediaBlock=Extract<JsonNode,{type:'tufte-code'|'tufte-embed'}>;
export type TufteMediaImport=
 | {ok:true;blocks:TufteMediaBlock[];diagnostics:[]}
 | {ok:false;diagnostics:[Diagnostic]};

const isElement=defaultTreeAdapter.isElementNode;
const isText=defaultTreeAdapter.isTextNode;
const isSpace=(value:string)=>/^[\t\n\f\r ]*$/.test(value);
const BODY_RATIO=16/9;
const ALIGNMENTS=['left','center','right','justify','start','end'] as const;

class ImportError extends Error {
 constructor(readonly diagnostic:Diagnostic){super(diagnostic.message);}
}
function reject(code:string,path:string,message:string):never{
 throw new ImportError({code,path,message});
}
function attributes(node:HTMLElement,path:string,allowed:readonly string[]):Record<string,string>{
 const values:Record<string,string>={};
 for(const attr of node.attrs){
  if(attr.namespace||!allowed.includes(attr.name))
   reject('UNSUPPORTED_HTML_ATTRIBUTE',path+'.attributes.'+attr.name,'Unsupported HTML attribute');
  values[attr.name]=attr.value;
 }
 return values;
}

/** Parses and validates code and video HTML as data. Never installs imported HTML in a DOM. */
export function parseTufteMediaFragment(source:string):TufteMediaImport{
 try{
  if(typeof source!=='string'||source.length>DOCUMENT_LIMITS.jsonCharacters)
   reject('LIMIT_EXCEEDED','$.html','HTML fragment exceeds the allowed size');
  const parseErrors:ParserError[]=[];
  const fragment=parseFragment(source,{sourceCodeLocationInfo:true,onParseError(error){
   if(!parseErrors.length)parseErrors.push(error);
  }});
  const parseError=parseErrors[0];
  if(parseError)reject('INVALID_HTML_STRUCTURE','$.html',
   'Invalid HTML at '+parseError.startLine+':'+parseError.startCol+' ('+parseError.code+')');

  // The HTML parser may ignore stray tags or insert implicit closing tags.
  // Require source coverage and explicit boundaries for every accepted node.
  let count=0;
  function walk(nodes:HTMLNode[],path:string,start:number,end:number){
   let offset=start;
   const entries=nodes.map((node,index)=>{
    const childPath=path+'.children['+index+']';
    const location=node.sourceCodeLocation;
    if(!location||location.startOffset<offset||location.endOffset>end||
       !isSpace(source.slice(offset,location.startOffset)))
     reject('INVALID_HTML_STRUCTURE',path,'HTML contains markup that the parser changed or ignored');
    offset=location.endOffset;
    if(++count>DOCUMENT_LIMITS.nodes)reject('LIMIT_EXCEEDED',childPath,'HTML node limit exceeded');
    return {node,path:childPath};
   });
   if(!isSpace(source.slice(offset,end)))
    reject('INVALID_HTML_STRUCTURE',path,'HTML contains markup that the parser ignored');
   return entries;
  }
  function children(node:HTMLElement,path:string){
   const sourceLocation=node.sourceCodeLocation;
   if(!sourceLocation?.startTag||!sourceLocation.endTag)
    reject('INVALID_HTML_STRUCTURE',path,'An explicit closing tag is required');
   return walk(node.childNodes,path,sourceLocation.startTag.endOffset,sourceLocation.endTag.startOffset);
  }
  function elements(entries:ReturnType<typeof walk>){
   return entries.filter(entry=>!isText(entry.node)||!isSpace(entry.node.value)).map(entry=>{
    if(!isElement(entry.node))
     reject('UNSUPPORTED_HTML_STRUCTURE',entry.path,'Expected an HTML element');
    return {node:entry.node,path:entry.path};
   });
  }
  function codeBlock(node:HTMLElement,path:string):TufteMediaBlock{
   const attrs=attributes(node,path,['class','dir']);
   let width:'body'|'fullwidth'='body';
   let format:Alignment='';
   for(const name of (attrs.class??'').split(/\s+/).filter(Boolean)){
    const alignment=ALIGNMENTS.find(value=>name==='tufte-align-'+value);
    if(name==='fullwidth'&&width==='body')width='fullwidth';
    else if(alignment&&!format)format=alignment;
    else reject('UNSUPPORTED_HTML_ATTRIBUTE',path+'.attributes.class','Unsupported code block class');
   }
   const direction=attrs.dir??null;
   if(direction!==null&&direction!=='ltr'&&direction!=='rtl')
    reject('INVALID_DIRECTION',path+'.attributes.dir','Expected ltr or rtl');
   const contents=elements(children(node,path));
   const code=contents[0];
   if(contents.length!==1||code.node.tagName!=='code')
    reject('UNSUPPORTED_HTML_STRUCTURE',path,'A code block must contain one direct code element');
   const language=attributes(code.node,code.path,['data-language'])['data-language']??null;
   if(language!==null&&!/^[a-zA-Z0-9_+-]{1,64}$/.test(language))
    reject('INVALID_LANGUAGE',code.path+'.attributes.data-language','Invalid code language');
   const textFields={version:1,format:0,detail:0,mode:'normal',style:''} as const;
   const runs:JsonNode[]=children(code.node,code.path).map(({node,path:runPath})=>{
    if(isText(node))return {...textFields,type:'text',text:node.value};
    if(!isElement(node)||node.tagName!=='span')
     reject('UNSUPPORTED_HTML_STRUCTURE',runPath,'Only text and Tufte code tokens are supported inside code');
    const token=attributes(node,runPath,['class','data-highlight']);
    if(token.class!=='tufte-code-token')
     reject('UNSUPPORTED_HTML_ATTRIBUTE',runPath+'.attributes.class','Expected a Tufte code token');
    const highlightType=token['data-highlight']??null;
    if(highlightType!==null&&!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(highlightType))
     reject('INVALID_HIGHLIGHT',runPath+'.attributes.data-highlight','Invalid highlight token');
    const value=children(node,runPath).map(run=>{
     if(!isText(run.node))reject('UNSUPPORTED_HTML_STRUCTURE',run.path,'A code token can contain only text');
     return run.node.value;
    }).join('');
    return {...textFields,type:'code-highlight',text:value,highlightType};
   });
   return {type:'tufte-code',version:1,width,language,direction,format,indent:0,children:runs};
  }
  function videoBlock(node:HTMLElement,path:string):TufteMediaBlock{
   const attrs=attributes(node,path,['class','data-tufte-ratio']);
   const classes=(attrs.class??'').split(/\s+/).filter(Boolean);
   const tufte=classes.includes('iframe-wrapper');
   const mode=tufte?'iframe-wrapper':'tufte-embed';
   const full=classes.includes('fullwidth');
   if(!classes.includes(mode)||classes.length!==(full?2:1))
    reject('UNSUPPORTED_HTML_STRUCTURE',path,'Expected a supported Tufte video wrapper');
   const ratio=tufte?BODY_RATIO:Number(attrs['data-tufte-ratio']);
   if((tufte&&attrs['data-tufte-ratio']!==undefined)||!Number.isFinite(ratio)||ratio<0.1||ratio>10)
    reject('INVALID_EMBED_LAYOUT',path+'.attributes.data-tufte-ratio','Invalid video aspect ratio');
   const contents=elements(children(node,path));
   const frame=contents.at(-1);
   if(!frame||frame.node.tagName!=='iframe'||contents.length!==(tufte?1:2))
    reject('UNSUPPORTED_HTML_STRUCTURE',path,'The video wrapper has unexpected children');
   if(!tufte){
    const spacer=contents[0];
    const attrs=attributes(spacer.node,spacer.path,['viewBox','width','height','aria-hidden','focusable']);
    if(spacer.node.tagName!=='svg'||children(spacer.node,spacer.path).length||
       attrs.width!=='960'||attrs.height!==String(960/ratio)||
       attrs.viewBox!=='0 0 960 '+String(960/ratio)||attrs['aria-hidden']!=='true'||attrs.focusable!=='false')
     reject('UNSUPPORTED_HTML_STRUCTURE',spacer.path,'Expected the generated video ratio spacer');
   }
   const policy=EMBED_FRAME_POLICY;
   const data=attributes(frame.node,frame.path,['src','title','width','height','allowfullscreen','loading','referrerpolicy','sandbox']);
   const sourceURL=data.src??'';
   const provider=isEmbedURL(sourceURL,'youtube')?'youtube':isEmbedURL(sourceURL,'vimeo')?'vimeo':null;
   if(!provider)reject('UNSAFE_EMBED',frame.path+'.attributes.src','Unsupported video provider URL');
   if(!data.title?.trim()||data.title.length>1000)
    reject('INVALID_EMBED_TITLE',frame.path+'.attributes.title','An accessible video title is required');
   for(const [name,value] of Object.entries(policy)){
    if(data[name]!==undefined&&data[name]!==value&&!(name==='allowfullscreen'&&data[name]==='allowfullscreen'))
     reject('UNSUPPORTED_HTML_ATTRIBUTE',frame.path+'.attributes.'+name,'Unsupported iframe policy value');
   }
   if(data.width!==undefined||data.height!==undefined){
    const w=data.width??'',h=data.height??'';
    if(!/^[1-9]\d{0,8}$/.test(w)||!/^[1-9]\d{0,8}$/.test(h)||Math.abs(Number(w)/ratio-Number(h))>1)
     reject('INVALID_EMBED_LAYOUT',frame.path+'.attributes.height','Iframe dimensions do not match the wrapper aspect ratio');
   }
   if(children(frame.node,frame.path).some(entry=>!isText(entry.node)||!isSpace(entry.node.value)))
    reject('UNSUPPORTED_HTML_STRUCTURE',frame.path,'Iframe fallback content cannot be imported');
   return {
    type:'tufte-embed',version:1,provider,src:sourceURL,title:data.title,
    wrapper:node.tagName==='figure'?'figure':'div',width:full?'fullwidth':'body',aspectRatio:ratio,
    ...(tufte?{layout:'tufte'}:{})
   };
  }
  const blocks=elements(walk(fragment.childNodes,'$.html',0,source.length)).map(({node,path})=>{
   if(node.tagName==='pre')return codeBlock(node,path);
   if(node.tagName==='figure'||node.tagName==='div')return videoBlock(node,path);
   return reject('UNSUPPORTED_HTML_STRUCTURE',path,'Only code blocks and Tufte video wrappers can be imported');
  });
  if(!blocks.length)reject('UNSUPPORTED_HTML_STRUCTURE','$.html','No supported blocks found');
  return {ok:true,blocks,diagnostics:[]};
 }catch(error){
  if(error instanceof ImportError)return {ok:false,diagnostics:[error.diagnostic]};
  throw error;
 }
}
