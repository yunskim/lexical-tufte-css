import React,{StrictMode,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {TufteEditor,createDocument} from '@yunskim/lexical-tufte-editor';
const task={kind:'task',id:'1',namespace:'demo',title:'Test task',url:'/tasks/1'};
const provider={search:async()=>({items:[task],nextCursor:null}),resolve:async()=>task,backlinks:async()=>({items:[],nextCursor:null})};
function App(){
 const [doc,set]=useState(()=>JSON.parse(localStorage.getItem('doc'))||createDocument({title:'Test article'}));
 const [locked,lock]=useState(false);
 window.lock=lock;window.setDoc=set;
 return <TufteEditor value={doc} references={provider} ref={r=>window.handle=r} readOnly={locked} onChange={v=>{localStorage.setItem('doc',JSON.stringify(v));set(v)}} onError={e=>console.log('ERR',e.message)}/>
}
createRoot(document.getElementById('root')).render(<StrictMode><App/></StrictMode>);
