import {useRef,useState} from 'react';
import type {TufteDocument} from '@lexical-tufte/document';

export type Credit={title:string;author:string;source:string;license:string;licenseUrl:string};
export type Quilt={width:number;height:number};
export type Asset=TufteDocument['assets'][number]&{credit?:Credit;title?:string;caption?:string};
type PublicImage={key:string;credit:Credit;preview:string;size:number};
function Attribution({credit}:{credit:Credit}){
  return <p className="credit">{credit.author} · <a href={credit.source} target="_blank" rel="noreferrer">{credit.title} (Wikimedia Commons)</a> · <a href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</a></p>;
}
type AssetRecord=Asset & {title:string;collection:string;alt:string;version:string};
type Props={
  api:<T>(action:string,payload?:object)=>Promise<T>;
  upload:(file:File)=>Promise<Asset>;
  insert?:(asset:Asset,alt:string,quilt?:Quilt)=>void;
  disabled:boolean;
};
const titleOf=(image:AssetRecord)=>image.title||image.src.split('/').pop()!.slice(0,12);

export function AssetLibrary({api,upload,insert,disabled}:Props){
  const trigger=useRef<HTMLButtonElement>(null);
  const panel=useRef<HTMLDialogElement>(null);
  const search=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [quilt,setQuilt]=useState(false);
  const format=insert&&<label>Insert as<select disabled={busy} value={quilt?'quilt':'figure'}
    onChange={event=>setQuilt(event.target.value==='quilt')}>
    <option value="figure">Figure</option>
    <option value="quilt">ImageQuilt</option>
  </select></label>;
  async function placeAsset(asset:Asset,alt:string){
    if(!insert)return '';
    let size:Quilt|undefined;
    if(quilt&&asset.mimeType.startsWith("image/")){
      const image=new Image();
      image.src=asset.src;
      try{await image.decode();}catch{throw Error('Cannot read the original image size. Retry or choose Figure.');}
      if(!image.naturalWidth||!image.naturalHeight)throw Error('ImageQuilt needs the original image size.');
      size={width:image.naturalWidth,height:image.naturalHeight};
    }
    insert(asset,alt,size);
    panel.current?.close();
    return '';
  }
  const [publicMode,setPublicMode]=useState(false);
  const [term,setTerm]=useState('');
  const [results,setResults]=useState<PublicImage[]>([]);
  const [images,setImages]=useState<AssetRecord[]>([]);
  const [query,setQuery]=useState('');
  const [collection,setCollection]=useState('');
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [selected,setSelected]=useState<AssetRecord>();
  const [edit,setEdit]=useState<AssetRecord>();
  const isImage=edit?.mimeType.startsWith('image/');
  const dirty=selected && edit && (selected.alt!==edit.alt||selected.collection!==edit.collection||selected.title!==edit.title);
  const discard=()=>!dirty||confirm('Discard unsaved asset details?');
  const groups=[...new Set(images.map(i=>i.collection).filter(Boolean))].sort();
  const filtered=images.filter(i=>(!collection||i.collection===collection)&&
    [titleOf(i),i.alt,i.collection,i.mimeType,i.src].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  async function run(work:()=>Promise<string>){
    setBusy(true);setError('');setMessage('Loading…');
    try{setMessage(await work());}
    catch(e){setMessage('');setError(e instanceof Error?e.message:String(e));}
    finally{setBusy(false);}
  }
  function refresh(){
    if(!discard())return;
    void run(async()=>{
      const list=await api<AssetRecord[]>('assets');
      setImages(list);setSelected(undefined);setEdit(undefined);
      setCollection('');setQuery('');
      return '';
    });
  }
  function findImages(){
    if(!term.trim()||busy)return;
    setResults([]);
    void run(async()=>{
      const found=await api<PublicImage[]>('commons-search',{query:term.trim()});
      setResults(found);
      return found.length?'':'No eligible images. Try another search.';
    });
  }
  function importImage(item:PublicImage,place:boolean){
    void run(async()=>{
      const image=await api<AssetRecord>('commons-import',{key:item.key});
      setImages(list=>[image,...list.filter(i=>i.id!==image.id)]);
      if(place&&insert){
        return placeAsset(image,image.alt||item.credit.title);
      }
      setCollection('');setQuery('');setPublicMode(false);
      requestAnimationFrame(()=>search.current?.focus());
      return 'Saved to My assets.';
    });
  }
  async function add(files:File[]){
    let count=0;
    const failures:string[]=[];
    for(const file of files){
      setMessage('Uploading '+(count+failures.length+1)+' of '+files.length+'…');
      try{
        const asset=await upload(file);
        await api('describe-asset',{src:asset.src,version:'',initialize:true,
          title:file.name.trim().slice(0,500)||asset.id,collection,alt:''});
        count++;
      }catch(e){failures.push(file.name+' — '+(e instanceof Error?e.message:String(e)));}
    }
    setImages(await api<AssetRecord[]>('assets'));setQuery('');setCollection('');
    setError(failures.join(' · '));
    return count+' of '+files.length+' processed. Identical files share one entry.';
  }
  return <>
    <button ref={trigger} type="button" disabled={disabled} onClick={()=>{
      trigger.current?.focus();panel.current!.showModal();search.current?.focus();refresh();
    }}>Asset library</button>
    <dialog ref={panel} className="image-library" aria-labelledby="library-heading"
      onCancel={event=>{if(busy||!discard())event.preventDefault();}}
      onClose={()=>{setQuilt(false);setPublicMode(false);setTerm('');setResults([]);setSelected(undefined);setEdit(undefined);}}>
      <div className="actions"><h2 id="library-heading">Asset library</h2>
        <button disabled={busy} onClick={()=>{if(discard())panel.current!.close();}}>Close</button>
      </div>
      {!edit&&<div className="actions">
        <button disabled={busy} aria-pressed={!publicMode} onClick={()=>{setPublicMode(false);setError('');setMessage('');}}>My assets</button>
        <button disabled={busy} aria-pressed={publicMode} onClick={()=>{setPublicMode(true);setError('');setMessage('');}}>Public images</button>
      </div>}
      <p role="status">{message}</p>
      {error&&<p role="alert" className="danger">{error}</p>}
      {publicMode?<div className="commons-search">
        <form onSubmit={e=>{e.preventDefault();findImages();}}>
          <label>Search Wikimedia Commons<input autoFocus type="search" maxLength={100} required readOnly={busy}
            onKeyDown={e=>{if(e.key==='Enter'&&e.nativeEvent.isComposing)e.preventDefault();}}
            value={term} onChange={e=>{setTerm(e.target.value);setResults([]);setMessage('');setError('');}}/></label>
          <button className="primary" disabled={busy||!term.trim()}>Search</button>
        </form>
        <p>Search sends your query to Wikimedia Commons. Originals up to 10 MB are saved to My assets. Check the source before publishing.</p>
        {results.length>0&&<div className="metadata">{format}</div>}
        <div className="image-grid">{results.map(item=><div key={item.key}>
          <img loading="lazy" referrerPolicy="no-referrer" src={item.preview} alt={item.credit.title}/>
          <Attribution credit={item.credit}/>
          <div className="actions">
            {insert&&<button className="primary" disabled={busy} aria-label={'Insert into draft · '+item.credit.title}
              onClick={()=>importImage(item,true)}>Insert into draft</button>}
            <button disabled={busy} aria-label={'Save to library · '+item.credit.title}
              onClick={()=>importImage(item,false)}>Save to library</button>
          </div>
        </div>)}</div>
      </div>:edit?<form onSubmit={event=>{
        event.preventDefault();
        void run(async()=>{
          const saved={...edit,...await api<Pick<AssetRecord,'title'|'alt'|'collection'|'version'>>('describe-asset',edit)};
          setImages(list=>list.map(i=>i.id===saved.id?saved:i));
          setSelected(saved);setEdit(saved);setCollection('');setQuery('');
          return 'Asset details saved. Existing posts are unchanged.';
        });
      }}>
        {isImage?<img className="large-image" src={edit.src} alt={edit.alt}/>:
          edit.mimeType==='application/pdf'?<a href={edit.src} target="_blank" rel="noreferrer">Open PDF</a>:
          <video controls playsInline preload="metadata" src={edit.src} aria-label={titleOf(edit)}/>}
        {edit.credit&&<Attribution credit={edit.credit}/>}
        <label>Asset title<input autoFocus disabled={busy} required maxLength={500} value={edit.title}
          onChange={e=>setEdit({...edit,title:e.target.value})}/></label>
        <label>Collection name<input disabled={busy} list="collections" maxLength={500} value={edit.collection}
          onChange={e=>setEdit({...edit,collection:e.target.value})}/></label>
        <datalist id="collections">{groups.map(g=><option key={g}>{g}</option>)}</datalist>
        {isImage&&<label>Alternative text<input disabled={busy} maxLength={500} value={edit.alt}
          onChange={e=>setEdit({...edit,alt:e.target.value})}/></label>}
        {isImage&&format}
        <div className="actions">
          <button className="primary" disabled={busy||!edit.title.trim()||!dirty}>Save details</button>
          {insert&&<button type="button" disabled={busy||!(isImage?edit.alt:edit.title).trim()} onClick={()=>{
            if(dirty&&!confirm('Use these details in the draft without saving library changes?'))return;
            void run(()=>placeAsset(edit,(isImage?edit.alt:edit.title).trim()));
          }}>Insert into draft</button>}
          <button type="button" disabled={busy} onClick={()=>{
            if(!discard())return;
            setEdit(undefined);setSelected(undefined);setMessage('');setError('');
            requestAnimationFrame(()=>search.current?.focus());
          }}>Back to assets</button>
        </div>
        {insert&&isImage&&<p>Enter alternative text to insert this image into the draft.</p>}
      </form>:<>
        <div className="metadata">
          <label>Search assets<input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <label>Collection<select value={collection} onChange={e=>setCollection(e.target.value)}>
            <option value="">All collections</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
        </div>
        <label>Upload assets · PNG, JPEG, GIF, WebP, PDF, MP4 or WebM · 10 MB each
          <input type="file" multiple accept="image/png,image/jpeg,image/gif,image/webp,application/pdf,video/mp4,video/webm" disabled={busy}
            onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';if(files.length)void run(()=>add(files));}}/>
        </label>
        <div className="actions"><button disabled={busy} onClick={refresh}>Refresh</button>
          {!busy&&!error&&<span>{!images.length?'No assets yet. Choose files above.':filtered.length+' of '+images.length+' assets'}</span>}
        </div>
        <div className="image-grid">{filtered.map(image=><button key={image.id} disabled={busy} onClick={()=>{
          setQuilt(false);setSelected(image);setEdit(image);setMessage('');setError('');
        }}>{image.mimeType.startsWith('image/')?<img loading="lazy" src={image.src} alt=""/>:
          <span className="asset-type">{image.mimeType.split('/')[1]?.toUpperCase()}</span>}{titleOf(image)}</button>)}</div>
      </>}
    </dialog>
  </>;
}
