import type {ReferenceProvider} from '@lexical-tufte/editor-ports';
import {useEffect,useRef,type MutableRefObject} from 'react';
import type {TufteDocument} from '@lexical-tufte/document';
import articleStyles from './writer-article.css?inline';
import type {Asset,Credit,Quilt} from './AssetLibrary';

export type Writer={
  references:(provider:ReferenceProvider)=>void;
  open:(doc:TufteDocument,change:(doc?:TufteDocument,error?:string)=>void)=>void;
  lock:(locked:boolean)=>void;
  link:(url:string,label:string)=>void;
  insert:(asset:Asset,alt:string,credit?:Credit,quilt?:Quilt,caption?:string)=>void;
};

export function BlogWriter({value,handle,change,locked,selectTitle,request}:{
  request:<T>(url:string,input:unknown,signal?:AbortSignal)=>Promise<T>;
  selectTitle:boolean;value:TufteDocument;handle:MutableRefObject<Writer|null>;
  change:(doc?:TufteDocument,error?:string)=>void;locked:boolean;
}){
  const frame=useRef<HTMLIFrameElement>(null);
  const current=useRef({value,change,locked});
  current.current={value,change,locked};
  useEffect(()=>{
    const el=frame.current!;
    let active=true;
    const connect=()=>{
      const win=el.contentWindow as (Window & {blogWriter?:Writer})|null;
      if(!win||!active)return;
      const writer=win.blogWriter;
      if(!writer){win.addEventListener('blog-ready',connect,{once:true});return;}
      if(handle.current===writer)return;
      try{
        const style=win.document.createElement('style');
        style.textContent=articleStyles;
        win.document.head.append(style);
        writer.open(current.current.value,(doc,error)=>{
          if(active&&writer===handle.current)current.current.change(doc&&structuredClone(doc),error);
        });
        writer.references({
          search:(query,signal)=>request('/admin/api',{action:'references',id:current.current.value.id,query},signal),
          resolve:(target,signal)=>request('/admin/api',{action:'references',id:current.current.value.id,target},signal),
          backlinks:async()=>({items:[],nextCursor:null}),
        });
        handle.current=writer;
        writer.lock(current.current.locked);
        current.current.change(current.current.value);
        if(selectTitle){
          const heading=win.document.querySelector('.tufte-document-title');
          if(heading){
            el.scrollIntoView({block:'nearest'});
            win.document.querySelector<HTMLElement>('[contenteditable=true]')?.focus();
            win.getSelection()?.selectAllChildren(heading);
          }
        }
      }catch(e){current.current.change(undefined,String(e));}
    };
    el.addEventListener('load',connect);
    connect();
    const timer=setTimeout(()=>{
      if(!handle.current)current.current.change(undefined,'Editor unavailable. Check your connection and sign in again.');
    },30000);
    return ()=>{active=false;clearTimeout(timer);el.removeEventListener('load',connect);handle.current=null;};
  },[handle]);
  useEffect(()=>handle.current?.lock(locked),[locked,handle]);
  return <iframe ref={frame} className="blog-writer" title="Post editor" src="/admin/writer/" inert={locked}/>;
}
