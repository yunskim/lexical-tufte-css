import {
 attributes,elements,HTMLDocumentImportError,isElement,isSpace,isText,meaningful,readHTMLDocumentSource,reject,
 type HTMLElementEntry,type HTMLSourceEntry,
} from './htmlDocumentSource.js';
import {NOTE_TOGGLE_ACCESSIBLE_NAME} from './index.js';
import {parseTufteMediaFragment} from './htmlMediaFragment.js';
import {HOST_REFERENCE_ATTRIBUTES,HOST_REFERENCE_CLASS} from './hostReferenceDOM.js';
import {isIdentifier,isSafeURL} from './schema.js';
import {isHostReferenceKind} from './types.js';
import type {Alignment,ElementFields,HeadingCodeRange,JsonNode,TufteDocument,ValidationResult} from './types.js';
import {validateDocument} from './validate.js';

type Container=Extract<JsonNode,{children:JsonNode[]}>;
type TextNode=Extract<JsonNode,{type:'text'}>;
import {TUFTE_MARKS} from './tuftePolicy.js';
const marks:Readonly<Record<string,number>>=TUFTE_MARKS;
const spanKinds=['sans','newthought','numeral','danger'] as const;
const words=(value?:string)=>value?.split(/[\t\n\f\r ]+/).filter(Boolean)??[];
const text=(value:string,format=0):TextNode=>({type:'text',version:1,text:value,format,detail:0,mode:'normal',style:''});
const elementDefaults:ElementFields={direction:null,format:'',indent:0};
const element=<T extends Container['type'],const P extends object>(
 type:T,children:JsonNode[],fields:P,
)=>({type,version:1 as const,...elementDefaults,children,...fields});
const unsupported=(entry:HTMLSourceEntry,message:string):never=>reject('UNSUPPORTED_HTML_STRUCTURE',entry.path,message);

function integer(value:string|undefined,path:string):number|undefined{
 if(value===undefined)return;
 if(!/^[1-9]\d*$/.test(value)||!Number.isSafeInteger(Number(value)))
  reject('INVALID_HTML_ATTRIBUTE',path,'Expected a positive integer');
 return Number(value);
}
function url(value:string|undefined,path:string,kind:'link'|'image'):string{
 if(!isSafeURL(value,kind))reject('UNSAFE_URL',path,'Unsupported '+kind+' URL');
 return value;
}
function stableListSiblings(entries:HTMLSourceEntry[]){
 const siblings=meaningful(entries);
 for(let i=1;i<siblings.length;i++){
  const previous=siblings[i-1]!.node,current=siblings[i]!;
  if(isElement(current.node)&&(current.node.tagName==='ol'||current.node.tagName==='ul')&&
     isElement(previous)&&previous.tagName===current.node.tagName)
   unsupported(current,'Adjacent lists of the same kind would merge on edit');
 }
 return entries;
}

function layout(entry:HTMLElementEntry,allowedClasses:readonly string[]=[],other:readonly string[]=[]){
 const attrs=attributes(entry,['class','dir',...other]);
 const classes=new Set<string>();
 const format:Alignment='';
 for(const name of words(attrs.class)){
  if(allowedClasses.includes(name)&&!classes.has(name))classes.add(name);
  else reject('UNSUPPORTED_HTML_ATTRIBUTE',entry.path+'.attributes.class','Unsupported or duplicate class: '+name);
 }
 const direction=attrs.dir??null;
 if(direction!==null&&direction!=='ltr'&&direction!=='rtl')
  reject('INVALID_DIRECTION',entry.path+'.attributes.dir','Expected ltr or rtl');
 const fields:ElementFields={direction,format};
 return {attrs,classes,fields};
}

