import {lazy, Suspense, useEffect, useRef, useState, type FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {validateDocument, type PostRecordV2, type TufteDocument} from '@lexical-tufte/document';
import '@lexical-tufte/editor-react/styles.css';
import './style.css';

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

async function request<T>(url: string, input: unknown): Promise<T> {
  const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  const result = await response.json();
  if (!result.ok) throw Error(result.diagnostics?.[0]?.message ?? 'Request failed');
  return result.value;
}

const api = <T,>(action:string,payload:object={})=>request<T>('/admin/api',{action,...payload});

function BlogEditor() {
  const [signedIn,setSignedIn]=useState(false);
  const [token,setToken]=useState('');
  const [posts,setPosts]=useState<PostRecordV2[]>([]);
  const [entry,setEntry]=useState<Entry>();
  const [draft,setDraft]=useState<RecordData>();
  const [title,setTitle]=useState('');
  const [slug,setSlug]=useState('');
  const [newSlug,setNewSlug]=useState('');
  const [snapshot,setSnapshot]=useState('');
  const [preview,setPreview]=useState('');
  const [imageAlt,setImageAlt]=useState('');
  const [recoveryCopies,setRecoveryCopies]=useState<{sessionId:string;savedAt:string;baseRevision:number}[]>([]);
  const [recoveryChoice,setRecoveryChoice]=useState('');
  const recoveryState=useRef(new Map<string,{sessionId:string;sequence:number}>());
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const titleField=useRef<HTMLInputElement>(null);
  const tokenField=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    if(entry && titleField.current) {
      titleField.current.focus({preventScroll:true});
      titleField.current.scrollIntoView({block:'nearest'});
    }
  },[entry?.draft.document.id]);

  async function perform(operation:()=>Promise<string>) {
    if(busy)return;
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
  async function load(id:string) {
    const next=await api<Entry>('open',{id});
    setEntry(next);
    setDraft({document:toLegacy(next.draft.document),summary:next.draft.metadata.summary,tags:next.draft.metadata.tags.join(', ')});
    setNewSlug(next.draft.metadata.slug);
    setSnapshot('');
    setRecoveryChoice('');
    setRecoveryCopies([]);
    setPreview('');
  }
  const reload=async()=>setPosts(await api<PostRecordV2[]>('list'));
  function login(event:FormEvent) {
    event.preventDefault();
    void perform(async()=>{
      await request('/admin/login',{token});
      await reload();
      setToken('');
      setSignedIn(true);
      return 'Signed in.';
    });
  }
  function create(event:FormEvent) {
    event.preventDefault();
    if(dirty&&!confirm('Create a post and discard unsaved changes to the current draft?'))return;
    void perform(async()=>{
      const post=await api<PostRecordV2>('create',{slug,title});
      await reload();
      await load(post.document.id);
      setTitle('');
      setSlug('');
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
        id,revision,generation,document:{...draft.document,schemaVersion:2,editorFormat:{engine:'lexical',formatVersion:1}},
        summary:draft.summary,tags:draft.tags.split(',').map(tag=>tag.trim()).filter(Boolean),...extra,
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
      if(name==='delete'){setEntry(undefined);setDraft(undefined);setPreview('');}
      else if(name==='unpublish'||name==='restore-publication'){
        setEntry(await api<Entry>('open',{id}));
      }else await load(id);
      return label;
    });
  }

  async function upload(file:File){
    const alt=imageAlt.trim();
    if(!alt){setNotice('Enter alternative text before uploading.');return;}
    await perform(async()=>{
      const response=await fetch('/admin/upload',{method:'POST',headers:{'Content-Type':file.type},body:file});
      const result=await response.json();
      if(!result.ok)throw Error(result.diagnostics[0]?.message??'Upload failed');
      const asset = result.value;
      setDraft(current=>{
        if(!current)return current;
        const document=structuredClone(current.document);
        const section=[...document.lexicalState.root.children].reverse().find(node=>node.type==='tufte-section');
        if(!section || !('children' in section))return current;
        if(!document.assets.some(item=>item.id===asset.id)){
          document.assets.push({id:asset.id,src:asset.src,mimeType:asset.mimeType,sha256:asset.sha256,byteLength:asset.byteLength});
        }
        section.children.push({type:'tufte-figure',version:1,width:'body',direction:null,format:'',indent:0,children:[
          {type:'tufte-inline-image',version:1,src:asset.src,assetId:asset.id,alt},
        ]});
        return {...current,document};
      });
      setImageAlt('');
      return 'Image added. Save the draft to keep the reference.';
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
      setDraft({...payload,document:checked.document});
      setPreview('');
      return 'Recovery loaded into the editor. Save to create a new draft revision.';
    });
  }

  const dirty = !!(draft && entry && (
    JSON.stringify(draft.document)!==JSON.stringify(toLegacy(entry.draft.document)) ||
    draft.summary!==entry.draft.metadata.summary || draft.tags!==entry.draft.metadata.tags.join(', ')
  ));
  useEffect(()=>{
    if(!dirty)return;
    const protect=(event:BeforeUnloadEvent)=>{event.preventDefault();};
    window.addEventListener('beforeunload',protect);
    return()=>window.removeEventListener('beforeunload',protect);
  },[dirty]);
  return <main className={signedIn?'blog-admin':'blog-admin login'}>
    <link rel="stylesheet" href="/theme/editor.css"/>
    <header><h1>Blog editor</h1><a href="/">View public site</a></header>
    <p className="notice" id="notice" role="status" data-error={failed}>{failed?'Error: ':''}{notice}</p>
    {!signedIn ? <form onSubmit={login}>
      <label>Admin token <input ref={tokenField} type="password" name="token" autoComplete="current-password"
        aria-invalid={failed} aria-describedby="notice" value={token}
        onChange={event=>{setToken(event.target.value);if(failed){setFailed(false);setNotice('');}}} required/></label>
      <button className="primary" disabled={busy}>Sign in</button>
    </form> : <>
      <div className={entry?"workspace":"workspace library"}>
        <aside>
          <h2>Posts</h2>
          {posts.length===0 && <p>No posts yet.</p>}
          <ul>{posts.map(post=><li key={post.document.id}><button aria-current={entry?.draft.document.id===post.document.id?'true':undefined} disabled={busy} type="button" onClick={()=>{if(!dirty||confirm('Open a different draft and discard unsaved changes?'))void perform(async()=>{await load(post.document.id);return 'Draft loaded.';});}}>{post.document.title}</button></li>)}</ul>
          <form onSubmit={create}>
            <label>New post title <input value={title} onChange={event=>setTitle(event.target.value)} required/></label>
            <label>New post slug <input autoCapitalize="none" spellCheck={false} value={slug} onChange={event=>setSlug(event.target.value)} required/></label>
            <button className="primary" disabled={busy}>Create draft</button>
          </form>
        </aside>
        {entry && draft && <section>
          <h2>{entry.head.snapshotId?'Published post':'Private draft'}</h2>
          <label>Post title <input ref={titleField} value={draft.document.title} onChange={event=>setDraft({...draft,document:{...draft.document,title:event.target.value}})}/></label>
          <div className="metadata">
          <label>Summary <input value={draft.summary} onChange={event=>setDraft({...draft,summary:event.target.value})}/></label>
          <label>Tags <input value={draft.tags} onChange={event=>setDraft({...draft,tags:event.target.value})}/></label>
          </div>
          <div className="editor-host tufte-editor-theme">
            <Suspense fallback={<p>Loading editor…</p>}>
              <TufteEditor key={entry.draft.document.id} value={draft.document} onChange={document=>setDraft(current=>current?{...current,document}:current)} ariaLabel="Post body" onError={error=>setNotice(error.message)}/>
            </Suspense>
          </div>
          {dirty && <p className="unsaved">Unsaved changes. Save the draft before publishing.</p>}
          <div className="actions">
            <button className="primary" disabled={busy} onClick={()=>action('save','Draft saved.')}>Save draft</button>
            <button disabled={busy} onClick={()=>action('preview','Preview ready.')}>Preview</button>
            <button disabled={busy||dirty} onClick={()=>action('publish','Post published.')}>Publish saved draft</button>
            <button disabled={busy||!entry.head.snapshotId} onClick={()=>action('unpublish','Post unpublished.')}>Unpublish</button>
            <button className="danger" disabled={busy||Boolean(entry.head.snapshotId)} onClick={()=>{if(confirm('Delete this private draft and its history?'))action('delete','Post deleted.');}}>Delete</button>
          </div>
          <details><summary>Add image</summary>
            <label>Image alt text <input value={imageAlt} onChange={event=>setImageAlt(event.target.value)}/></label>
            <label>Image file <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" disabled={busy||!imageAlt.trim()} onChange={event=>{
              const file=event.target.files?.[0];
              event.target.value='';
              if(file)void upload(file);
            }}/></label>
          </details>
          <details><summary>Slug and recovery</summary>
            <label>Post slug <input value={newSlug} onChange={event=>setNewSlug(event.target.value)}/></label>
            <button disabled={busy||dirty} onClick={()=>action('rename','Slug updated.',{slug:newSlug})}>Rename</button>
            <label>Publication snapshot <select value={snapshot} onChange={event=>setSnapshot(event.target.value)}>
              <option value="">Select a publication</option>
              {entry.snapshots.map(item=><option key={item.id} value={item.id}>Revision {item.revision} · {item.publishedAt}</option>)}
            </select></label>
            <button disabled={busy||!snapshot} onClick={()=>action('restore-publication','Publication restored.',{snapshotId:snapshot})}>Restore publication</button>
            <button disabled={busy} onClick={()=>action('backup','Backup saved.')}>Download backup</button>
            <button disabled={busy} onClick={()=>recoveryAction('save')}>Save private recovery</button>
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
