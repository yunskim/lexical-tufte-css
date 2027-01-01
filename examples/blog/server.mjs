import {commonsLibrary} from './commons.mjs';
import {createHash, randomBytes, randomUUID, timingSafeEqual} from 'node:crypto';
import {existsSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {readdir, lstat, readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

import {assetMime, FileAssetStore, FilePostRepository, FilePublicationStore, FileRecoveryStore} from '@lexical-tufte/adapter-fs';
import {AuthorizedRecoveryService, buildPublicSite, handleRecoveryRequest, PublicationService, renderPublicPreview} from '@lexical-tufte/blog';
import {validatePostRecordV2} from '@lexical-tufte/document';
import {referenceScore} from '@lexical-tufte/editor-ports';
import {renderArticle} from '@lexical-tufte/render';

const themeBase = new URL('.', import.meta.resolve('@lexical-tufte/theme/full-page.css'));
const dist = new URL('./dist/', import.meta.url);
const writerDist=new URL('./writer/dist/',import.meta.url);
const secured = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'self'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; require-trusted-types-for 'script'; trusted-types 'none'",
};
const adminCSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com";
const contentTypes = {css:'text/css', js:'text/javascript', woff:'font/woff', woff2:'font/woff2', xml:'application/xml', txt:'text/plain'};
const failure = (code,message) => ({ok:false, diagnostics:[{code,path:'$',message}]});
const success = value => ({ok:true, value, diagnostics:[]});
const secretDigest = text => createHash('sha256').update(text).digest();

function send(response,status,type,content,headers={}) {
  response.writeHead(status,{...secured,'Content-Type':type,...headers});
  response.end(content);
}

function sendAsset(request,response,{bytes,mimeType}){
  if(mimeType==='application/pdf')return send(response,200,mimeType,bytes,{
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'self'; base-uri 'none'",
  });
  if(!mimeType.startsWith('video/'))return send(response,200,mimeType,bytes);
  const headers={'Accept-Ranges':'bytes','Content-Length':bytes.length};
  const range=request.headers.range;
  if(!range)return send(response,200,mimeType,bytes,headers);
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  const start=match?.[1]?Number(match[1]):Math.max(0,bytes.length-Number(match?.[2]));
  const end=match?.[1]&&match[2]?Math.min(Number(match[2]),bytes.length-1):bytes.length-1;
  if(!match||start>end)return send(response,416,'text/plain','',{'Content-Range':'bytes */'+bytes.length});
  return send(response,206,mimeType,bytes.subarray(start,end+1),{...headers,
    'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+bytes.length});
}

// Only built resources reach this function. Never cache a draft, an HTML
// entry point, an API result, or anything from the user upload directory.
async function sendStatic(request,response,base,name,type){
  const hashed=/[-_][\w-]{8}\.(js|css|woff2?|ttf|png|svg)$/.test(name);
  const headers={'Cache-Control':hashed?'private, max-age=31536000, immutable':'private, max-age=3600',
    'Vary':'Accept-Encoding'};
  const accepts=(request.headers['accept-encoding']??'').split(',').some(token=>
    /^br(?:\s*;\s*q=(?:1(?:\.0+)?|0?\.\d*[1-9]\d*))?$/i.test(token.trim()));
  if(accepts&&/\.(css|js)$/.test(name)){
    const encoded=await readFile(new URL(name+'.br',base)).catch(()=>null);
    if(encoded)return send(response,200,type,encoded,{...headers,'Content-Encoding':'br'});
  }
  const file=await readFile(new URL(name,base)).catch(()=>null);
  return file?send(response,200,type,file,headers):send(response,404,'text/plain','Not found');
}

function json(response,result,status) {
  const code = result.diagnostics?.[0]?.code;
  const inferred = result.ok ? 200 : code?.endsWith('_CONFLICT') || code?.endsWith('_EXISTS') ? 409 :
    code?.endsWith('_NOT_FOUND') ? 404 : code?.endsWith('_ERROR') || code?.endsWith('_BUSY') ? 503 : 422;
  send(response,status??inferred,'application/json; charset=utf-8',JSON.stringify(result));
}

async function readBody(request,limit) {
  if (Number(request.headers['content-length']) > limit) throw Object.assign(Error('Request exceeds size limit'),{status:413});
  const chunks=[];
  let size=0;
  for await (const chunk of request.iterator({destroyOnReturn:false})) {
    size+=chunk.length;
    if (size>limit) {
      request.resume();
      throw Object.assign(Error('Request exceeds size limit'),{status:413});
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks,size);
}

async function readJSON(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json')
    throw Object.assign(Error('Expected application/json'),{status:415});
  const raw=await readBody(request,16*1024*1024);
  try {
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
    return value;
  } catch {
    throw Object.assign(Error('Invalid JSON object'),{status:400});
  }
}

export function makeDraft(input,stamp) {
  return {
    document:{
      schemaVersion:2, editorFormat:{engine:'lexical',formatVersion:1}, id:randomUUID(),
      locale:input.locale??'ko-KR', title:input.title, assets:[],
      lexicalState:{root:{type:'root',version:1,direction:null,format:'',indent:0,children:[{
        type:'tufte-section',version:1,direction:null,format:'',indent:0,children:[
          {type:'paragraph',version:1,direction:null,format:'',indent:0,textFormat:0,textStyle:'',children:[]},
        ],
      }]}},
    },
    metadata:{slug:input.slug,summary:'',tags:[],authors:['Editor'],status:'draft',createdAt:stamp,updatedAt:stamp,revision:1},
  };
}

export async function startBlog({dataDirectory, adminToken, port=0, host='127.0.0.1', requestOrigin, locale='ko-KR', customCSS='',
  useWriter=existsSync(new URL('index.html',writerDist)), title='Tufte Blog', timeZone='Asia/Seoul', baseURL, sessionLifetimeSeconds=3600}={}) {
  if (typeof adminToken !== 'string' || Buffer.byteLength(adminToken)<24)
    throw Error('Set a local admin token of at least 24 bytes.');
  const configuredOrigin=requestOrigin===undefined?undefined:new URL(requestOrigin);
  if (configuredOrigin && (configuredOrigin.username || configuredOrigin.password ||
      configuredOrigin.href!==configuredOrigin.origin+'/' ||
      (configuredOrigin.protocol!=='https:' &&
        (configuredOrigin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(configuredOrigin.hostname))))) {
    throw Error('Use a loopback HTTP or HTTPS origin without a path or credentials.');
  }
  if (host!=='127.0.0.1' && !configuredOrigin) throw Error('Set an explicit browser origin for this bind address.');
  const tokenDigest=secretDigest(adminToken);
  const repository=new FilePostRepository(resolve(dataDirectory,'posts'));
  const publication=new FilePublicationStore(repository);
  const publisher=new PublicationService(publication);
  const recovery=new AuthorizedRecoveryService(new FileRecoveryStore(repository),()=>true);
  const commons=commonsLibrary();
  const assets=new FileAssetStore(resolve(dataDirectory,'images'));
  const sessions=new Map();
  if (!Number.isSafeInteger(sessionLifetimeSeconds) || sessionLifetimeSeconds < 1 || sessionLifetimeSeconds > 86400)
    throw Error('Invalid administrator session lifetime');
  const maxAge=sessionLifetimeSeconds;
  let loginWindow=0, attempts=0;
  let origin;

  function session(request) {
    const key=request.headers.cookie?.split(';').map(cookie=>cookie.trim()).find(cookie=>cookie.startsWith('tufte_blog_session='))?.slice('tufte_blog_session='.length);
    const expires=key && sessions.get(key);
    if (!expires || expires <= Date.now()) {
      if (key) sessions.delete(key);
      return null;
    }
    return key;
  }
  const siteOptions=()=>({baseURL:baseURL??origin,title,timeZone});
  const assetName=source=>/^\/assets\/([a-f0-9]{64}\.(?:png|jpg|gif|webp|pdf|mp4|webm))$/.exec(source)?.[1];
  const assetExists=async source=>{
    const name=assetName(source);
    return Boolean(name && await assets.read(name));
  };

  // The blog host owns one writer. Compare and replace without yielding between them.
  const metadataPath=hash=>resolve(dataDirectory,hash+'.json');
  const checksum=body=>createHash('sha256').update(body).digest('hex');
  function metadata(hash) {
    try {
      const {body,checksum:version}=JSON.parse(readFileSync(metadataPath(hash),'utf8'));
      if(checksum(body)!==version)throw Error('Invalid image metadata');
      return {...JSON.parse(body),version};
    } catch(error) {
      if(error.code!=='ENOENT')throw error;
      return {title:'',collection:'',alt:'',version:''};
    }
  }
  async function listAssets(imagesOnly) {
    const directory=resolve(dataDirectory,'images');
    const images=[];
    let names;
    try { names=await readdir(directory); }
    catch(error){if(error.code==='ENOENT')return success([]);throw error;}
    for(const name of names){
      const src='/assets/'+name;
      if(!assetName(src))continue;
      const info=await lstat(resolve(directory,name));
      if(!info.isFile())continue;
      const [sha256,ext]=name.split('.');
      const mimeType=assetMime(ext);
      if(imagesOnly&&!mimeType.startsWith('image/'))continue;
      images.push({id:'upload-'+sha256,sha256,src,mimeType,
        byteLength:info.size,uploaded:info.mtimeMs,...metadata(sha256)});
    }
    return success(images.sort((a,b)=>b.uploaded-a.uploaded));
  }
  async function describeImage({src,title,alt,collection,version,initialize},imported) {
    const name=assetName(src);
    if(!name||![title,alt,collection].every(v=>typeof v==='string'&&v.length<=500)||
        !title.trim()||!await assets.read(name))return failure('INVALID_IMAGE','Check the asset and title.');
    const hash=name.split('.')[0];
    const current=metadata(hash);
    if(imported&&current.version){
      if(current.credit&&current.credit.source!==imported.source)
        return failure('CREDIT_CONFLICT','This image already has a different source. Check My assets.');
      if(current.credit)return success(current);
      ({title,alt,collection,version}=current);
    }
    if(initialize && current.version)return success(current);
    if(current.version!==version)
      return failure('IMAGE_CHANGED','Asset details changed. Refresh the library before editing.');
    const body=JSON.stringify({title:title.trim(),alt:alt.trim(),collection:collection.trim(),credit:imported??current.credit});
    const target=metadataPath(hash);
    const temp=target+'.'+randomUUID();
    writeFileSync(temp,JSON.stringify({body,checksum:checksum(body)}),{flag:'wx',mode:0o600});
    renameSync(temp,target);
    return success(metadata(hash));
  }

  async function adminAction(input) {
    const {action,id,revision,generation}=input;
    const stamp=new Date().toISOString();
    if(action==='commons-search'){
      try{return success(await commons.search(input.query));}
      catch{return failure('SEARCH_FAILED','Wikimedia Commons is unavailable. Try searching again.');}
    }
    if(action==='commons-import'){
      try{
        const {file,credit}=await commons.original(input.key);
        const asset=await assets.upload(file,{signal:new AbortController().signal,onProgress(){}});
        const details=await describeImage({src:asset.src,title:credit.title,alt:credit.title,
          collection:'Wikimedia Commons',version:''},credit);
        return details.ok?success({...asset,...details.value}):details;
      }catch{return failure('IMPORT_FAILED','Could not import the original. Search again or choose another image.');}
    }
    if (action==='images'||action==='assets') return listAssets(action==='images');
    if (action==='describe-image'||action==='describe-asset') return describeImage(input);
    if(action==='new-page'){
      const day=new Intl.DateTimeFormat('sv-SE',{timeZone}).format(new Date(stamp));
      return repository.insert(makeDraft({locale,title:locale==='en-US'?'Untitled':'제목 없음',slug:'page-'+day+'-'+randomBytes(6).toString('hex')},stamp));
    }
    if (action==='create') return repository.insert(makeDraft(input,stamp));
    if(action==='post-links'||action==='references'){
      const inline=action==='references';
      const kinds=inline?(input.target?[input.target.kind]:input.query?.kinds??['document','asset']):['document'];
      if(!Array.isArray(kinds))return failure('INVALID_QUERY','Invalid reference types.');
      const published=kinds.includes('document')?await publication.listPublic():success([]);
      if(!published.ok)return published;
      const text=String(input.query?.text??'').slice(0,200);
      const results=published.value.flatMap(({slug,publication:{snapshot:{post}}})=>{
        const {title,id:postId}=post.document;
        if(postId===id)return [];
        const url='/posts/'+encodeURIComponent(slug)+'/';
        const score=referenceScore(text,title,[slug,...post.metadata.tags,post.metadata.summary].join(' '));
        return [{namespace:'blog',kind:'document',id:postId,title,url,description:slug,score}];
      });
      if(inline&&kinds.includes('asset')){
        const assets=await listAssets(false);
        if(!assets.ok)return assets;
        for(const asset of assets.value){
          const title=asset.title||asset.alt||asset.src.split('/').pop().slice(0,12);
          const score=referenceScore(text,title,[asset.collection,asset.alt,asset.mimeType].join(' '));
          results.push({namespace:'blog',kind:'asset',id:asset.id,title,url:asset.src,description:asset.collection,score,...(input.target?{asset}:{})});
        }
      }
      if(input.target)return success(results.find(item=>inline?
        item.id===input.target.id&&item.kind===input.target.kind&&item.namespace===input.target.namespace:
        item.id===input.target)??null);
      const matches=results.filter(item=>Number.isFinite(item.score)).sort((a,b)=>a.score-b.score);
      const offset=Math.max(0,Number(input.query?.cursor)||0);
      return success({items:matches.slice(offset,offset+20),nextCursor:offset+20<matches.length?String(offset+20):null});
    }
    if (action==='list') return repository.listDrafts();
    if (action==='open') {
      const draft=await repository.readDraft(id);
      const head=await publication.readState(id);
      if (!draft.ok) return draft;
      if (!head.ok) return head;
      const snapshots=await repository.inspect(id, entry=>success(entry.history.map(item=>({
        id:item.snapshotId,revision:item.snapshot.publishedRevision,publishedAt:item.snapshot.publishedAt,
      }))));
      return snapshots.ok?success({draft:draft.value,head:head.value,snapshots:snapshots.value}):snapshots;
    }
    if (action==='rename') return repository.renameSlug(id,input.slug,revision,stamp);
    if (action==='delete') return repository.deleteDraft(id,revision);
    if (action==='backup') return repository.backup(id);
    if (action==='restore-draft') return repository.restoreBackup(id,input.backup,revision);
    if (action==='unpublish') return publisher.unpublish(id,{expectedGeneration:generation,authorize:async()=>true});
    if (action==='restore-publication') return publisher.restore(id,input.snapshotId,{expectedGeneration:generation,authorize:async()=>true,assetExists});
    if (action==='publish') {
      const head=await publication.readState(id);
      if (!head.ok) return head;
      // Use a strictly increasing instant even for consecutive operations in one tick.
      const publishedAt=new Date(Math.max(Date.now(),head.value.publishedAt?Date.parse(head.value.publishedAt)+1:0)).toISOString();
      return publisher.publish(id,{expectedRevision:revision,expectedGeneration:generation,publishedAt,assetExists});
    }
    if (action==='save'||action==='preview') {
      const current=await repository.readDraft(id);
      if (!current.ok) return current;
      if (input.document?.id!==id) return failure('DOCUMENT_ID_MISMATCH','Document identity changed');
      const checked=validatePostRecordV2({
        document:input.document,
        metadata:{...current.value.metadata,summary:input.summary,tags:input.tags,updatedAt:stamp,revision:revision+1},
      });
      if (!checked.ok) return checked;
      if (action==='save') return repository.compareAndSwap(checked.value,revision);
      const {editorFormat,schemaVersion,...document}=checked.value.document;
      const rendered=renderArticle({...document,schemaVersion:1});
      return rendered.ok?success(renderPublicPreview(document.title,rendered.html,siteOptions())):rendered;
    }
    return failure('INVALID_ACTION','Unknown editing action');
  }

  const server=createServer({requestTimeout:20_000},async(request,response)=>{
    try {
      if (request.headers.host !== new URL(origin).host || !request.url?.startsWith('/') || request.url.startsWith('//'))
        return send(response,400,'text/plain','Unexpected request target');
      const path=new URL(request.url,origin).pathname;
      const method=request.method;
      if (path==='/healthz' && method==='GET') {
        const state=await publication.listPublic();
        return send(response,state.ok?200:503,'text/plain; charset=utf-8',state.ok?'OK\n':'Unavailable\n');
      }
      const admin=session(request);
      if (path==='/admin/login' && method==='POST') {
        if (request.headers.origin!==origin) return json(response,failure('ORIGIN_DENIED','Origin was denied'),403);
        const now=Date.now();
        if (now-loginWindow>=60_000){loginWindow=now;attempts=0;}
        if (++attempts>20) return json(response,failure('LOGIN_THROTTLED','Try again later'),429);
        const {token}=await readJSON(request);
        if (typeof token!=='string'||!timingSafeEqual(tokenDigest,secretDigest(token)))
          return json(response,failure('LOGIN_DENIED','Invalid credentials'),403);
        if (admin) sessions.delete(admin);
        for (const [key,expiry] of sessions) if (expiry<=now) sessions.delete(key);
        if (sessions.size>=128) return json(response,failure('SESSION_LIMIT','Too many active sessions'),429);
        const key=randomBytes(32).toString('hex');
        sessions.set(key,now+maxAge*1000);
        const secure=configuredOrigin?.protocol==='https:'?'; Secure':'';
        return send(response,200,'application/json',JSON.stringify(success(true)),
          {'Set-Cookie':'tufte_blog_session='+key+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+maxAge+secure});
      }
      if (path==='/admin/api'||path==='/admin/upload'||path.startsWith('/admin/recovery/')) {
        if (!admin) return json(response,failure('AUTH_REQUIRED','Authentication required'),401);
        if (method!=='GET'&&request.headers.origin!==origin)
          return json(response,failure('ORIGIN_DENIED','Origin was denied'),403);
        if (path==='/admin/api'&&method==='GET') return json(response,success(true));
        if (path==='/admin/api'&&method==='POST') return json(response,await adminAction(await readJSON(request)));
        if (path==='/admin/upload'&&method==='POST') {
          try {
            const bytes=await readBody(request,10*1024*1024);
            const file=new File([bytes],'upload',{type:request.headers['content-type']??''});
            const abort=new AbortController();
            response.once('close',()=>abort.abort());
            return json(response,success(await assets.uploadAsset(file,{signal:abort.signal,onProgress(){}})));
          } catch(error) {
            return json(response,failure('UPLOAD_REJECTED','Asset upload failed: verify format, size and storage'),error.status??422);
          }
        }
        const route=/^\/admin\/recovery\/([A-Za-z0-9_-]+)(?:\/([A-Za-z0-9_-]+))?$/.exec(path);
        if(route&&['GET','PUT','DELETE'].includes(method)){
          const result=await handleRecoveryRequest(recovery,{
            method,postId:route[1],sessionId:route[2],body:method==='GET'?undefined:await readJSON(request),
          });
          return json(response,result.body,result.status);
        }
        return json(response,failure('METHOD_DENIED','Unsupported method'),405);
      }
      if (method!=='GET') return send(response,405,'text/plain','Method not allowed');
      if(useWriter && path.startsWith('/admin/writer/')){
        if(!admin)return send(response,401,'text/plain','Please sign in again.');
        const name=path.slice('/admin/writer/'.length)||'index.html';
        if(name==='custom.css')return send(response,200,'text/css; charset=utf-8',customCSS);
        const policy=adminCSP.replace("img-src 'self' blob:", "font-src 'self' data:; img-src 'self' data: blob:").replace("frame-ancestors 'none'","frame-ancestors 'self'");
        if(name==='index.html'){
          const html=await readFile(new URL(name,writerDist),'utf8');
          return send(response,200,'text/html; charset=utf-8',html.replace('</head>',
            (customCSS?'<link rel="stylesheet" href="/admin/writer/custom.css">':'')+
            '<style>html body{padding:0;background:var(--tufte-paper)}body .editor-shell{margin:0 auto;width:100%;box-shadow:none}body .tufte-document .ContentEditable__root{min-height:55vh;box-sizing:border-box}</style></head>'),
            {'Content-Security-Policy':policy});
        }
        if(!/^(?:assets\/[\w.-]+\.(?:js|css|woff2?|ttf|svg|png)|tufte-sample\/(?:fonts|et-book\/[\w-]+)\/[\w.-]+\.(?:woff2?|css)|lexical-tufte-css\.svg)$/.test(name))
          return send(response,404,'text/plain','Not found');
        const type={...contentTypes,svg:'image/svg+xml',ttf:'font/ttf',png:'image/png'}[name.split('.').at(-1)];
        return sendStatic(request,response,writerDist,name,type);
      }
      if (path==='/admin/') {
        return send(response,200,'text/html; charset=utf-8',(await readFile(new URL('index.html',dist),'utf8')).replace('<html ','<html '+(useWriter?'data-writer ':'')+(admin?'data-session ':'')),
          {'Content-Security-Policy':adminCSP.replace("img-src 'self' blob:", "img-src 'self' blob: https://thumb.wikimedia.org https://upload.wikimedia.org")});
      }
      const managed=/^\/admin\/assets\/([A-Za-z0-9_-]+\.(?:js|css))$/.exec(path);
      const theme=/^\/theme\/([a-z-]+\.css|fonts\/[a-z-]+\.(?:woff2|css)|et-book\/[a-z-]+\/[a-z-]+\.woff)$/.exec(useWriter&&admin&&path.startsWith('/tufte-sample/')?path.replace('/tufte-sample/','/theme/'):path);
      if (managed || theme) {
        const filename=managed?managed[1]:theme[1];
        if(managed||path.startsWith('/tufte-sample/')||filename.endsWith('.woff2')||filename.endsWith('.woff'))
          return sendStatic(request,response,managed?new URL('assets/',dist):themeBase,filename,contentTypes[filename.split('.').at(-1)]);
        const file=await readFile(new URL(filename,themeBase)).catch(()=>null);
        if(file&&filename==='full-page.css'&&customCSS)return send(response,200,'text/css; charset=utf-8',file.toString()+'\n'+customCSS);
        return file ? send(response,200,contentTypes[filename.split('.').at(-1)],file) : send(response,404,'text/plain','Not found');
      }
      const posts=await publication.listPublic();
      if (!posts.ok) return send(response,503,'text/plain','Publication temporarily unavailable');
      const name=assetName(path);
      if (name) {
        const publicAsset=posts.value.some(post=>post.publication.snapshot.assetSources.includes(path));
        const image=publicAsset||admin?await assets.read(name):null;
        return image?sendAsset(request,response,image):send(response,404,'text/plain','Not found');
      }
      const slugPath=/^\/posts\/([^/]+)\/$/.exec(path);
      if(slugPath){
        const slug=decodeURIComponent(slugPath[1]);
        const resolved=await publication.resolveSlug(slug);
        if(resolved.ok && path!=='/posts/'+encodeURIComponent(resolved.value.slug)+'/')
          return send(response,308,'text/plain','Post moved',{'Location':'/posts/'+encodeURIComponent(resolved.value.slug)+'/'});
      }
      const output=buildPublicSite(posts.value,{...siteOptions(),editorLinks:!!admin}).get(path);
      if(output===undefined) return send(response,404,'text/plain','Not found');
      const headers=slugPath&&output.includes('<iframe src="/assets/')?{
        'Content-Security-Policy':secured['Content-Security-Policy'].replace('frame-src ',"frame-src 'self' "),
      }:{};
      send(response,200,(contentTypes[path.split('.').at(-1)]??'text/html')+'; charset=utf-8',output,headers);
    } catch (error) {
      if (!response.headersSent) json(response,failure('REQUEST_FAILED','Request could not be completed'),error.status??500);
      else response.destroy();
    }
  });
  await new Promise((accept,reject)=>{
    server.once('error',reject);
    server.listen(port,host,()=>{origin=configuredOrigin?.origin??'http://127.0.0.1:'+server.address().port;accept();});
  });
  let closePromise;
  return {origin,port:server.address().port,
    close:()=>closePromise??=new Promise((accept,reject)=>server.close(error=>error?reject(error):accept()))};
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const tokenFile=process.env.TUFTE_BLOG_ADMIN_TOKEN_FILE;
  if (tokenFile && process.env.TUFTE_BLOG_ADMIN_TOKEN) throw Error('Configure one administrator token source.');
  const adminToken=tokenFile?(await readFile(tokenFile,'utf8')).trimEnd():process.env.TUFTE_BLOG_ADMIN_TOKEN;
  const app=await startBlog({dataDirectory:process.env.TUFTE_BLOG_DATA??'.blog-data',
    adminToken,port:Number(process.env.TUFTE_BLOG_PORT??5192),host:process.env.TUFTE_BLOG_HOST,
    requestOrigin:process.env.TUFTE_BLOG_ORIGIN,baseURL:process.env.TUFTE_BLOG_BASE_URL});
  const shutdown=()=>{app.close().catch(error=>{console.error(error.message);process.exitCode=1;});};
  process.once('SIGTERM',shutdown);
  process.once('SIGINT',shutdown);
  console.log(app.origin);
}
