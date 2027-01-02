import assert from 'node:assert/strict';
import {test} from 'node:test';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {createAIProviders} from '../packages/editor-react/server/ai.mjs';

const change={text:'Short.',reason:'Simplified.'};
const request={draft:'Please shorten.',instruction:'Edit',message:'private memo'};
for(const id of ['openai','claude','ollama']){
 test(id+' checks access without a prompt and sends only explicit fields',async t=>{
  const calls=[];
  const service=createAIProviders({fetcher:async(url,init)=>{
   calls.push({url,init});
   assert.equal(init.redirect,'error');
   if(!init.body)return Response.json(id==='ollama'?{models:[{name:'model:latest'}]}:{id:'model'});
   const text=JSON.stringify(change);
   return Response.json({
    openai:{output:[{type:'message',content:[{type:'output_text',text}]}]},
    claude:{content:[{type:'text',text}]},ollama:{message:{content:text}}
   }[id]);
  }});
  t.after(()=>service.close());
  const data={id,key:'fake-key',model:'model'};
  const session=await service.request('connect',data);
  assert.equal(calls.length,1);
  assert.equal(calls[0].init.body,undefined);
  assert.ok(!JSON.stringify(session).includes(data.key));
  const value=await service.request('suggest',{...request,token:session.token});
  assert.deepEqual(value,change);
  assert.equal(calls.length,2);
  const {url,init}=calls[1];
  assert.equal(url,{openai:'https://api.openai.com/v1/responses',claude:'https://api.anthropic.com/v1/messages',
   ollama:'http://127.0.0.1:11434/api/chat'}[id]);
  assert.ok(init.body.includes(request.draft)&&!init.body.includes('private memo')&&!init.body.includes('fake-key'));
  if(id==='ollama')assert.deepEqual(Object.keys(init.headers),['Content-Type']);
  if(id==='openai')assert.equal(JSON.parse(init.body).store,false);
  await service.request('disconnect',session);
  await assert.rejects(service.request('suggest',{...request,token:session.token}));
  assert.equal(calls.length,2);
 });
}

test('unregistered providers, invalid hosts and errors never echo credentials',async t=>{
 let calls=0;
 const service=createAIProviders({fetcher:()=>{calls++;throw Error('private-api-key');}});
 t.after(()=>service.close());
 for(const id of ['openai','custom','constructor']){
  await assert.rejects(service.request('connect',{id,model:'model',key:'private-api-key'}),{message:'Connection failed'});
 }
 assert.equal(calls,1);
 await assert.rejects(service.request('connect',{id:'openai',key:'private-api-key',model:'../other'}));
 assert.equal(calls,1);
});

test('custom registration, malformed output, disconnect during request',async t=>{
 let release, pendingSignal, calls=0;
 const service=createAIProviders({custom:{label:'Host',connect:async()=>async (context,signal)=>{
  calls++;pendingSignal=signal;
  if(context.invalid)return {...change,text:'two\nlines'};
  return new Promise(resolve=>{release=resolve;});
 }}});
 t.after(()=>service.close());
 const session=await service.request('connect',{id:'custom'});
 const run=service.generator(session.token);
 await assert.rejects(run({invalid:true}));
 const pending=run(request);
 await service.request('disconnect',session);
 assert.ok(pendingSignal.aborted);
 release(change);
 await assert.rejects(pending);
 await assert.rejects(run(request));
 assert.equal(calls,2);
});

test('Codex login, isolated exec, abort and cleanup without calling a model',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'ai-cli-test-'));
 const binary=join(dir,'cli');
 const service=createAIProviders({binary});
 t.after(()=>{service.close();rmSync(dir,{recursive:true,force:true});});
 await assert.rejects(service.request('connect',{id:'codex'}));
 writeFileSync(binary,`#!/usr/bin/env node
 if(process.argv.slice(2).join(' ')==='login status')process.exit(0);
 if(!['exec','--ephemeral','--no-read-memories','--output-schema','read-only','--no-subagents'].every(k=>process.argv.includes(k)))process.exit(1);
 let data='';
 process.stdin.on('data',s=>data+=s).on('end',()=>{
  if(data.includes('wait'))setTimeout(()=>{},30000);
  else if(data.includes('Please shorten.'))console.log(JSON.stringify(${JSON.stringify(change)}));
 });
 `,{mode:0o700});
 const {token}=await service.request('connect',{id:'codex',binary:'ignored'});
 assert.deepEqual(await service.request('suggest',{...request,token}),change);
 const stop=new AbortController();
 const pending=service.request('suggest',{...request,token,draft:'wait'},stop.signal);
 setTimeout(()=>stop.abort(),90);
 await assert.rejects(pending);
});
