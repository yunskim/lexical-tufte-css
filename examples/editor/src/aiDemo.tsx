import {StrictMode,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AIEditPlugin,createAIEditClient,type AIEditRequest} from '@lexical-tufte/editor-react/ai';
import '@lexical-tufte/editor-react/ai.css';

const example='Please take a moment to review the decisions we made at the meeting.';
async function simulate({draft,instruction}:AIEditRequest,signal:AbortSignal){
 await new Promise(resolve=>setTimeout(resolve,450));
 signal.throwIfAborted();
 if(draft===example&&/\bshort(?:en|er)\b/i.test(instruction)){
  return {text:'Please review the meeting decisions.',reason:'The shorter version drops “take a moment” and keeps the request clear.'};
 }
 return {text:'',reason:'Try “Make it shorter” on the original paragraph. Refresh to start over.'};
}

// An explicit test host can provide the same-origin adapter via a separate fixture.
const connected=document.querySelector('meta[name="ai-edit-endpoint"]')?.getAttribute('content');
const managed=document.querySelector('meta[name="ai-provider-endpoint"]')?.getAttribute('content')||undefined;
const generate=connected?createAIEditClient(connected):simulate;

function Demo(){
 const [paragraph,setParagraph]=useState({text:example,revision:'1'});
 const [memos,setMemos]=useState<string[]>([]);
 return <>
  <small>Lexical Tufte CSS · Optional plugin</small>
  <h1>Edit a paragraph</h1>
  <p>Edit the text directly or click <strong>+ AI request</strong> and type “Make it shorter”. {managed?'Connect in AI settings first. Sending shares the paragraph and your request with the selected provider.':connected?'Sending shares the paragraph and your request with the editing server.':'This demo uses a fixed reply.'} Refresh to reset.</p>
  <AIEditPlugin documentId="sample" paragraphId="opening" locale="en" {...paragraph}
   providerEndpoint={managed} generate={managed?undefined:generate}
   onMemo={({message})=>setMemos(prev=>[...prev,message])}
   onApprove={({before,after,revision})=>{
    if(before!==paragraph.text||revision!==paragraph.revision)throw Error('Stale edit');
    setParagraph({text:after,revision:String(Number(revision)+1)});
   }}/>
  <h2>Saved paragraph · Version {paragraph.revision}</h2>
  <p data-testid="saved">{paragraph.text}</p>
  {!!memos.length&&<><h2>My memos</h2><ul>{memos.map((memo,i)=><li key={i}>{memo}</li>)}</ul></>}
 </>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Demo/></StrictMode>);
