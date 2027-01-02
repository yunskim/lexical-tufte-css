import {useEffect,useRef,useState} from 'react';
import type {AIEditRequest,AIEditReply} from './ai.js';

interface Provider {id:string;label:string;model?:boolean;key?:boolean}
export interface AIConnection {
 token:string;
 label:string;
 until:number;
 generate:(request:AIEditRequest,signal:AbortSignal)=>Promise<AIEditReply>;
}
export interface AIProviderSettingsProps {
 endpoint:string;
 locale?:string;
 disabled?:boolean;
 onConnection:(connection:AIConnection|null)=>void;
}

async function post(endpoint:string,path:string,body:object,signal?:AbortSignal,keepalive=false){
 const response=await fetch(endpoint.replace(/\/$/,'')+'/'+path,{
  method:'POST',mode:'same-origin',credentials:'same-origin',redirect:'error',signal,keepalive,
  headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
 });
 if(!response.ok)throw Error('AI service unavailable');
 return response.json();
}

export function AIProviderSettings(props:AIProviderSettingsProps){
 return <Settings key={props.endpoint} {...props}/>;
}
function Settings({endpoint,locale='en',onConnection,disabled}:AIProviderSettingsProps){
 const say=(en:string,ko:string)=>locale.startsWith('ko')?ko:en;
 const [providers,setProviders]=useState<Provider[]>([]);
 const [id,setId]=useState('codex');
 const choice=providers.find(p=>p.id===id);
 const [connection,setConnection]=useState<AIConnection|null>(null);
 const [error,setError]=useState('');
 const [working,setWorking]=useState(false);
 const [retry,setRetry]=useState(0);
 const controller=useRef<AbortController|null>(null);
 const details=useRef<HTMLDetailsElement>(null);
 const password=useRef<HTMLInputElement>(null);
 const model=useRef<HTMLInputElement>(null);
 const active=useRef<AIConnection|null>(null);
 const listener=useRef(onConnection);
 listener.current=onConnection;
 const clearKey=()=>{if(password.current)password.current.value='';};
 function publish(next:AIConnection|null){
  active.current=next;
  setConnection(next);
  listener.current(next);
 }
 useEffect(()=>{
  const stop=new AbortController();
  post(endpoint,'providers',{},stop.signal).then(data=>{
   if(stop.signal.aborted)return;
   if(!Array.isArray(data.providers)||!data.providers.length)throw Error();
   setProviders(data.providers);
   setId(data.providers[0].id);
  }).catch(()=>{
   if(!stop.signal.aborted)setError(say('Check the local AI server and retry.','로컬 AI 서버를 확인하고 다시 시도하세요.'));
  });
  const leave=()=>{
   cancel();
   if(active.current){
    void post(endpoint,'disconnect',{token:active.current.token},undefined,true).catch(()=>{});
    publish(null);
   }
  };
  window.addEventListener('pagehide',leave);
  return ()=>{
   window.removeEventListener('pagehide',leave);
   stop.abort();
   controller.current?.abort();
   if(active.current){
    void post(endpoint,'disconnect',{token:active.current.token},undefined,true).catch(()=>{});
    active.current=null;
    listener.current(null);
   }
  };
 },[endpoint,retry]);
 useEffect(()=>{
  if(!connection)return;
  const timer=setTimeout(()=>{
   if(active.current===connection){
    publish(null);
    setError(say('The session expired. Connect again.','연결 시간이 지났습니다. 다시 연결하세요.'));
   }
  },Math.max(0,connection.until-Date.now()));
  return ()=>clearTimeout(timer);
 },[connection]);
 function cancel(){
  clearKey();
  controller.current?.abort();
  controller.current=null;
  setWorking(false);
 }
 async function change(){
  if(!choice||working||disabled||controller.current)return;
  setError('');
  const stop=new AbortController();
  controller.current=stop;
  setWorking(true);
  try{
   if(connection){
    await post(endpoint,'disconnect',{token:connection.token},stop.signal);
    if(!stop.signal.aborted)publish(null);
   }else{
    const key=password.current?.value.trim();
    clearKey();
    const data=await post(endpoint,'connect',{id,model:model.current?.value.trim(),key},stop.signal);
    if(!data.token||!data.label||!Number.isFinite(data.until))throw Error();
    if(stop.signal.aborted)return;
    const token=data.token;
    publish({token,label:data.label,until:data.until,generate:({draft,instruction},signal)=>
     post(endpoint,'suggest',{token,draft,instruction},signal)});
   }
   const box=details.current;
   if(box){box.open=false;box.querySelector('summary')?.focus();}
  }catch{
   if(!stop.signal.aborted){
    setError(connection?say('Disconnect failed. Try again.','연결을 해제하지 못했습니다. 다시 시도하세요.'):
     id==='codex'?say('Check your Codex CLI installation and run codex login, then retry.','Codex CLI 설치와 로그인을 확인하세요. 터미널에서 codex login 후 다시 연결하세요.'):
     id==='ollama'?say('Check Ollama and the installed model name.','Ollama 실행 상태와 설치된 모델 이름을 확인하세요.'):
     choice.key?say('Check the API key and model access, then retry.','API 키와 모델 접근 권한을 확인한 뒤 다시 입력하세요.'):
     say('Check the provider and retry.','제공자 연결 상태를 확인하고 다시 시도하세요.'));
   }
  }finally{
   if(controller.current===stop){controller.current=null;setWorking(false);}
  }
 }
 return <details className="tufte-ai tufte-ai-settings" ref={details} lang={locale}
  onToggle={e=>{if(!e.currentTarget.open&&!active.current)cancel();}}
  onKeyDown={e=>{
   if(e.key==='Escape'&&!e.nativeEvent.isComposing){
    e.stopPropagation();if(!active.current)cancel();e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();
   }
  }}>
  <summary>{say('AI settings','AI 설정')} · {connection?connection.label+say(' connected',' 연결됨'):say('Disconnected','연결 안 됨')}</summary>
  {connection?<p className="tufte-ai-hint">{say('Connected for up to an hour in this tab. Reloading requires a new connection.','이 탭에서 최대 한 시간 동안 연결됩니다. 새로 고침하면 다시 연결해야 합니다.')}</p>:
   choice&&<>
    <label>{say('Provider','AI 제공자')}
     <select value={id} disabled={disabled||working} onChange={e=>{clearKey();setId(e.target.value);setError('');}}>
      {providers.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
     </select>
    </label>
    {choice.model&&<label key={'model-'+id}>{say('Model ID','모델 이름')}
     <input ref={model} disabled={disabled||working} autoComplete="off" spellCheck={false} maxLength={160}/>
    </label>}
    {choice.key&&<label key={'key-'+id}>API Key
     <input ref={password} type="password" autoComplete="off" disabled={disabled||working} maxLength={1024}/>
    </label>}
    <p className="tufte-ai-hint">{choice.key?say('The server holds the key in memory for this session. Connection checks model access only.','키는 이 연결 동안 서버 메모리에만 둡니다. 연결할 때는 모델 접근 권한만 확인합니다.'):
     id==='codex'?say('Use the current Codex CLI login on the server.','서버에서 실행 중인 계정의 Codex CLI 로그인을 사용합니다.'):
     id==='ollama'?say('Use an installed model on the server at 127.0.0.1:11434.','서버의 127.0.0.1:11434에 설치된 모델을 사용합니다.'):say('Use the provider configured by the host.','앱에서 등록한 제공자를 사용합니다.')}
     {' '}{say('Sending a request may incur charges.','AI 요청을 보내면 계정 사용량이 발생할 수 있습니다.')}</p>
   </>}
  <div className="tufte-ai-actions">
   {choice?<button type="button" disabled={working||disabled} onClick={change}>
    {connection?say('Disconnect','연결 해제'):say('Check and connect','확인 후 연결')}</button>:
    error&&<button type="button" onClick={()=>{setError('');setRetry(retry+1);}}>{say('Retry','다시 시도')}</button>}
   {working&&!connection&&<button type="button" onClick={cancel}>{say('Cancel','취소')}</button>}
  </div>
  {working&&<div role="status">{say('Checking…','확인 중입니다…')}</div>}
  {error&&<div role="alert">{error}</div>}
 </details>;
}
