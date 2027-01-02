// Optional host adapter. No provider, credentials, DOM or persistence dependency.
export function createAIPlugin({onRequest,actions=defaultActions,label='AI',ask='Ask AI',send='Send'}){
 if(typeof onRequest!=='function')throw TypeError('An AI request handler is required.');
 const item=(id,label,instruction)=>({
  id,label,context:id==='request',selection:id!=='request',
  run:(range,text)=>onRequest({id,instruction,range,text})
 });
 return {
  id:'ai',label,
  items:[item('request',ask,''),...actions.map(a=>item(a.id,a.label,a.instruction))],
  prompt:{label:ask,submit:send,run:(instruction,range,text)=>onRequest({id:'request',instruction,range,text})}
 };
}
const defaultActions=[
 {id:'clarify',label:'Simplify',instruction:'기술 용어와 수치를 유지하면서 쉽게 설명해 주세요.'},
 {id:'shorten',label:'Make concise',instruction:'뜻과 수치를 유지하면서 문장을 간결하게 다듬어 주세요.'},
 {id:'elaborate',label:'Elaborate',instruction:'선택한 구절의 원리와 쉬운 예시 하나를 설명해 주세요. 본문을 유지하고 사이드노트 문안도 따로 작성해 주세요.'},
 {id:'define',label:'Define',instruction:'선택한 용어의 뜻과 영문명을 한두 문장의 사이드노트로 정의해 주세요. 본문은 유지해 주세요.'},
 {id:'check',label:'Check logic and units',instruction:'논리와 단위가 일치하는지 검토하고 불확실한 부분을 짚어 주세요.'}
];
