import type {JsonNode} from '@lexical-tufte/document';
import {escapeHTML} from '@lexical-tufte/render';
import type {PublishedSnapshot} from './publication.js';

export type SitePost = {slug:string; aliases?:readonly string[]; publication:PublishedSnapshot};
export type SiteOptions = {baseURL:string; title:string; timeZone?:string; pageSize?:number; editorLinks?:boolean};

const escape = escapeHTML;
const slugPath = (slug:string)=>'/posts/'+encodeURIComponent(slug)+'/';
const tagPath = (tag:string)=>'/tags/'+[...new TextEncoder().encode(tag)].map(byte=>byte.toString(16).padStart(2,'0')).join('')+'/';

function page(title:string, pathname:string, body:string, options:SiteOptions, description='', article=false, lang='en') {
 const canonical = new URL(pathname, options.baseURL).href;
 const meta = (name:string,content:string)=>'<meta name="'+name+'" content="'+escape(content)+'">';
 const property = (name:string,content:string)=>'<meta property="'+name+'" content="'+escape(content)+'">';
 const home = pathname === '/';
 const mode=options.editorLinks&&article&&pathname.startsWith('/posts/')
  ?'<span class="post-mode" role="group" aria-label="Post mode"><span aria-current="page">Read</span>'+
   '<a href="/admin/?edit='+escape(pathname.split('/')[2]!)+'">Edit</a></span>':'';
 const navigation = '<nav class="blog-nav" aria-label="Blog">' +
   (home ? '' : '<a href="/">'+escape(options.title)+'</a>') +
   '<a href="/archive/"'+(pathname==='/archive/'?' aria-current="page"':'')+'>Archive</a>' +
   '<a href="/tags/"'+(pathname==='/tags/'?' aria-current="page"':'')+'>Tags</a>' +
   '<a href="/atom.xml">Atom feed</a>'+mode+'</nav>';
 return '<!doctype html><html lang="'+escape(lang)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>'+escape(title)+'</title><link rel="canonical" href="'+escape(canonical)+'">'+
  '<link rel="alternate" type="application/atom+xml" href="/atom.xml"><link rel="stylesheet" href="/theme/full-page.css">'+
  meta('description',description)+property('og:title',title)+property('og:description',description)+
  property('og:url',canonical)+property('og:type',article?'article':'website')+
  '</head><body class="blog-site">'+navigation+body+'</body></html>';
}

