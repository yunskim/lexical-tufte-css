import {createHash,randomUUID} from 'node:crypto';

const agent='LexicalTufteBlog/1.0 (https://github.com/yunskim/lexical-tufte-css)';
const maxBytes=10*1024*1024;
const types=new Set(['image/png','image/jpeg','image/gif','image/webp']);
const plain=value=>String(value??'').replace(/<[^>]*>/g,' ')
  .replace(/&(?:amp|quot|lt|gt|nbsp|#39);/g,s=>({'&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&nbsp;':' ','&#39;':"'"}[s]))
  .replace(/\s+/g,' ').trim();

function eligible(page){
  const info=page.imageinfo?.[0],meta=info?.extmetadata;
  if(!meta||!types.has(info.mime)||!Number.isSafeInteger(page.pageid)||
    !(info.size>0&&info.size<=maxBytes)||!info.thumburl||!info.url||
    !/^[a-f0-9]{40}$/.test(info.sha1)||plain(meta.Restrictions?.value))return;
  const author=plain(meta.Attribution?.value)||plain(meta.Artist?.value);
  if(!author||author.length>500||/^(unknown|anonymous|unidentified)/i.test(author))return;
  const license=plain(meta.LicenseShortName?.value);
  const match=/^CC (BY(?:-SA)?) (2\.0|2\.5|3\.0|4\.0)$/.exec(license);
  let licenseUrl;
  if(match){
    licenseUrl='https://creativecommons.org/licenses/'+match[1].toLowerCase()+'/'+match[2]+'/';
    if(String(meta.LicenseUrl?.value).replace(/^http:/,'https:').replace(/\/$/,'')!==licenseUrl.slice(0,-1))return;
  }else if(license==='CC0')licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/';
  else if(license==='Public domain'&&meta.Copyrighted?.value==='False')
    licenseUrl='https://creativecommons.org/publicdomain/mark/1.0/';
  else return;
  if(!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\//.test(info.url)||
    !/^https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//.test(info.thumburl))return;
  const title=page.title.replace(/^File:/,'').replace(/\.(jpe?g|webp|gif|png)$/i,'');
  if(!title||title.length>500)return;
  const credit={title,author,source:'https://commons.wikimedia.org/?curid='+page.pageid,license,licenseUrl};
  return {credit,preview:info.thumburl,original:info.url,size:info.size,mime:info.mime,sha1:info.sha1};
}

async function read(url,limit,mime){
  const response=await fetch(url,{headers:{'User-Agent':agent},redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!response.ok||response.headers.get('content-type')?.split(';')[0]!==mime||
    Number(response.headers.get('content-length'))>limit)throw Error('Unexpected Commons response');
  const chunks=[];
  let total=0;
  for await(const chunk of response.body){
    total+=chunk.length;
    if(total>limit)throw Error('Size limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Only server-issued, short-lived search selections can request an original.
export function commonsLibrary(){
  const choices=new Map();
  const recent=new Map();
  const metadata={action:'query',format:'json',formatversion:'2',prop:'imageinfo',
    iiprop:'url|size|mime|sha1|extmetadata',iiurlwidth:'330',
    iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|Attribution|Restrictions|Copyrighted'};
  async function queryAPI(params,host='commons.wikimedia.org'){
    const url=new URL('https://'+host+'/w/api.php');
    url.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',...params});
    return JSON.parse((await read(url,3*1024*1024,'application/json')).toString());
  }
  async function topic(query){
    const lang=/[가-힣]/.test(query)?'ko':'en';
    const article=await queryAPI({prop:'images',titles:query,redirects:'1',imlimit:'40'},lang+'.wikipedia.org');
    const titles=(article.query?.pages?.[0]?.images??[]).map(i=>i.title.replace(/^[^:]+:/,'File:'))
      .filter(t=>/\.(png|jpe?g|webp|gif)$/i.test(t)&&!/(icon|logo|infobox)/i.test(t)).slice(0,12);
    return titles.length?queryAPI({...metadata,titles:titles.join('|')}):null;
  }
  return {
    async search(query){
      if(typeof query!=='string'||!query.trim()||query.length>100)throw Error('Invalid search');
      query=query.trim();
      const cached=recent.get(query);
      if(cached&&cached.until>Date.now()&&cached.list.every(item=>choices.has(item.key)))return cached.list;
      const search={...metadata,generator:'search',gsrnamespace:'6'};
      let data=await queryAPI({...search,gsrsearch:query+' filetype:bitmap',gsrlimit:'32'});
      if(data.error?.code==='cirrussearch-too-busy-error'){
        await new Promise(resolve=>setTimeout(resolve,800));
        data=await queryAPI({...search,gsrsearch:query,gsrlimit:'12'});
        if(data.error?.code==='cirrussearch-too-busy-error')data=await topic(query)??data;
      }
      if(data.error)throw Error(data.error.code);
      const results=[];
      for(const page of (data.query?.pages??[]).sort((a,b)=>a.index-b.index)){
        const item=eligible(page);
        if(!item)continue;
        const key=randomUUID();
        choices.set(key,{...item,expires:Date.now()+900000});
        if(choices.size>512)choices.delete(choices.keys().next().value);
        results.push({key,credit:item.credit,preview:item.preview,size:item.size});
        if(results.length===16)break;
      }
      if(results.length){
        recent.set(query,{until:Date.now()+300000,list:results});
        if(recent.size>32)recent.delete(recent.keys().next().value);
      }
      return results;
    },
    async original(key){
      const item=choices.get(key);
      if(!item||item.expires<Date.now())throw Error('Expired selection');
      const bytes=await read(item.original,item.size,item.mime);
      if(bytes.length!==item.size||createHash('sha1').update(bytes).digest('hex')!==item.sha1)
        throw Error('Image changed');
      return {file:new File([bytes],'commons',{type:item.mime}),credit:item.credit};
    },
  };
}
