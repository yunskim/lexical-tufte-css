import {createElement,forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react';

export function createDocument({id=globalThis.crypto.randomUUID(),title='Untitled',locale='en-US'}={}){
  const block=(type,children)=>({type,version:1,direction:null,format:'',indent:0,children});
  const paragraph={...block('paragraph',[]),textFormat:0,textStyle:''};
  return {schemaVersion:1,id,title,locale,assets:[],
    lexicalState:{root:block('root',[block('tufte-section',[paragraph])])}};
}

const empty={search:async()=>({items:[],nextCursor:null}),resolve:async()=>null};
const path='/tufte-editor/index.html';

export const TufteEditor=forwardRef(function TufteEditor(props,ref){
  const {value,readOnly=false,references=empty,style,className,title='Document editor'}=props;
  const frame=useRef(null);
  const current=useRef(props);
  const snapshot=useRef(null);
  // React can commit an earlier controlled value while another key is already
  // in the editor. Acknowledging that edit must not reload the old document.
  const pending=useRef(new WeakSet());
  const [writer,setWriter]=useState(null);
  const [failure,setFailure]=useState('');
  useEffect(()=>{current.current=props;});
  function report(reason){
    const error=reason instanceof Error?reason:new Error(String(reason));
    setFailure(error.message);
    current.current.onError?.(error);
  }
  useEffect(()=>{
    const el=frame.current;
    if(!el)return;
    let win;
    const timeout=setTimeout(()=>report('Editor unavailable. Check /tufte-editor/index.html.'),30000);
    function connect(){
      try{
        win=el.contentWindow;
        if(!win?.blogWriter){
          win?.addEventListener('blog-ready',connect,{once:true});
          return;
        }
        clearTimeout(timeout);
        setWriter(win.blogWriter);
      }catch(error){report(error);}
    }
    el.addEventListener('load',connect);
    connect();
    return ()=>{
      clearTimeout(timeout);
      el.removeEventListener('load',connect);
      win?.removeEventListener('blog-ready',connect);
    };
  },[]);
  useEffect(()=>{
    if(!writer)return;
    snapshot.current=null;
    pending.current=new WeakSet();
    return ()=>{writer.lock(true);snapshot.current=null;};
  },[writer]);
  useEffect(()=>{
    if(writer)writer.references(references);
  },[writer,references]);
  useEffect(()=>{
    if(!writer)return;
    try{
      const json=JSON.stringify(value);
      if(pending.current.delete(value)){
        if(snapshot.current===json)pending.current=new WeakSet();
        writer.lock(readOnly);
        return;
      }
      if(snapshot.current!==json){
        pending.current=new WeakSet();
        if(value?.schemaVersion!==1||value.lexicalState?.root?.type!=='root')
          throw Error('Expected a version 1 Tufte document with a Lexical root.');
        writer.open(value,(doc,error)=>{
          if(!frame.current)return;
          if(!doc){report(error);return;}
          setFailure('');
          snapshot.current=JSON.stringify(doc);
          const next=structuredClone(doc);
          pending.current.add(next);
          current.current.onChange?.(next);
        });
        snapshot.current=json;
        setFailure('');
        current.current.onReady?.();
      }
      writer.lock(readOnly);
    }catch(error){
      writer.lock(true);
      snapshot.current=null;
      report(error);
    }
  },[writer,value,readOnly]);
  useEffect(()=>{
    if(!writer||!props.plugins)return;
    const off=[];
    const dispose=()=>{while(off.length)off.pop()();};
    try{for(const plugin of props.plugins)off.push(writer.registerPlugin(plugin));}
    catch(error){dispose();report(error);}
    return dispose;
  },[writer,props.plugins]);
  useImperativeHandle(ref,()=>({
    registerPlugin(plugin){
      if(!writer)throw Error('Editor is not ready.');
      return writer.registerPlugin(plugin);
    },
    insertAsset(asset,alt,{credit,quilt,caption}={}){
      if(!writer||readOnly||!snapshot.current)throw Error('Editor is not writable.');
      writer.insert(asset,alt,credit,quilt,caption||alt);
    }
  }),[writer,readOnly]);
  // Prevent recursive frames when an SPA serves the host app for a missing file.
  if(typeof window!=='undefined'&&window.parent!==window&&location.pathname===path)
    return createElement('p',{role:'alert'},'Install the editor files in the public directory.');
  return createElement('div',{className},
    failure&&createElement('p',{role:'alert'},failure),
    createElement('iframe',{ref:frame,title,src:path,style:{display:'block',border:0,width:'100%',height:'75vh',...style}}));
});
