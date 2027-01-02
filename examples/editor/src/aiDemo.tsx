import {StrictMode,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AIEditPlugin,createAIEditClient,type AIEditRequest} from '@lexical-tufte/editor-react/ai';
import '@lexical-tufte/editor-react/ai.css';

const example='회의에서 결정된 사항에 대한 확인을 부탁드립니다.';
async function simulate({draft,instruction}:AIEditRequest,signal:AbortSignal){
 await new Promise(resolve=>setTimeout(resolve,450));
 signal.throwIfAborted();
 if(draft===example&&instruction.includes('짧게')){
  return {text:'회의에서 정한 내용을 확인해 주세요.',reason:'‘확인을 부탁드립니다’를 ‘확인해 주세요’로 줄였습니다.'};
 }
 return {text:'',reason:'이 예제에서는 처음 문단에 “짧게”라고 요청할 때만 수정안을 만듭니다.'};
}

// An explicit test host can provide the same-origin adapter via a separate fixture.
const connected=document.querySelector('meta[name="ai-edit-endpoint"]')?.getAttribute('content');
const managed=document.querySelector('meta[name="ai-provider-endpoint"]')?.getAttribute('content')||undefined;
const generate=connected?createAIEditClient(connected):simulate;

function Demo(){
 const [paragraph,setParagraph]=useState({text:example,revision:'1'});
 const [memos,setMemos]=useState<string[]>([]);
 return <>
  <small>Lexical Tufte CSS · 선택형 플러그인</small>
  <h1>한 문단 함께 다듬기</h1>
  <p>본문을 직접 고치거나 ‘+ AI 요청’을 눌러 “짧게”라고 써 보세요. {managed?'AI 설정에서 먼저 연결하세요. 보내기를 누르면 이 문단과 요청이 선택한 제공자에게 전달됩니다.':connected?'이 문단과 지시를 편집 서버로 보냅니다.':'모의 응답을 사용합니다.'} 새로 고침하면 원문으로 돌아갑니다.</p>
  <AIEditPlugin documentId="sample" paragraphId="opening" locale="ko-KR" {...paragraph}
   providerEndpoint={managed} generate={managed?undefined:generate}
   onMemo={({message})=>setMemos(prev=>[...prev,message])}
   onApprove={({before,after,revision})=>{
    if(before!==paragraph.text||revision!==paragraph.revision)throw Error('Stale edit');
    setParagraph({text:after,revision:String(Number(revision)+1)});
   }}/>
  <h2>저장된 본문 · 버전 {paragraph.revision}</h2>
  <p data-testid="saved">{paragraph.text}</p>
  {!!memos.length&&<><h2>내 메모</h2><ul>{memos.map((memo,i)=><li key={i}>{memo}</li>)}</ul></>}
 </>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Demo/></StrictMode>);
