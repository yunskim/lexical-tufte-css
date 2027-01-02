import {videoAttributes,videoDetails,EMBED_FRAME_POLICY,NOTE_TOGGLE_ACCESSIBLE_NAME,HOST_REFERENCE_CLASS,hostReferenceAttributes,headingTextRuns,validateDocument,type JsonNode,type Diagnostic,type ElementFields} from '@lexical-tufte/document';
import {validateRenderProfile} from './profile.js';
import {element,serializeHTML,type RenderChild,type RenderElement} from './tree.js';
export {element,serializeHTML,type RenderElement,type RenderChild} from './tree.js';
export {parseDocument,validateDocument,isSafeURL,type TufteDocument,type JsonNode,type Diagnostic,type AssetRef} from '@lexical-tufte/document';
import {TUFTE_MARKS} from '@lexical-tufte/document';
export {RENDER_PROFILE} from './profile.js';
export {escapeHTML} from './tree.js';
export type RenderResult={ok:true;html:string;diagnostics:Diagnostic[]}|{ok:false;html:null;diagnostics:Diagnostic[]};
export function renderArticle(input:unknown,options:{idPrefix?:string;scopeHeadingIds?:boolean;localFragmentBase?:'about:srcdoc'}={}):RenderResult{
 const result=validateDocument(input);if(!result.ok)return {ok:false,html:null,diagnostics:result.diagnostics};
 const capabilities=validateRenderProfile(result.document);if(capabilities.length)return {ok:false,html:null,diagnostics:capabilities};
 const doc=result.document,prefix=options.idPrefix??doc.id;
 if(typeof prefix!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(prefix))return {ok:false,html:null,diagnostics:[{code:'INVALID_ID_PREFIX',path:'options.idPrefix',message:'Invalid article namespace'}]};
 // Heading anchors must not shadow generated article or note IDs.
 const anchors:{id:string;path:string;code:string}[]=doc.titleId===undefined?[]:[
  {id:doc.titleId,path:'$.titleId',code:'DUPLICATE_TITLE_ID'}
 ];
 const generated=new Set([prefix+'-article']);
 const collect=(node:JsonNode,path:string):void=>{
  if(node.type==='tufte-sidenote'||node.type==='tufte-marginnote')generated.add(`tufte-${prefix.length}-${prefix}-${node.noteId}`);
  if(node.type==='heading'&&node.id!==undefined)anchors.push({id:node.id,path:path+'.id',code:'DUPLICATE_HEADING_ID'});
  if('children' in node)node.children.forEach((child,index)=>collect(child,`${path}.children[${index}]`));
 };
 collect(doc.lexicalState.root,'$.lexicalState.root');
 const conflict=anchors.find(anchor=>generated.has(anchor.id));
 if(conflict)return {ok:false,html:null,diagnostics:[{
  code:conflict.code,path:conflict.path,message:'Heading anchor conflicts with a generated article or note ID',
 }]};
 const scopedAnchors=new Map(options.scopeHeadingIds?anchors.map(({id})=>[id,`tufte-heading-${prefix.length}-${prefix}-${id}`] as const):[]);
 const headingId=(id:string)=>scopedAnchors.get(id)??id;
 const linkURL=(url:string)=>url.startsWith('#')
  ?(options.localFragmentBase??'')+'#'+headingId(url.slice(1))
  :url;
 const attrs=(n:ElementFields):Record<string,string>=>({
  ...(n.direction?{dir:String(n.direction)}:{}),
  ...(n.format&&typeof n.format==='string'?{class:`tufte-align-${n.format}`}:{}),
 });
 const withClass=(n:ElementFields,cls:string):Record<string,string>=>{
  const base=attrs(n);return {...base,class:base.class?`${cls} ${base.class}`:cls};
 };
 const codeToken=(text:string,highlightType:string|null):RenderElement=>
  element('span',{'class':'tufte-code-token',...(highlightType?{'data-highlight':highlightType}:{})},[text]);
 function render(n:JsonNode):RenderChild[]{
  const inner=():RenderChild[]=>'children'in n?n.children.flatMap(render):[];
  switch(n.type){
   case 'root':return inner();
   case 'tufte-section':return [element('section',attrs(n),inner())];
   case 'paragraph':{
    const output:RenderChild[]=[];
    const media=n.children[0];
    if(n.children.length===1&&media?.type==='link'&&media.target!=='_blank'&&/^\/assets\/[a-f0-9]{64}\.(mp4|webm)$/.test(media.url)){
     const label=media.children.map(child=>child.type==='text'?child.text:'').join('');
     output.push(element('video',{src:media.url,controls:'',playsinline:'',preload:'metadata','aria-label':label||'Video'}));
    }
    if(n.children.length===1&&media?.type==='link'&&media.target!=='_blank'&&/^\/assets\/[a-f0-9]{64}\.pdf$/.test(media.url)){
     const label=media.children.map(child=>child.type==='text'?child.text:'').join('')||'PDF';
     return [element('p',attrs(n),[
      element('iframe',{src:media.url,title:label,width:'100%',height:'480',loading:'lazy'}),
      ...render(media),' · ',element('a',{href:media.url,download:''},['Download PDF']),
     ])];
    }
    for(let i=0;i<n.children.length;i++){
     const child=n.children[i]!;
     const next=n.children[i+1];
     // Upstream Tufte CSS places the toggle label inside newthought, but its
     // checkbox and sidenote content remain direct siblings of that span.
     // Preserve two distinct Lexical nodes; only publication HTML is composed.
     if(child.type==='tufte-span'&&child.kind==='newthought'&&next?.type==='tufte-sidenote'){
      const noteParts=render(next);
      output.push(element('span',withClass(child,'newthought'),[
       ...child.children.flatMap(render),noteParts[0]!,
      ]),...noteParts.slice(1));
      i++;
     }else output.push(...render(child));
    }
    return [element('p',n.tufteClass==='sans'?withClass(n,'sans'):attrs(n),output)];
   }
   case 'heading':return [element(n.tag,{...attrs(n),...(n.id?{id:headingId(n.id)}:{})},inner())];
   case 'horizontalrule':return [element('hr',{},[],true)];
   case 'list':return [element(n.tag,{...attrs(n),...(n.tag==='ol'&&n.start!==1?{start:String(n.start)}:{})},
    n.children.map((item,index)=>item.type==='listitem'
     ?element('li',{...attrs(item),...(n.tag==='ol'&&(item.value!==1||n.start!==1||index>0)?{value:String(item.value)}:{})},item.children.flatMap(render))
     :render(item)).flat())];
   case 'listitem':return [element('li',attrs(n),inner())];
   case 'tufte-definition-list':return [element('dl',attrs(n),inner())];
   case 'tufte-term':return [element('dt',attrs(n),inner())];
   case 'tufte-definition':return [element('dd',attrs(n),inner())];
   case 'quote':return [element('blockquote',{...attrs(n),...(n.cite?{cite:n.cite}:{})},inner())];
   case 'tufte-epigraph':return [element('div',withClass(n,'epigraph'),inner())];
   case 'tufte-attribution':return [element('footer',attrs(n),inner())];
   case 'tufte-cite':return [element('cite',attrs(n),inner())];
   case 'tufte-section-footer':return [element('footer',attrs(n),inner())];
   case 'tufte-span':return [element('span',withClass(n,n.kind==='sans'?'sans':n.kind),inner())];
   case 'text':{
    // Let the browser apply normal HTML whitespace rules, as the pinned Tufte demo does.
    // Wrapping every text node in an extra span changes DOM and layout semantics.
    let child:RenderChild=String(n.text);
    for(const [tag,flag] of Object.entries(TUFTE_MARKS))
     if((Number(n.format)&flag)!==0)child=element(tag,{},[child]);
    return [child];
   }
   case 'tab':return ['\t'];
   case 'code-highlight':return [codeToken(String(n.text),n.highlightType)];
   case 'tufte-code':{
    const codeChildren:RenderChild[]=n.children.map(child=>{
     if(child.type==='text'||child.type==='tab')return String(child.text);
     if(child.type==='linebreak')return '\n';
     if(child.type==='code-highlight')return codeToken(String(child.text),child.highlightType);
     throw Error('Unexpected code child after validation');
    });
    return [element('pre',n.width==='fullwidth'?withClass(n,'fullwidth'):attrs(n),[
     element('code',n.language?{'data-language':n.language}:{},codeChildren),
    ])];
   }
   case 'linebreak':return [element('br',{},[],true)];
   case 'link':{
    const rel=new Set(String(n.rel??'').split(/\s+/).filter(Boolean));
    if(n.target==='_blank'){rel.add('noopener');rel.add('noreferrer');}
    return [element('a',{href:linkURL(n.url),...(n.target?{target:String(n.target)}:{}),
     ...(n.title?{title:String(n.title)}:{}),...(rel.size?{rel:[...rel].join(' ')}:{}),...attrs(n)},inner())];
   }
   case 'host-link':return [element('span',{
    ...withClass(n,HOST_REFERENCE_CLASS),
    ...hostReferenceAttributes(n.reference)
   },inner())];
   case 'tufte-imagequilt':return [element('img',{
    src:String(n.src),alt:String(n.alt),class:'imagequilt',
    width:String(n.width),height:String(n.height)
   },[],true)];
   case 'tufte-inline-image':return [element('img',{
    src:String(n.src),alt:String(n.alt),
    ...(n.width===undefined?{}:{width:String(n.width)}),
    ...(n.height===undefined?{}:{height:String(n.height)}),
   },[],true)];
   case 'tufte-sidenote':
   case 'tufte-marginnote':{
    const id=`tufte-${prefix.length}-${prefix}-${n.noteId}`,kind=n.type==='tufte-sidenote'?'sidenote':'marginnote';
    // Tufte CSS uses adjacent siblings, never a containing note wrapper.
    return [
     element('label',{for:id,class:`margin-toggle${kind==='sidenote'?' sidenote-number':''}`},kind==='marginnote'?['⊕']:[]),
     element('input',{id,type:'checkbox',class:'margin-toggle','aria-label':NOTE_TOGGLE_ACCESSIBLE_NAME[kind]},[],true),
     element('span',withClass(n,kind),inner()),
    ];
   }
   case 'tufte-video':return [element('figure',{class:'tufte-video'},[
    element('video',videoAttributes(n)),element('figcaption',{},[
     element('span',{},[n.title]),...(n.caption?[element('span',{},[n.caption])]:[]),
     element('small',{},[videoDetails(n)]),
     element('a',{href:n.src,target:'_blank',rel:'noopener noreferrer'},[n.linkLabel]),
    ]),
   ])];
   case 'tufte-embed':{
    const wrapper=n.wrapper==='figure'?'figure':'div';
    const frame=element('iframe',{
     src:String(n.src),title:String(n.title),loading:EMBED_FRAME_POLICY.loading,
     referrerpolicy:EMBED_FRAME_POLICY.referrerpolicy,
     sandbox:EMBED_FRAME_POLICY.sandbox,
     width:'960',height:String(Math.round(960/Number(n.aspectRatio))),
     allowfullscreen:EMBED_FRAME_POLICY.allowfullscreen
    },[]);
    if(n.layout==='tufte')return [element(wrapper,{
     class:[n.width==='fullwidth'?'fullwidth':'','iframe-wrapper'].filter(Boolean).join(' ')
    },[frame])];
    return [element(wrapper,{
     class:[n.width==='fullwidth'?'fullwidth':'','tufte-embed'].filter(Boolean).join(' '),
     'data-tufte-ratio':String(n.aspectRatio)
    },[element('svg',{'viewBox':`0 0 960 ${960/Number(n.aspectRatio)}`,width:'960',height:String(960/Number(n.aspectRatio)),'aria-hidden':'true',focusable:'false'},[]),frame])];
   }
   case 'tufte-fullwidth':return [element('div',withClass(n,'fullwidth'),inner())];
   case 'tufte-figure':return [element('figure',n.width==='fullwidth'?withClass(n,'fullwidth'):attrs(n),inner())];
   case 'tufte-caption':return [element('figcaption',attrs(n),inner())];
   case 'tufte-table-layout':{
    const source=n.children![0]!;
    if(source.type!=='table')throw Error('Unexpected table layout child after validation');
    const hasExplicitWidth=source.colWidths!==undefined||source.children.some(row=>
     row.type==='tablerow'&&row.children.some(cell=>cell.type==='tablecell'&&cell.width!==undefined));
    const scroll=n.layout==='scroll'||hasExplicitWidth;
    const table=renderTable(source,scroll);
    const tableAttrs=n.layout==='fullwidth'
     ?{...table.attrs,class:[table.attrs.class,'fullwidth'].filter(Boolean).join(' ')}
     :table.attrs;
    const contents=n.caption===undefined?table.children:[element('caption',{},[n.caption]),...table.children];
    const output=element('table',tableAttrs,contents);
    if(scroll){
     const cls=n.layout==='scroll'?'table-wrapper':`table-wrapper tufte-table-${n.layout}`;
     return [element('div',{...withClass(n,cls),role:'region','aria-label':n.caption??'Scrollable table',tabindex:'0'},[output])];
    }
    return [output];
   }
   case 'table':return [renderTable(n,false)];
   case 'tablerow':return [element('tr',{...attrs(n),...(n.height===undefined?{}:{height:String(n.height)})},inner())];
   case 'tablecell':{
    const header=Number(n.headerState),tag=header?'th':'td';
    return [element(tag,{
     ...(header===1?{scope:'col'}:header===2?{scope:'row'}:{}),...attrs(n),
     ...(n.width===undefined?{}:{width:String(n.width)}),
     ...(n.verticalAlign===undefined?{}:{valign:n.verticalAlign}),
    },inner())];
   }
   default:throw Error('Validated node has no renderer');
  }
 }
 function renderTable(n:Extract<JsonNode,{type:'table'}>,scroll:boolean):RenderElement{
    const rows=n.children.map((row,index)=>{
     const rendered=render(row)[0] as RenderElement;
     if(!scroll||index!==0)return rendered;
     return element('tr',rendered.attrs,rendered.children.map(cell=>{
      if(typeof cell==='string')return cell;
      return element(cell.tag,{...cell.attrs,tabindex:'0'},cell.children);
     }));
    });
    const headerRows:RenderElement[]=[];
    const bodyRows:RenderElement[]=[];
    let bodyStarted=false;
    for(const [i,row] of rows.entries()){
     const source=n.children[i]!;
     const columnHeader=source.type==='tablerow'&&source.children.length>0&&source.children.every(cell=>cell.type==='tablecell'&&(cell.headerState&1)===1);
     if(!bodyStarted&&columnHeader)headerRows.push(row);
     else{bodyStarted=true;bodyRows.push(row);}
    }
    return element('table',attrs(n),[
     ...(n.colWidths?[element('colgroup',{},n.colWidths.map(width=>element('col',{width:String(width)},[],true)))]:[]),
     ...(headerRows.length?[element('thead',{},headerRows)]:[]),
     element('tbody',{},bodyRows),
    ]);
 }
 const heading=(text:string,ranges:typeof doc.titleCode):RenderChild[]=>
  headingTextRuns(text,ranges).map(run=>run.code?element('code',{},[run.text]):run.text);
 const root=doc.lexicalState.root;
 const rootClass=`tufte-article${root.format?` tufte-align-${root.format}`:''}`;
 const article=element('article',{
  id:`${prefix}-article`,lang:doc.locale,class:rootClass,
  ...(root.direction?{dir:String(root.direction)}:{}),
 },[element('h1',doc.titleId?{id:headingId(doc.titleId)}:{},heading(doc.title,doc.titleCode)),
 ...(doc.subtitle!==undefined?[element('p',{class:'subtitle'},heading(doc.subtitle,doc.subtitleCode))]:[]),
 ...render(root)]);
 return {ok:true,html:serializeHTML(article),diagnostics:[]};
}

/** Render a shared HTML page with local heading and note IDs for each article. */
export function renderArticles(inputs:readonly unknown[],options:{localFragmentBase?:'about:srcdoc'}={}):RenderResult{
 const output:string[]=[];
 for(const [i,input] of inputs.entries()){
  const result=renderArticle(input,{idPrefix:`tufte-entry-${i+1}`,scopeHeadingIds:true,localFragmentBase:options.localFragmentBase});
  if(!result.ok)return {
   ok:false,html:null,diagnostics:result.diagnostics.map(diagnostic=>({
    ...diagnostic,path:`articles[${i}]`+diagnostic.path.replace(/^\$/, ''),
   })),
  };
  output.push(result.html);
 }
 return {ok:true,html:output.join('\n'),diagnostics:[]};
}
