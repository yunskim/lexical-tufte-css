import {mountReferencePicker,type Reference,type ReferenceProvider} from '@lexical-tufte/editor-ports';
import {useEffect,useRef} from 'react';

export function PostLinks({id,request,insert}:{id:string;
 request:<T>(url:string,input:unknown,signal?:AbortSignal)=>Promise<T>;
 insert:(url:string,label:string)=>void}){
 const container=useRef<HTMLDivElement>(null);
 const callback=useRef(insert);
 callback.current=insert;
 useEffect(()=>{
  let current:(Reference&{url:string})|null=null;
  const provider:ReferenceProvider={
   search:(query,signal)=>request('/admin/api',{action:'post-links',id,query},signal),
   async resolve(ref,signal){
    current=await request('/admin/api',{action:'post-links',id,target:ref.id},signal);
    return current;
   },
   backlinks:async()=>({items:[],nextCursor:null}),
  };
  return mountReferencePicker({container:container.current!,provider,placeholder:'Search published posts',
   onSelect:ref=>{if(current?.id===ref.id)callback.current(current.url,current.title);}});
 },[id,request]);
 return <div ref={container}/>;
}