function readArticle(source:ReturnType<typeof readHTMLDocumentSource>){
 const {children,roots,fullDocument}=source;
 const top=meaningful(roots);
 if(!fullDocument){
  const articles=elements(top);
  const article=articles[0];
  if(articles.length!==1||article.node.tagName!=='article')
   reject('UNSUPPORTED_HTML_STRUCTURE','$.html','Expected a single Tufte article');
  return {article,lang:undefined};
 }
 const [doctype,htmlEntry]=top;
 if(top.length!==2||doctype.node.nodeName!=='#documentType'||
    !isElement(htmlEntry.node)||htmlEntry.node.tagName!=='html')
  reject('UNSUPPORTED_HTML_STRUCTURE','$.html','Expected HTML doctype and one html element');
 const html={node:htmlEntry.node,path:htmlEntry.path};
 const {lang}=attributes(html,['lang']);
 const [head,body,...extra]=elements(children(html));
 if(head?.node.tagName!=='head'||body?.node.tagName!=='body'||extra.length)
  unsupported(html,'Expected explicit head and body elements');
 attributes(head,[]);attributes(body,[]);
 const headings=new Set<string>();
 for(const entry of elements(children(head))){
  const tag=entry.node.tagName;
  let key=tag;
  if(tag==='title'){
   attributes(entry,[]);
   if(children(entry).some(({node})=>!isText(node)))unsupported(entry,'Expected a plain text page title');
  }else if(tag==='meta'){
   const attrs=attributes(entry,['charset','name','content']);
   if(attrs.charset?.toLowerCase()==='utf-8'&&attrs.name===undefined&&attrs.content===undefined)key='charset';
   else if(attrs.charset===undefined&&attrs.name==='viewport'&&attrs.content?.trim())key='viewport';
   else unsupported(entry,'Only UTF-8 and viewport metadata are supported');
  }else if(tag==='link'){
   const attrs=attributes(entry,['rel','href']);
   if(attrs.rel!=='stylesheet')unsupported(entry,'Only a stylesheet link is supported in the head');
   const href=attrs.href??'';
   if(!/^([a-zA-Z0-9._/-]+\.css|https:\/\/[^\s]+\.css)$/.test(href)||href.startsWith('//')||
      (href.startsWith('https:')&&!isSafeURL(href,'link')))
    reject('UNSAFE_URL',entry.path+'.attributes.href','Unsupported stylesheet URL');
   key='link:'+href;
  }else unsupported(entry,'Only title, metadata and stylesheet links are supported in the head');
  if(headings.has(key))unsupported(entry,'Duplicate page metadata');
  headings.add(key);
 }
 const articles=elements(children(body));
 const article=articles[0];
 if(articles.length!==1||article.node.tagName!=='article')
  unsupported(body,'Expected one direct article in body');
 return {article,lang};
}

