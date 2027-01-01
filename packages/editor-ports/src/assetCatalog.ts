import type {AssetSummary,SearchPage} from './index.js';

/** Seed editable text once at insertion time. A filename is a poor caption. */
export function defaultAssetCaption(asset:{caption?:string;title?:string;alt?:string}):string {
 const title=asset.title?.trim()??'';
 const name=title.replace(/\.(?:jpe?g|png|gif|webp|avif|svg|tiff?|heic)$/i,'');
 return asset.caption?.trim()||(name===title?title:'')||asset.alt?.trim()||name;
}

function nonempty(value:unknown):value is string {
 return typeof value==='string'&&value.trim().length>0;
}

/** Project untrusted API results to display metadata. Never forward raw transport fields. */
export function parseAssetPage(value:unknown):SearchPage<AssetSummary>{
 const page=value as Partial<SearchPage<AssetSummary>>|null;
 if(!page||!Array.isArray(page.items)||(page.nextCursor!==null&&!nonempty(page.nextCursor)))
  throw Error('Invalid asset page');
 const ids=new Set<string>();
 const items=page.items.map(row=>{
  if(!row||!nonempty(row.id)||ids.has(row.id)||!nonempty(row.title)||!nonempty(row.mediaType))
   throw Error('Invalid or duplicate asset');
  ids.add(row.id);
  const item:AssetSummary={id:row.id,title:row.title,mediaType:row.mediaType};
  for(const key of ['currentRevision','kind','alt','caption'] as const){
   const field=row[key];
   if(field===undefined)continue;
   if(typeof field!=='string'||((key==='currentRevision'||key==='kind')&&!nonempty(field)))
    throw Error('Invalid asset metadata');
   item[key]=field;
  }
  if(row.size!==undefined){
   if(!Number.isSafeInteger(row.size)||row.size<0)throw Error('Invalid asset size');
   item.size=row.size;
  }
  return item;
 });
 return {items,nextCursor:page.nextCursor};
}
