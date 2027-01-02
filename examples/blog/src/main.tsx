import {BlogNavigation} from './BlogNavigation';
import {defaultAssetCaption,referenceScore} from '@lexical-tufte/editor-ports';
import {lazy, Suspense, useEffect, useRef, useState, type FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {canonicalizeDocument,validateDocument, type PostRecordV2, type TufteDocument} from '@lexical-tufte/document';
import '@lexical-tufte/editor-react/styles.css';
import {AssetLibrary,type Asset,type Quilt} from './AssetLibrary';
import {PostLinks} from './PostLinks';
import {BlogWriter,type Writer} from './BlogWriter';
import './style.css';
const requestedPost=new URLSearchParams(location.search).get('edit');
const resume=!!requestedPost&&document.documentElement.hasAttribute('data-session');
const useWriter=document.documentElement.hasAttribute('data-writer');

const TufteEditor = lazy(async () => {
  const editor = await import('@lexical-tufte/editor-react');
  return {default: editor.TufteEditor};
});

type Entry = {
  draft: PostRecordV2;
  head: {generation: number; snapshotId: string | null};
  snapshots: {id: string; revision: number; publishedAt: string}[];
};
type RecordData = {document: TufteDocument; summary: string; tags: string};
const toLegacy = ({editorFormat, schemaVersion, ...document}: PostRecordV2['document']): TufteDocument =>
  ({...document, schemaVersion: 1});

const tagsOf=(tags:string)=>tags.split(',').map(tag=>tag.trim()).filter(Boolean);
function payload(draft:RecordData){
  return {document:{...draft.document,schemaVersion:2,editorFormat:{engine:'lexical',formatVersion:1}},
    summary:draft.summary,tags:tagsOf(draft.tags)};
}
function matches(draft:RecordData,post:PostRecordV2){
  if(draft.summary!==post.metadata.summary||JSON.stringify(tagsOf(draft.tags))!==JSON.stringify(post.metadata.tags))return false;
  const a=canonicalizeDocument(draft.document);
  const b=canonicalizeDocument(toLegacy(post.document));
  return a.ok&&b.ok&&a.value===b.value;
}
const pendingKey=(id:string)=>'blog.pending.'+id;
function forget(id:string){
  try{sessionStorage.removeItem(pendingKey(id));}catch{/* Storage may be disabled. */}
}
function readPending(id:string):{revision:number;draft:RecordData}|undefined{
  try{
    const copy=JSON.parse(sessionStorage.getItem(pendingKey(id))||'null');
    if(copy&&copy.draft.document.id===id&&validateDocument(copy.draft.document).ok&&
      typeof copy.draft.summary==='string'&&typeof copy.draft.tags==='string')return copy;
  }catch{/* Storage may be disabled. */}
}

async function request<T>(url: string, input: unknown, signal?:AbortSignal): Promise<T> {
  const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal});
  const result = await response.json();
  if(response.status===401)throw Error('Sign in again in another tab, then retry.');
  if(result.diagnostics?.[0]?.code==='REVISION_CONFLICT')throw new RevisionConflict('This draft changed elsewhere.');
  if (!result.ok) throw Error(result.diagnostics?.[0]?.message ?? 'Request failed');
  return result.value;
}

class RevisionConflict extends Error {}
const api = <T,>(action:string,payload:object={})=>request<T>('/admin/api',{action,...payload});

async function uploadAsset(file:File):Promise<Asset>{
  const response=await fetch('/admin/upload',{method:'POST',headers:{'Content-Type':file.type},body:file});
  const result=await response.json();
  if(!result.ok)throw Error(result.diagnostics[0]?.message??'Upload failed');
  return result.value;
}