/** Imports one Tufte article as a new canonical document. No markup is mounted or fetched. */
export function parseTufteHTMLDocument(
 input:string,{fallbackId='imported-article',fallbackLocale='en'}={},
):ValidationResult{
 try{
  const source=readHTMLDocumentSource(input);
  const {article,lang}=readArticle(source);
  const {children}=source;
  const {attrs,classes,fields}=layout(article,['tufte-article'],['id','lang']);
  if(fields.direction||fields.format)unsupported(article,'Article-level presentation is outside the supported publication profile');
  const publishedId=attrs.id?.endsWith('-article')?attrs.id.slice(0,-8):undefined;
  if(attrs.id!==undefined&&(!classes.has('tufte-article')||!isIdentifier(publishedId)))
   reject('INVALID_HTML_ATTRIBUTE',article.path+'.attributes.id','Expected a generated Tufte article ID');
  const id=publishedId??fallbackId;
  if(!isIdentifier(id))reject('INVALID_ID','$.html','Invalid imported document ID');
  const notePrefix=`tufte-${id.length}-${id}-`;
  const anchorIds=new Set<string>();
  const importedNotes=new Map<string,string>();
  const importedLinks:{url:string}[]=[];
  const generatedIds=new Set([id+'-article']);

  function registerAnchor(value:string|undefined,entry:HTMLElementEntry){
   if(value===undefined)return;
   if(!isIdentifier(value)||anchorIds.has(value)||generatedIds.has(value)||importedNotes.has(value))
    reject('INVALID_HTML_ANCHOR',entry.path+'.attributes.id','Invalid or conflicting heading ID');
   anchorIds.add(value);
  }
  function plainText(entry:HTMLElementEntry):string{
   return children(entry).map(child=>{
    if(!isText(child.node))return unsupported(child,'Expected plain text');
    return child.node.value;
   }).join('');
  }
  function headingText(entry:HTMLElementEntry){
   let value='';
   const code:HeadingCodeRange[]=[];
   for(const child of children(entry)){
    if(isText(child.node)){value+=child.node.value;continue;}
    if(!isElement(child.node)||child.node.tagName!=='code')return unsupported(child,'Title and subtitle support only text and inline code');
    const run={node:child.node,path:child.path};
    attributes(run,[]);
    const start=value.length;
    value+=plainText(run);
    if(value.length===start)unsupported(run,'Empty inline code in heading');
    if(code.at(-1)?.end===start)code.at(-1)!.end=value.length;
    else code.push({start,end:value.length});
   }
   return {value,code};
  }
  function image(entry:HTMLElementEntry):JsonNode{
   const {src,alt,width,height,class:className}=attributes(entry,['src','alt','width','height','class']);
   if(alt===undefined)reject('INVALID_ALT',entry.path+'.attributes.alt','An alt attribute is required');
   if(className!==undefined&&className!=='imagequilt')unsupported(entry,'Unsupported image class');
   return {type:className?'tufte-imagequilt':'tufte-inline-image',version:1,
    src:url(src,entry.path+'.attributes.src','image'),alt,
    ...(width!==undefined?{width:integer(width,entry.path+'.attributes.width')}:{}),
    ...(height!==undefined?{height:integer(height,entry.path+'.attributes.height')}:{}),
   };
  }
  function note(label:HTMLElementEntry,input:HTMLElementEntry,payload:HTMLElementEntry){
   const marker=attributes(label,['for','class']);
   const name=words(marker.class).sort().join(' ');
   const kind=name==='margin-toggle'?'marginnote':name==='margin-toggle sidenote-number'?'sidenote':null;
   if(!kind||plainText(label)!==(kind==='marginnote'?'⊕':''))
    return unsupported(label,'Invalid Tufte note label');
   const attrs=attributes(input,['id','class','type','aria-label']);
   const raw=attrs.id??'';
   const accessibleName=NOTE_TOGGLE_ACCESSIBLE_NAME[kind];
   if(!raw||attrs.type!=='checkbox'||attrs.class!=='margin-toggle'||raw!==marker.for||
      (attrs['aria-label']!==undefined&&attrs['aria-label']!==accessibleName))
    return unsupported(input,'Expected the matching note checkbox');
   const {classes,fields}=layout(payload,[kind]);
   if(!classes.has(kind))return unsupported(payload,'Expected the matching note payload');
   const noteId=publishedId&&raw.startsWith(notePrefix)?raw.slice(notePrefix.length):raw;
   const generatedId=notePrefix+noteId;
   if(!isIdentifier(noteId)||importedNotes.has(raw)||generatedIds.has(generatedId)||
      anchorIds.has(raw)||anchorIds.has(generatedId)||raw===id+'-article')
    reject('INVALID_NOTE_ID',input.path+'.attributes.id','Invalid or conflicting note ID');
   importedNotes.set(raw,generatedId);
   generatedIds.add(generatedId);
   return element(kind==='sidenote'?'tufte-sidenote':'tufte-marginnote',inline(children(payload)),{...fields,noteId});
  }
  function inline(entries:HTMLSourceEntry[],format=0):JsonNode[]{
   const output:JsonNode[]=[];
   for(let i=0;i<entries.length;i++){
    const {node,path}=entries[i]!;
    if(isText(node)){if(node.value)output.push(text(node.value,format));continue;}
    if(!isElement(node))return unsupported(entries[i]!,'Unsupported inline node');
    const entry={node,path},tag=node.tagName;
    const inner=children(entry);
    let label:HTMLElementEntry|undefined;
    if(Object.hasOwn(marks,tag)){
     attributes(entry,[]);
     // The renderer represents marks on text runs; a mark over a non-text node would be lost.
     const runs=inline(inner,format|marks[tag]!);
     if(!runs.length||runs.some(run=>run.type!=='text'))return unsupported(entry,'Text marks must contain text or other text marks');
     output.push(...runs);
     continue;
    }
    if(tag==='a'){
     const {attrs,fields}=layout(entry,[],['href','rel','target','title']);
     const target=attrs.target??null;
     if(target!==null&&target!=='_blank'&&target!=='_self')return unsupported(entry,'Unsupported link target');
     const link=element('link',inline(inner,format),{
      ...fields,url:url(attrs.href,path+'.attributes.href','link'),target,rel:attrs.rel??null,title:attrs.title??null,
     });
     importedLinks.push(link);
     output.push(link);
    }else if(tag==='img'){
     output.push(image(entry));
    }else if(tag==='br'){
     attributes(entry,[]);output.push({type:'linebreak',version:1});
    }else if(tag==='cite'){
     output.push(element('tufte-cite',inline(inner,format),layout(entry).fields));
    }else if(tag==='span'){
     const names=words(node.attrs.find(attribute=>attribute.name==='class')?.value);
     if(names.includes(HOST_REFERENCE_CLASS)){
      const data=HOST_REFERENCE_ATTRIBUTES;
      const {attrs,fields}=layout(entry,[HOST_REFERENCE_CLASS],Object.values(data));
      const kind=attrs[data.kind];
      if(!isHostReferenceKind(kind))return unsupported(entry,'Invalid published host reference');
      output.push(element('host-link',inline(inner,format),{...fields,reference:{
       id:attrs[data.id]??'',namespace:attrs[data.namespace]??'',kind,
      }}));
     }else{
      const {classes,fields}=layout(entry,spanKinds);
      const kind=spanKinds.find(value=>classes.has(value));
      if(!kind||classes.size!==1)return unsupported(entry,'Expected one supported Tufte inline class');
      const last=inner.at(-1);
      if(kind==='newthought'&&last&&isElement(last.node)&&last.node.tagName==='label'){
       label={node:last.node,path:last.path};
       output.push(element('tufte-span',inline(inner.slice(0,-1),format),{...fields,kind}));
      }else output.push(element('tufte-span',inline(inner,format),{...fields,kind}));
     }
    }else if(tag==='label')label=entry;
    else return unsupported(entry,'Unsupported inline element: '+tag);
    if(label){
     // Only ASCII HTML whitespace may separate the three controls.
     const next=(start:number)=>{
      let at=start;
      while(at<entries.length){
       const node=entries[at]!.node;
       if(!isText(node)||!isSpace(node.value))break;
       at++;
      }
      return at;
     };
     const checkbox=next(i+1),end=next(checkbox+1);
     const input=entries[checkbox],payload=entries[end];
     if(!input||!payload||!isElement(input.node)||!isElement(payload.node)||
        input.node.tagName!=='input'||payload.node.tagName!=='span')
      return unsupported(label,'Expected adjacent label, checkbox and note content');
     if(tag==='span'&&!words(label.node.attrs.find(attribute=>attribute.name==='class')?.value).includes('sidenote-number'))
      return unsupported(label,'The newthought label must belong to a sidenote');
     output.push(note(label,{node:input.node,path:input.path},{node:payload.node,path:payload.path}));
     i=end;
    }
   }
   return output;
  }

  function paragraph(entry:HTMLElementEntry){
   const {classes,fields}=layout(entry,['sans']);
   return element('paragraph',inline(children(entry)),{...fields,textFormat:0,textStyle:'',
    ...(classes.has('sans')?{tufteClass:'sans' as const}:{})});
  }
  function mixed(entries:HTMLSourceEntry[],handlers:Record<string,(entry:HTMLElementEntry)=>JsonNode>):JsonNode[]{
   const result:JsonNode[]=[];
   let pending:HTMLSourceEntry[]=[];
   for(const entry of entries){
    const {node,path}=entry;
    if(isElement(node)&&Object.hasOwn(handlers,node.tagName)){
     if(meaningful(pending).length)result.push(...inline(pending));
     pending=[];
     result.push(handlers[node.tagName]!({node,path}));
    }else pending.push(entry);
   }
   if(meaningful(pending).length)result.push(...inline(pending));
   return result;
  }
  function footer(entry:HTMLElementEntry,type:'tufte-attribution'|'tufte-section-footer'){
   return element(type,inline(children(entry)),layout(entry).fields);
  }
  function quote(entry:HTMLElementEntry){
   const {attrs,fields}=layout(entry,[],['cite']);
   return element('quote',mixed(children(entry),{p:paragraph,footer:entry=>footer(entry,'tufte-attribution')}),{
    ...fields,...(attrs.cite!==undefined?{cite:url(attrs.cite,entry.path+'.attributes.cite','link')}:{})
   });
  }
  function list(entry:HTMLElementEntry,depth=0):JsonNode{
   const numbered=entry.node.tagName==='ol';
   const {attrs,fields}=layout(entry,[],numbered?['start']:[]);
   const start=integer(attrs.start,entry.path+'.attributes.start')??1;
   let value=start;
   const items=elements(children(entry)).map(item=>{
    if(item.node.tagName!=='li')return unsupported(item,'Lists require direct list items');
    const {attrs,fields}=layout(item,[],numbered?['value']:[]);
    const explicitValue=integer(attrs.value,item.path+'.attributes.value');
    if(explicitValue!==undefined&&explicitValue!==value)
     reject('UNSUPPORTED_HTML_STRUCTURE',item.path+'.attributes.value','Numbering jumps cannot be preserved while editing');
    const parts=mixed(stableListSiblings(children(item)),{ol:child=>list(child,depth+1),ul:child=>list(child,depth+1)});
    const result=element('listitem',parts,{...fields,indent:depth,value});
    if(parts[0]?.type!=='list')value++;
    return result;
   });
   return element('list',items,{...fields,tag:numbered?'ol':'ul',listType:numbered?'number':'bullet',start});
  }
  function table(entry:HTMLElementEntry,wrapper?:HTMLElementEntry):JsonNode{
   const {fields,classes}=layout(entry,['fullwidth']);
   const parts=elements(children(entry));
   let caption:string|undefined;
   if(parts[0]?.node.tagName==='caption'){
    attributes(parts[0],[]);caption=plainText(parts.shift()!);
   }
   let colWidths:number[]|undefined;
   if(parts[0]?.node.tagName==='colgroup'){
    const group=parts.shift()!;
    attributes(group,[]);
    colWidths=elements(children(group)).map(col=>{
     if(col.node.tagName!=='col')return unsupported(col,'Expected a table column');
     return integer(attributes(col,['width']).width,col.path+'.attributes.width')??
      unsupported(col,'Table columns require explicit width');
    });
   }
   let layoutMode:'body'|'fullwidth'|'scroll'=classes.has('fullwidth')?'fullwidth':'body';
   let wrapperFields:ElementFields={};
   if(wrapper){
    const {attrs,classes,fields}=layout(wrapper,['table-wrapper','tufte-table-body','tufte-table-fullwidth'],['role','aria-label','tabindex']);
    if(!classes.has('table-wrapper')||classes.size>2||attrs.role!=='region'||attrs.tabindex!=='0'||
       attrs['aria-label']!==(caption??'Scrollable table')||
       (classes.size===2&&!classes.has('tufte-table-'+layoutMode))||
       (classes.size===1&&layoutMode==='fullwidth'))
     return unsupported(wrapper,'Invalid accessible table wrapper');
    if(classes.size===1)layoutMode='scroll';
    wrapperFields=fields;
    if(layoutMode!=='scroll'&&(fields.direction||fields.format))return unsupported(wrapper,'Table wrapper presentation requires scroll layout');
   }
   const rows:JsonNode[]=[];
   let seenBodyRow=false;
   if(parts[0]?.node.tagName!=='tbody'&&parts[0]?.node.tagName!=='thead')return unsupported(entry,'Expected a table body');
   let body=false;
   for(const part of parts){
    const tag=part.node.tagName;
    if(body||(tag!=='thead'&&tag!=='tbody')||(tag==='thead'&&rows.length))
     return unsupported(part,'Expected a single optional thead followed by a single tbody');
    body=tag==='tbody';
    attributes(part,[]);
    const rowEntries=elements(children(part));
    if(!rowEntries.length&&!body)return unsupported(part,'Empty table head');
    for(const row of rowEntries){
     if(row.node.tagName!=='tr')return unsupported(row,'Expected a table row');
     const {attrs,fields}=layout(row,[],['height']);
     const height=integer(attrs.height,row.path+'.attributes.height');
     const cells=elements(children(row)).map(cell=>{
      const tag=cell.node.tagName;
      if(tag!=='th'&&tag!=='td')return unsupported(cell,'Expected a table cell');
      const {attrs,fields}=layout(cell,[],['scope','valign','width','tabindex']);
      if((attrs.scope!==undefined&&(tag!=='th'||!['col','row'].includes(attrs.scope)))||
         (attrs.tabindex!==undefined&&(!wrapper||rows.length||attrs.tabindex!=='0')))
       return unsupported(cell,'Unexpected table cell scope or focus position');
      const headerState=tag==='td'?0:attrs.scope==='col'?1:attrs.scope==='row'?2:3;
      const width=integer(attrs.width,cell.path+'.attributes.width');
      const verticalAlign=attrs.valign;
      if(verticalAlign!==undefined&&verticalAlign!=='top'&&verticalAlign!=='middle'&&verticalAlign!=='bottom')
       return unsupported(cell,'Unsupported vertical alignment');
      return element('tablecell',elements(children(cell)).map(child=>{
       if(child.node.tagName!=='p')return unsupported(child,'Table cells require paragraphs');
       return paragraph(child);
      }),{...fields,headerState:headerState as 0|1|2|3,colSpan:1,rowSpan:1,backgroundColor:null,
       ...(width!==undefined?{width}:{}),...(verticalAlign!==undefined?{verticalAlign}:{})});
     });
     const allColumnHeaders=cells.length>0&&cells.every(cell=>(cell.headerState&1)!==0);
     if((!body&&!allColumnHeaders)||(body&&allColumnHeaders&&!seenBodyRow))
      return unsupported(row,'Table header placement would change on publication');
     if(body)seenBodyRow=true;
     rows.push(element('tablerow',cells,{...fields,...(height!==undefined?{height}:{})}));
    }
   }
   if(!body)return unsupported(entry,'Expected a tbody');
   const hasWidths=colWidths!==undefined||rows.some(row=>row.type==='tablerow'&&
    row.children.some(cell=>cell.type==='tablecell'&&cell.width!==undefined));
   if((layoutMode==='scroll'||hasWidths)!==Boolean(wrapper))
    return unsupported(entry,'Table width and scroll wrapper do not match');
   return element('tufte-table-layout',[element('table',rows,{...fields,...(colWidths?{colWidths}:{})})],{
    ...wrapperFields,layout:layoutMode,...(caption!==undefined?{caption}:{}),
   });
  }

  function media(entry:HTMLElementEntry):JsonNode{
   const parsed=parseTufteMediaFragment(source.original(entry));
   if(!parsed.ok){
    const {code,path,message}=parsed.diagnostics[0];
    reject(code,entry.path+path.replace(/^\$\.html(?:\.children\[0\])?/,''),message);
   }
   return parsed.blocks[0]!;
  }
  function block(entry:HTMLElementEntry):JsonNode{
   switch(entry.node.tagName){
    case 'p':return paragraph(entry);
    case 'h2':case 'h3':{
     const {attrs,fields}=layout(entry,[],['id']);
     registerAnchor(attrs.id,entry);
     return element('heading',inline(children(entry)),{
      ...fields,tag:entry.node.tagName,...(attrs.id===undefined?{}:{id:attrs.id}),
     });
    }
    case 'hr':attributes(entry,[]);return {type:'horizontalrule',version:1};
    case 'ul':case 'ol':return list(entry);
    case 'dl':return element('tufte-definition-list',elements(children(entry)).map(child=>{
     const fields=layout(child).fields;
     if(child.node.tagName==='dt')return element('tufte-term',inline(children(child)),fields);
     if(child.node.tagName==='dd')return element('tufte-definition',elements(stableListSiblings(children(child))).map(content=>{
      if(content.node.tagName==='p')return paragraph(content);
      if(content.node.tagName==='ul'||content.node.tagName==='ol')return list(content);
      return unsupported(content,'Definitions require paragraphs or lists');
     }),fields);
     return unsupported(child,'Expected a term or definition');
    }),layout(entry).fields);
    case 'footer':return footer(entry,'tufte-section-footer');
    case 'blockquote':return quote(entry);
    case 'pre':return media(entry);
    case 'table':return table(entry);
    case 'figure':case 'div':{
     const names=words(entry.node.attrs.find(attribute=>attribute.name==='class')?.value);
     if(names.includes('tufte-video')&&entry.node.tagName==='figure'){
      attributes(entry,['class']);
      const [player,caption,...extra]=elements(children(entry));
      if(!player||player.node.tagName!=='video'||!caption||caption.node.tagName!=='figcaption'||extra.length||children(player).length)
       return unsupported(entry,'Expected a video and caption');
      const a=attributes(player,['src','controls','playsinline','preload','aria-label','width','height','data-duration','poster']);
      attributes(caption,[]);
      const rows=elements(children(caption));
      if(!['span small a','span span small a'].includes(rows.map(x=>x.node.tagName).join(' ')))return unsupported(entry,'Invalid video caption');
      const link=rows.pop()!;
      if(attributes(link,['href','target','rel']).href!==a.src)return unsupported(link,'Video source mismatch');
      const parts=rows.map(x=>{attributes(x,[]);return plainText(x);});
      if(!a.src||a['aria-label']!==parts[0])return unsupported(entry,'Missing video source or title');
      return {type:'tufte-video',version:1,src:a.src,title:parts[0]!,linkLabel:plainText(link),
       ...(parts.length===3?{caption:parts[1]}:{}),...(a.poster?{poster:a.poster}:{}),
       ...(a['data-duration']?{duration:Number(a['data-duration'])}:{}),
       ...(a.width||a.height?{width:Number(a.width),height:Number(a.height)}:{})};
     }
     if(names.includes('iframe-wrapper')||names.includes('tufte-embed'))return media(entry);
     if(entry.node.tagName==='figure'){
      const {classes,fields}=layout(entry,['fullwidth']);
      return element('tufte-figure',mixed(meaningful(children(entry)),{figcaption:child=>element('tufte-caption',
       inline(children(child)),layout(child).fields)}),{...fields,width:classes.has('fullwidth')?'fullwidth':'body'});
     }
     if(names.includes('table-wrapper')){
      const parts=elements(children(entry));
      if(parts.length!==1||parts[0].node.tagName!=='table')return unsupported(entry,'Expected one table in the wrapper');
      return table(parts[0],entry);
     }
     const {classes,fields}=layout(entry,['epigraph','fullwidth']);
     if(classes.size===1&&classes.has('fullwidth'))
      return element('tufte-fullwidth',elements(stableListSiblings(children(entry))).map(block),fields);
     if(classes.size===1&&classes.has('epigraph'))
      return element('tufte-epigraph',elements(children(entry)).map(child=>{
       if(child.node.tagName!=='blockquote')return unsupported(child,'Epigraphs require quotations');
       return quote(child);
      }),fields);
     return unsupported(entry,'Unsupported article div');
    }
    default:return unsupported(entry,'Unsupported article block: '+entry.node.tagName);
   }
  }

  const contents=elements(children(article));
  const first=contents.shift();
  if(first?.node.tagName!=='h1')return unsupported(article,'Expected a document title before the sections');
  const titleId=attributes(first,['id']).id;
  registerAnchor(titleId,first);
  const title=headingText(first);
  const second=contents[0];
  const isSubtitle=second?.node.tagName==='p'&&second.node.attrs.some(attr=>attr.name==='class'&&attr.value==='subtitle');
  const subtitle=isSubtitle?headingText(contents.shift()!):undefined;
  if(isSubtitle)attributes(second,['class']);
  const sections=contents.map(section=>{
   if(section.node.tagName!=='section')return unsupported(section,'Expected direct sections after the document heading');
   return element('tufte-section',elements(stableListSiblings(children(section))).map(block),layout(section).fields);
  });
  for(const link of importedLinks){
   if(!link.url.startsWith('#'))continue;
   const replacement=importedNotes.get(link.url.slice(1));
   if(replacement)link.url='#'+replacement;
  }
  const document:TufteDocument={
   schemaVersion:1,id,locale:attrs.lang??lang??fallbackLocale,assets:[],
   title:title.value,...(titleId===undefined?{}:{titleId}),...(title.code.length?{titleCode:title.code}:{}),
   ...(subtitle?{subtitle:subtitle.value,...(subtitle.code.length?{subtitleCode:subtitle.code}:{})}:{}),
   lexicalState:{root:element('root',sections,{})},
  };
  return validateDocument(document);
 }catch(error){
  if(error instanceof HTMLDocumentImportError)return {ok:false,diagnostics:[error.diagnostic]};
  throw error;
 }
}