export function buildPublicSite(input: readonly SitePost[], options: SiteOptions): Map<string,string> {
 const limit=options.pageSize??10;
 if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('Invalid page size');
 const base=new URL(options.baseURL);
 if(!['http:','https:'].includes(base.protocol)||base.username||base.password)throw Error('Invalid site URL');
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:options.timeZone??'UTC',year:'numeric',month:'2-digit',day:'2-digit'});
 const day=(stamp:string)=>date.formatToParts(new Date(stamp))
  .filter(part=>['year','month','day'].includes(part.type)).map(part=>part.value).join('-');
 const ordered=[...input].sort((a,b)=>Date.parse(b.publication.snapshot.firstPublishedAt)-Date.parse(a.publication.snapshot.firstPublishedAt)||
  (a.slug<b.slug?-1:a.slug>b.slug?1:0));
 const entries=ordered.map(({slug,publication:{snapshot}})=>({
  path:slugPath(slug),title:snapshot.post.document.title,summary:snapshot.post.metadata.summary,
  tags:snapshot.post.metadata.tags,first:snapshot.firstPublishedAt,updated:snapshot.publishedAt,
  day:day(snapshot.firstPublishedAt),html:snapshot.html,lang:snapshot.post.document.locale,
 }));
 const paths=new Map<string,string>();
 const incoming=new Map<string,Set<string>>();
 for(const post of ordered){
  for(const alias of [post.slug,...post.aliases??[]])paths.set(slugPath(alias),slugPath(post.slug));
 }
 for(const post of ordered){
  const source=slugPath(post.slug);
  function visit(node:JsonNode){
   if(node.type==='link'){
    const dest=paths.get(node.url.split(/[?#]/)[0]!);
    if(dest&&dest!==source){
     if(!incoming.has(dest))incoming.set(dest,new Set());
     incoming.get(dest)!.add(source);
    }
   }
   if('children' in node)node.children.forEach(visit);
  }
  const root=post.publication.snapshot.post.document.lexicalState?.root;
  if(root)visit(root);
 }
 const pages=new Map<string,string>();
 const categories=new Map<string,{title:string; entries:typeof entries}>();
 const addCategory=(path:string,title:string,entry:(typeof entries)[number])=>{
  const category=categories.get(path);
  if(category)category.entries.push(entry);
  else categories.set(path,{title,entries:[entry]});
 };
 const absolute=(path:string)=>escape(new URL(path,base).href);
 for(const item of entries){
  const tags=item.tags.map(tag=>'<li><a href="'+escape(tagPath(tag))+'">'+escape(tag)+'</a></li>').join('');
  const sources=incoming.get(item.path);
  const backlinks=sources?'<aside aria-label="Linked from"><h2>Linked from</h2><ul>'+
   entries.filter(other=>sources.has(other.path)).map(other=>'<li><a href="'+escape(other.path)+'">'+escape(other.title)+'</a></li>').join('')+
   '</ul></aside>':'';
  pages.set(item.path,page(item.title,item.path,item.html+backlinks+(tags?'<aside><ul>'+tags+'</ul></aside>':''),options,item.summary,true,item.lang));
  for(const tag of item.tags)addCategory(tagPath(tag),tag,item);
  const month=item.day.slice(0,7);
  addCategory('/archive/'+month+'/',month,item);
 }
 const list=(items:typeof entries)=>items.length ? '<ul class="blog-posts">'+items.map(item=>
  '<li><time datetime="'+escape(item.first)+'">'+escape(item.day)+'</time>'+
  '<div><a href="'+escape(item.path)+'">'+escape(item.title)+'</a>'+
  (item.summary?'<p>'+escape(item.summary)+'</p>':'')+'</div></li>').join('')+'</ul>' : '<p>No posts published yet.</p>';
 const indexPath=(index:number)=>index===0?'/':'/page/'+(index+1)+'/';
 const count=Math.max(1,Math.ceil(entries.length/limit));
 for(let index=0;index<count;index++){
  const path=indexPath(index);
  const links=[index>0?'<a rel="prev" href="'+indexPath(index-1)+'">Newer</a>':'',
   index+1<count?'<a rel="next" href="'+indexPath(index+1)+'">Older</a>':''].filter(Boolean).join(' ');
  pages.set(path,page(options.title,path,'<main><h1>'+escape(options.title)+'</h1>'+
   list(entries.slice(index*limit,(index+1)*limit))+(links?'<nav>'+links+'</nav>':'')+'</main>',options));
 }
 for(const [path,category] of categories)pages.set(path,page(category.title,path,'<main><h1>'+escape(category.title)+'</h1>'+list(category.entries)+'</main>',options));
 for(const kind of ['tags','archive']){
  const path='/'+kind+'/';
  const links=[...categories].filter(([key])=>key.startsWith(path)).sort(([a],[b])=>a<b?-1:a>b?1:0);
  pages.set(path,page(kind,path,'<main><h1>'+(kind==='tags'?'Tags':'Archive')+'</h1>'+(links.length?'<ul class="blog-index">'+links.map(([key,category])=>
   '<li><a href="'+escape(key)+'">'+escape(category.title)+'</a></li>').join('')+'</ul>':'<p>'+(kind==='tags'?'No tags yet.':'No posts published yet.')+'</p>')+'</main>',options));
 }
 const feedTime=entries.map(entry=>new Date(entry.updated).toISOString()).sort().at(-1)??'1970-01-01T00:00:00.000Z';
 const xml='<?xml version="1.0" encoding="UTF-8"?>';
 const xmlText=(value:string)=>escape(value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,''));
 pages.set('/atom.xml',xml+'<feed xmlns="http://www.w3.org/2005/Atom"><title>'+xmlText(options.title)+'</title><id>'+absolute('/')+
  '</id><link href="'+absolute('/atom.xml')+'" rel="self"/><updated>'+feedTime+'</updated><author><name>'+xmlText(options.title)+
  '</name></author>'+entries.map(item=>'<entry><title>'+xmlText(item.title)+'</title><id>'+absolute(item.path)+'</id><link href="'+
   absolute(item.path)+'"/><published>'+new Date(item.first).toISOString()+'</published><updated>'+new Date(item.updated).toISOString()+
   '</updated><summary>'+xmlText(item.summary)+'</summary></entry>').join('')+'</feed>');
 pages.set('/rss.xml',xml+'<rss version="2.0"><channel><title>'+xmlText(options.title)+'</title><link>'+absolute('/')+
  '</link><description>'+xmlText(options.title)+'</description>'+entries.map(item=>'<item><title>'+xmlText(item.title)+
   '</title><link>'+absolute(item.path)+'</link><guid>'+absolute(item.path)+'</guid><pubDate>'+new Date(item.first).toUTCString()+
   '</pubDate><description>'+xmlText(item.summary)+'</description></item>').join('')+'</channel></rss>');
 pages.set('/sitemap.xml',xml+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  [...pages.keys()].filter(path=>path.endsWith('/')).map(path=>'<url><loc>'+absolute(path)+'</loc></url>').join('')+'</urlset>');
 pages.set('/robots.txt','User-agent: *\nDisallow: /admin/\nSitemap: '+new URL('/sitemap.xml',base).href+'\n');
 for(const entry of ordered){
  for(const alias of entry.aliases??[]){
   const path=slugPath(alias);
   if(pages.has(path))continue;
   const location=absolute(slugPath(entry.slug));
   pages.set(path,'<!doctype html><html lang="en"><meta charset="utf-8"><title>Post moved</title>'+
    '<link rel="canonical" href="'+location+'"><meta http-equiv="refresh" content="0;url='+location+
    '"><p><a href="'+location+'">Open the current post</a></p></html>');
  }
 }
 return pages;
}

export function renderPublicPreview(documentTitle:string,articleHTML:string, options:SiteOptions):string{
 return page(documentTitle,'/admin/preview',articleHTML,options);
}