function BlogEditor() {
  const writer=useRef<Writer|null>(null);
  const [writerKey,setWriterKey]=useState(0);
  const [writerError,setWriterError]=useState('');
  const [writerReady,setWriterReady]=useState(false);
  const blocked=useWriter&&(!writerReady||!!writerError);
  function resetWriter(){
    setWriterReady(false);setWriterError('');setWriterKey(key=>key+1);
  }
  const [signedIn,setSignedIn]=useState(resume);
  const [token,setToken]=useState('');
  const [posts,setPosts]=useState<PostRecordV2[]>([]);
  const [entry,setEntry]=useState<Entry>();
  const [draft,setDraft]=useState<RecordData>();
  const [newPage,setNewPage]=useState('');
  const [newSlug,setNewSlug]=useState('');
  const [snapshot,setSnapshot]=useState('');
  const [preview,setPreview]=useState('');
  const [recoveryCopies,setRecoveryCopies]=useState<{sessionId:string;savedAt:string;baseRevision:number}[]>([]);
  const [recoveryChoice,setRecoveryChoice]=useState('');
  const recoveryState=useRef(new Map<string,{sessionId:string;sequence:number}>());
  const [notice,setNotice]=useState('');
  const [locked,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState('');
  const [conflict,setConflict]=useState(false);
  const [autosaved,setAutosaved]=useState(false);
  const [review,setReview]=useState(false);
  const inFlight=useRef(false);
  const since=useRef(0);
  const busy=locked||saving;
  const [failed,setFailed]=useState(false);
  const postDialog=useRef<HTMLDialogElement>(null);
  const titleField=useRef<HTMLInputElement>(null);
  const tokenField=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    if(entry && titleField.current) {
      titleField.current.focus({preventScroll:true});
      titleField.current.scrollIntoView({block:'nearest'});
    }
  },[entry?.draft.document.id]);

  async function perform(operation:()=>Promise<string>) {
    if(busy||inFlight.current)return;
    setBusy(true);
    setFailed(false);
    setNotice('Working…');
    try {setNotice(await operation());}
    catch(error){
      setFailed(true);
      setNotice(error instanceof Error?error.message:String(error));
      if(!signedIn)tokenField.current?.focus();
    }
    finally{setBusy(false);}
  }
  async function load(id:string,keepEditor=false) {
    const next=await api<Entry>('open',{id});
    if(!keepEditor)resetWriter();
    setEntry(next);
    const data={document:toLegacy(next.draft.document),summary:next.draft.metadata.summary,tags:next.draft.metadata.tags.join(', ')};
    const pending=!keepEditor&&id!==entry?.draft.document.id?readPending(id):undefined;
    const recover=pending&&!matches(pending.draft,next.draft)&&
      confirm('Restore unsaved changes from this tab? Cancel discards this local copy.');
    setDraft(recover?pending.draft:data);
    setReview(!!recover&&pending.revision!==next.draft.metadata.revision);
    if(!recover)forget(id);
    setSaveError('');setConflict(false);setAutosaved(false);since.current=0;
    if(!keepEditor||next.draft.metadata.slug!==entry?.draft.metadata.slug)setNewSlug(next.draft.metadata.slug);
    setSnapshot('');
    setRecoveryChoice('');
    setRecoveryCopies([]);
    setPreview('');
  }
  const reload=async()=>setPosts(await api<PostRecordV2[]>('list'));
  async function openRequested(){
    const list=await api<PostRecordV2[]>('list');
    setPosts(list);
    if(!requestedPost)return 'Signed in.';
    history.replaceState(null,'','/admin/');
    const post=list.find(item=>item.metadata.slug===requestedPost);
    if(!post)throw Error('This post has moved or is no longer available.');
    await load(post.document.id);
    return 'Draft loaded.';
  }
  useEffect(()=>{if(resume)void perform(openRequested);},[]);
  function login(event:FormEvent) {
    event.preventDefault();
    void perform(async()=>{
      await request('/admin/login',{token});
      setToken('');
      setSignedIn(true);
      return openRequested();
    });
  }
  function create() {
    if(!canLeave())return;
    void perform(async()=>{
      await flush();
      if(entry)forget(entry.draft.document.id);
      const post=await api<PostRecordV2>('new-page');
      setNewPage(post.document.id);
      await reload();
      await load(post.document.id);

      return 'Draft created.';
    });
  }
  function action(name:string, label:string, extra:object={}) {
    if (!entry || !draft) return;
    const id=entry.draft.document.id;
    const revision=entry.draft.metadata.revision;
    const generation=entry.head.generation;
    void perform(async()=>{
      const output=await api<unknown>(name,{
        id,revision,generation,...payload(draft),...extra,
      });
      if(name==='preview'){setPreview(String(output));return label;}
      if(name==='backup'){
        const href=URL.createObjectURL(new Blob([JSON.stringify(output,null,2)],{type:'application/json'}));
        const link=document.createElement('a');
        link.href=href;link.download=id+'.backup.json';link.click();
        window.setTimeout(()=>URL.revokeObjectURL(href),1000);
        return label;
      }
      await reload();
      if(name==='delete'){forget(id);setEntry(undefined);setDraft(undefined);setPreview('');}
      else if(name==='unpublish'||name==='restore-publication'){
        const updated=await api<Entry>('open',{id});
        setEntry({...entry,head:updated.head,snapshots:updated.snapshots});
      }else await load(id,name!=='restore-draft');
      return label;
    });
  }

  function insertAsset(asset:Asset,alt:string,quilt?:Quilt){
    const image=asset.mimeType.startsWith('image/');
    const description=defaultAssetCaption({title:asset.title,caption:asset.caption,alt});
    setPreview('');
    setFailed(false);
    if(useWriter){
      if(!writer.current)throw Error('Wait for the editor to open.');
      writer.current.insert(asset,alt,asset.credit,quilt,description);
      setNotice(image?'Image added.':'Asset added.');
      return;
    }
    setNotice(image?'Image added.':'Asset added.');
      setDraft(current=>{
        if(!current)return current;
        const document=structuredClone(current.document);
        const section=[...document.lexicalState.root.children].reverse().find(node=>node.type==='tufte-section');
        if(!section || !('children' in section))return current;
        if(image&&!document.assets.some(item=>item.id===asset.id)){
          document.assets.push({id:asset.id,src:asset.src,mimeType:asset.mimeType,sha256:asset.sha256,byteLength:asset.byteLength});
        }
        const credit=asset.credit;
        const text=(text:string)=>({type:'text',version:1,text,format:0,detail:0,mode:'normal',style:''} as const);
        const link=(url:string,label:string)=>({type:'link' as const,version:1 as const,url,children:[text(label)],direction:null,indent:0,format:'' as const,rel:null,target:null,title:null});
        if(!image){
          section.children.push({type:'paragraph',version:1,direction:null,format:'',indent:0,children:[link(asset.src,alt)]});
          return {...current,document};
        }
        const caption=[{type:'tufte-caption' as const,version:1 as const,direction:null,indent:0,format:'' as const,
          children:[text(description)]}];
        const notes=credit?[{type:'tufte-marginnote' as const,noteId:'credit-'+crypto.randomUUID(),version:1 as const,direction:null,indent:0,format:'' as const,
          children:[text(credit.author+' · '),link(credit.source,credit.title+' (Wikimedia Commons)'),text(' · '),link(credit.licenseUrl,credit.license)]}]:[];
        section.children.push({type:'tufte-figure',version:1,width:'body',direction:null,format:'',indent:0,children:[
          ...notes,
          {type:quilt?'tufte-imagequilt':'tufte-inline-image',version:1,src:asset.src,assetId:asset.id,alt,...quilt},...caption,
        ]});
        return {...current,document};
      });
  }

  function recoveryAction(action:'save'|'list'|'restore') {
    if(!entry||!draft)return;
    const postId=entry.draft.document.id;
    const url='/admin/recovery/'+postId;
    void perform(async()=>{
      if(action==='save'){
        const previous=recoveryState.current.get(postId)??{sessionId:crypto.randomUUID(),sequence:0};
        const body={postId,sessionId:previous.sessionId,expectedSequence:previous.sequence,sequence:previous.sequence+1,
          baseRevision:entry.draft.metadata.revision,savedAt:new Date().toISOString(),payload:JSON.stringify(draft)};
        const reply=await fetch(url+'/'+previous.sessionId,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        const result=await reply.json();
        if(!result.ok)throw Error(result.diagnostics[0]?.message??'Recovery save failed');
        recoveryState.current.set(postId,{sessionId:previous.sessionId,sequence:body.sequence});
        return 'Private recovery saved.';
      }
      const reply=await fetch(action==='list'?url:url+'/'+encodeURIComponent(recoveryChoice));
      const result=await reply.json();
      if(!result.ok)throw Error(result.diagnostics[0]?.message??'Recovery could not be read');
      if(action==='list'){
        setRecoveryCopies(result.value);
        setRecoveryChoice('');
        return 'Private recovery copies loaded.';
      }
      const copy=result.value;
      if(!copy)throw Error('Recovery is unavailable.');
      const payload=JSON.parse(copy.payload) as RecordData;
      const checked=validateDocument(payload?.document);
      if(!checked.ok||checked.document.id!==postId||typeof payload.summary!=='string'||typeof payload.tags!=='string')
        throw Error('Recovery does not match this post.');
      if(!confirm('Replace the current editor buffer with recovery from revision '+copy.baseRevision+'?'))return 'Recovery canceled.';
      resetWriter();
      setReview(true);
      setDraft({...payload,document:checked.document});
      setPreview('');
      return 'Recovery loaded into the editor. Save to create a new draft revision.';
    });
  }

  const addressChanged=!!entry&&entry.draft.metadata.slug!==newSlug;
  const dirty=!!writerError||!!(draft&&entry&&!matches(draft,entry.draft));
  function canLeave(){
    if(writerError||(review&&dirty)){
      setFailed(true);setNotice('Resolve the draft or save it before switching posts.');
      postDialog.current?.close();return false;
    }
    return !addressChanged||confirm('Leave without applying the new address?');
  }

  // Acknowledge only the submitted revision. The live editor may already be ahead.
  async function flush(){
    if(!dirty||!draft||!entry)return;
    const id=draft.document.id;
    const saved=await request<PostRecordV2>('/admin/api',{action:'save',id,revision:entry.draft.metadata.revision,...payload(draft)},AbortSignal.timeout(30000));
    setEntry(current=>current?.draft.document.id===id?{...current,draft:saved}:current);
    setPosts(items=>items.map(item=>item.document.id===id?saved:item));
    setSaveError('');setAutosaved(true);
  }
  useEffect(()=>{
    if(!entry||!draft)return;
    const id=draft.document.id;
    if(!dirty&&!saving){forget(id);setConflict(false);setSaveError('');setReview(false);since.current=0;return;}
    if(!review){
      try{sessionStorage.setItem(pendingKey(id),JSON.stringify({revision:entry.draft.metadata.revision,draft}));}
      catch{/* Keep the unload guard and server save when storage is unavailable. */}
    }
    if(busy||blocked||review||conflict)return;
    if(!since.current)since.current=Date.now();
    let active=true;
    const save=()=>{
      if(!active||inFlight.current)return;
      inFlight.current=true;since.current=0;setSaving(true);
      void flush().catch(error=>{
        if(error instanceof RevisionConflict){
          setConflict(true);
          setSaveError('Draft not saved. This post changed elsewhere. Save a private recovery copy under Versions and recovery, then reopen the post.');
          return;
        }
        setSaveError('Draft not saved. '+String(error)+' Check the connection or save a private recovery copy.');
      }).finally(()=>{inFlight.current=false;setSaving(false);});
    };
    const timer=setTimeout(save,saveError?15000:Math.min(1000,Math.max(0,since.current+5000-Date.now())));
    const hide=()=>{if(document.hidden)save();};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('online',save);
    return()=>{active=false;clearTimeout(timer);document.removeEventListener('visibilitychange',hide);window.removeEventListener('online',save);};
  },[entry,draft,dirty,busy,blocked,review,saveError,saving,conflict]);
  useEffect(()=>{
    if(!dirty&&!saving&&!addressChanged)return;
    const protect=(event:BeforeUnloadEvent)=>{event.preventDefault();};
    window.addEventListener('beforeunload',protect);
    return()=>window.removeEventListener('beforeunload',protect);
  },[dirty,saving,addressChanged]);
  const [reading,setReading]=useState(false);
  useEffect(()=>{
    if(!reading||!entry||busy)return;
    if(dirty||failed){setReading(false);return;}
    location.assign('/posts/'+encodeURIComponent(entry.draft.metadata.slug)+'/');
  },[reading,entry,busy,dirty,failed]);
  function readPublished(){
    if(addressChanged||!canLeave())return;
    void perform(async()=>{
      await flush();
      setReading(true);
      return 'Opening published post…';
    });
  }
  function openPosts(){
    postDialog.current?.showModal();
    postDialog.current?.querySelector('input')?.focus();
  }
  function choosePost(id:string){
    setPostSearch('');
    if(entry?.draft.document.id===id){postDialog.current?.close();return;}
    if(!canLeave())return;
    postDialog.current?.close();
    void perform(async()=>{await flush();if(entry)forget(entry.draft.document.id);await load(id);return 'Draft loaded.';});
  }
  const [postSearch,setPostSearch]=useState('');
  const visiblePosts=postSearch.trim()?posts.filter(({document,metadata})=>
    Number.isFinite(referenceScore(postSearch,document.title,[metadata.slug,metadata.summary,...metadata.tags].join(' ')))):posts;
  const fallbackReferences=useRef<HTMLDialogElement>(null);
  function insertPost(url:string,title:string){
    setDraft(current=>{
      if(!current)return current;
      const document=structuredClone(current.document);
      const section=document.lexicalState.root.children.at(-1);
      if(section?.type!=='tufte-section')return current;
      section.children.push({type:'paragraph',version:1,direction:null,format:'',indent:0,children:[
        {type:'link',version:1,direction:null,format:'',indent:0,url,target:null,title:null,rel:null,
          children:[{type:'text',version:1,text:title,detail:0,format:0,mode:'normal',style:''}]}]});
      return {...current,document};
    });
    setPreview('');fallbackReferences.current?.close();
  }
  const postList=<aside>
    <div className="actions post-navigation"><h2 id="posts-heading">Posts</h2>
      {!entry&&<AssetLibrary api={api} upload={uploadAsset} disabled={busy}/>}
      {entry?<button onClick={()=>postDialog.current?.close()}>Close</button>:
        <button className="primary" disabled={busy} onClick={create}>New page</button>}
    </div>
    <label className="post-search">Search posts
      <input type="search" placeholder="Title, slug, tag or summary" value={postSearch}
        onChange={event=>setPostSearch(event.target.value)}
        onKeyDown={event=>{
          if(event.nativeEvent.isComposing)return;
          if(event.key==='Enter'&&visiblePosts.length===1&&!busy)choosePost(visiblePosts[0].document.id);
          if(event.key==='ArrowDown'&&visiblePosts.length){
            event.preventDefault();
            event.currentTarget.closest('aside')?.querySelector<HTMLButtonElement>('ul button')?.focus();
          }
        }}/>
    </label>
    {!visiblePosts.length&&<p role="status">{posts.length?'No matching posts.':'No posts yet.'}</p>}
    <ul>{visiblePosts.map(post=><li key={post.document.id}>
      <button aria-current={entry?.draft.document.id===post.document.id?'true':undefined}
        disabled={busy} type="button" onClick={()=>choosePost(post.document.id)}>{post.document.title}</button>
    </li>)}</ul>
  </aside>;
  const quiet=entry&&!failed&&(notice==='Draft loaded.'||notice==='Draft created.');
  const state=saving?'Saving…':dirty?(review?'Review changes':saveError?'Not saved':'Unsaved changes'):
    autosaved?'Draft saved':entry?.head.snapshotId?'Published post':'Private draft';
  return <main className={entry?'blog-admin writing':signedIn?'blog-admin':'blog-admin login'}>
    <link rel="stylesheet" href="/theme/editor.css"/>
    {entry&&signedIn?<>
      <h1 className="sr-only">Blog editor</h1>
      <BlogNavigation id={entry.draft.document.id} order={posts.map(post=>post.document)}
        busy={busy} locked={busy||dirty||blocked||reading||conflict} status={state} saved={!dirty&&!saving}
        open={openPosts} find={openPosts} choose={choosePost} reload={()=>location.reload()}
        read={entry.head.snapshotId&&<button type="button" disabled={busy||blocked||addressChanged||reading||conflict} onClick={readPublished}>Read</button>}>
        <AssetLibrary api={api} upload={uploadAsset} disabled={busy} insert={draft&&!blocked?insertAsset:undefined}/>
        <button className="primary" disabled={busy} onClick={create}>New page</button>
        {!entry.head.snapshotId&&<a href="/">View public site</a>}
      </BlogNavigation>
    </>:<header><h1>Blog editor</h1><a href="/">View public site</a></header>}
    <p className={quiet?"sr-only":"notice"} id="notice" role="status" data-error={failed}>{failed?'Error: ':''}{notice}</p>
    {entry&&dirty&&saveError&&<p className="notice" role="alert" data-error="true">{saveError}</p>}
    {entry&&dirty&&review&&<p className="notice">Review this recovery copy. Autosave is paused until you choose Save draft.</p>}
    {!signedIn ? <form onSubmit={login}>
      <label>Admin token <input ref={tokenField} type="password" name="token" autoComplete="current-password"
        aria-invalid={failed} aria-describedby="notice" value={token}
        onChange={event=>{setToken(event.target.value);if(failed){setFailed(false);setNotice('');}}} required/></label>
      <button className="primary" disabled={busy}>Sign in</button>
    </form> : <>
      <div className={entry?"workspace":"workspace library"}>
        {entry?<dialog className="post-dialog" onClose={()=>setPostSearch('')} ref={postDialog} aria-labelledby="posts-heading">
          {postList}
        </dialog>:postList}
        {entry && draft && <section>
          {useWriter?<>
            {!writerReady&&!writerError&&<p>Loading editor…</p>}
            {writerError&&<p role="alert" className="danger">{writerError}</p>}
            <BlogWriter request={request} key={writerKey} selectTitle={newPage===draft.document.id&&entry.draft.metadata.revision===1} value={draft.document} handle={writer} locked={locked}
              change={(doc,error)=>{
                setWriterReady(true);setWriterError(error||'');
                if(doc)setDraft(current=>current&&current.document.id===doc.id?{...current,document:doc}:current);
              }}/>
          </>:<>
          <div className="actions">
            <button type="button" disabled={locked} onClick={()=>{
              fallbackReferences.current?.showModal();
              fallbackReferences.current?.querySelector('input')?.focus();
            }}>Insert reference</button>
          </div>
          <dialog ref={fallbackReferences} className="post-dialog" aria-label="Insert reference">
            <button type="button" onClick={()=>fallbackReferences.current?.close()}>Close</button>
            <PostLinks id={entry.draft.document.id} request={request} insert={insertPost}/>
          </dialog>
          <label>Post title <input ref={titleField} disabled={locked} value={draft.document.title} onChange={event=>setDraft({...draft,document:{...draft.document,title:event.target.value}})}/></label>
          <div className="editor-host tufte-editor-theme" inert={locked}>
            <Suspense fallback={<p>Loading editor…</p>}>
              <TufteEditor key={entry.draft.document.id} value={draft.document} onChange={document=>setDraft(current=>current?{...current,document}:current)} ariaLabel="Post body" onError={error=>setNotice(error.message)}/>
            </Suspense>
          </div>
          </>}
          <div className="mobile-state"><span>{state}</span><a href="/">View public site</a></div>
          <h2>Page details</h2>
          <div className="metadata">
          <label>Summary <input disabled={locked} value={draft.summary} onChange={event=>setDraft({...draft,summary:event.target.value})}/></label>
          <label>Tags <input disabled={locked} placeholder="Separate tags with commas" value={draft.tags} onChange={event=>setDraft({...draft,tags:event.target.value})}/></label>
          </div>
          <div className="metadata actions page-address">
            <label>Post slug <input disabled={locked} value={newSlug} onChange={event=>setNewSlug(event.target.value)}/></label>
            <button disabled={busy||dirty||blocked||!addressChanged} onClick={()=>action('rename','Slug updated.',{slug:newSlug})}>Rename</button>
          </div>
          {addressChanged&&<p className="unsaved">{dirty?'Save the draft, then click Rename to change its address.':'Click Rename to apply this address.'}</p>}
          {['제목 없음','Untitled'].includes(draft.document.title)&&<p className="unsaved">Replace the title before publishing.</p>}
          {dirty && <p className="unsaved">Wait for the draft to be saved before publishing.</p>}
          <div className="actions">
            <button className="primary" disabled={busy||blocked} onClick={()=>action('save','Draft saved.')}>Save draft</button>
            <button disabled={busy||blocked} onClick={()=>action('preview','Preview ready.')}>Preview</button>
            <button disabled={busy||dirty||blocked||addressChanged||['제목 없음','Untitled'].includes(draft.document.title)} onClick={()=>action('publish','Post published.')}>Publish saved draft</button>
            <button disabled={busy||!entry.head.snapshotId} onClick={()=>action('unpublish','Post unpublished.')}>Unpublish</button>
            <button className="danger" disabled={busy||Boolean(entry.head.snapshotId)} onClick={()=>{if(confirm('Delete this private draft and its history?'))action('delete','Post deleted.');}}>Delete</button>
          </div>
          <details><summary>Versions and recovery</summary>
            <label>Publication snapshot <select value={snapshot} onChange={event=>setSnapshot(event.target.value)}>
              <option value="">Select a publication</option>
              {entry.snapshots.map(item=><option key={item.id} value={item.id}>Revision {item.revision} · {item.publishedAt}</option>)}
            </select></label>
            <button disabled={busy||!snapshot} onClick={()=>action('restore-publication','Publication restored.',{snapshotId:snapshot})}>Restore publication</button>
            <button disabled={busy} onClick={()=>action('backup','Backup saved.')}>Download backup</button>
            <button disabled={busy||blocked} onClick={()=>recoveryAction('save')}>Save private recovery</button>
            <button disabled={busy} onClick={()=>recoveryAction('list')}>List recovery copies</button>
            {recoveryCopies.length>0&&<>
              <label>Recovery copy <select aria-label="Recovery copy" value={recoveryChoice} onChange={event=>setRecoveryChoice(event.target.value)}>
                <option value="">Select a recovery copy</option>
                {recoveryCopies.map(copy=><option key={copy.sessionId} value={copy.sessionId}>
                  Revision {copy.baseRevision} · {copy.savedAt}
                </option>)}
              </select></label>
              <button disabled={busy||!recoveryChoice} onClick={()=>recoveryAction('restore')}>Open recovery copy</button>
            </>}
            <label>Restore draft backup <input type="file" accept="application/json,.json" disabled={busy} onChange={event=>{
              const file=event.target.files?.[0];
              event.target.value='';
              if(file&&confirm('Restore this backup as a new draft revision?')){
                void file.text().then(text=>action('restore-draft','Draft restored.',{backup:JSON.parse(text)}))
                  .catch(()=>setNotice('Invalid backup JSON.'));
              }
            }}/></label>
          </details>
          {preview&&<iframe title="Publication preview" sandbox="allow-same-origin" srcDoc={preview}/>}
        </section>}
      </div>
    </>}

  </main>;
}

createRoot(document.getElementById('root')!).render(<BlogEditor/>);
