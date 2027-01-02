// Exercise the installed React package with no blog, lecture scripts or AI server.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {build} from '../examples/blog/node_modules/vite/dist/node/index.js';
import {chromium} from 'playwright';
const pkg=resolve(process.argv[2]);
const deps=resolve('examples/blog/node_modules');
const entry='virtual:plugin-host';
const code=`
 import {createElement as h, createRef} from 'react';
 import {createRoot} from 'react-dom/client';
 import {TufteEditor,createDocument} from 'editor-api';
 import {createAIPlugin} from 'editor-actions';
 window.calls=[];window.errors=[];
 window.ai=createAIPlugin({onRequest:({id,text,instruction})=>calls.push({id,text,instruction})});
 window.refs=[createRef(),createRef()];
 const other={id:'other',label:'Tools',items:[{id:'go',label:'Go',run:()=>{}}]};
 const plugins=[other,ai];
 const root=createRoot(document.body.appendChild(document.createElement('main')));
 const docs=refs.map(()=>createDocument());
 window.render=readOnly=>root.render(refs.map((ref,i)=>h(TufteEditor,{
   ref,key:i,value:docs[i],readOnly,plugins:i?undefined:plugins,onError:e=>errors.push(e.message)
 })));
 render(false);
`;
const result=await build({configFile:false,publicDir:false,logLevel:'error',
 resolve:{alias:{'editor-api':join(pkg,'index.js'),'editor-actions':join(pkg,'plugins.js'),
 'react-dom':join(deps,'react-dom'),react:join(deps,'react')}},
 plugins:[{name:'test-host',resolveId:id=>id===entry?id:null,load:id=>id===entry?code:null}],
 build:{write:false,rolldownOptions:{input:entry}}});
const js=(result[0]??result).output.find(x=>x.isEntry).code;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 p.setDefaultTimeout(8000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><body><script type="module" src="/app.js"></script>'});
  if(path==='/app.js')return route.fulfill({contentType:'application/javascript',body:js});
  if(path.startsWith('/tufte-editor/'))return route.fulfill({path:join(pkg,'static',path.slice(14))});
  return route.abort();
 });
 await p.goto('http://localhost/');
 const frame=i=>p.frameLocator('iframe').nth(i);
 const menu=(i,name='AI')=>frame(i).getByRole('button',{name,exact:true});
 await menu(0).waitFor();
 await frame(1).locator('.tufte-document-title').waitFor();
 assert.equal(await menu(1).count(),0);
 await p.evaluate(()=>{
  window.cleaned=0;
  window.off=refs[1].current.registerPlugin({...ai,setup:()=>()=>cleaned++});
 });
 await menu(1).waitFor();
 await assert.rejects(p.evaluate(()=>{refs[1].current.registerPlugin(ai)}),/duplicate/);
 await p.evaluate(()=>{off();off()});
 await menu(1).waitFor({state:'detached'});
 assert.equal(await p.evaluate(()=>cleaned),1);
 await p.evaluate(()=>{window.off=refs[1].current.registerPlugin(ai);window.render(true)});
 await p.waitForFunction(()=>[...document.querySelectorAll('iframe')].every(f=>f.contentDocument.querySelector('.host-menu')?.disabled));
 await p.evaluate(()=>{off();render(false)});
 await menu(0).click();
 await frame(0).getByText('Define',{exact:true}).click();
 assert.equal(await p.evaluate(()=>calls[0].id),'define');
 const para=frame(0).locator('.ContentEditable__root section p').first();
 await para.click();await p.keyboard.insertText('flow');
 for(let n=0;n<4;n++)await p.keyboard.press('Shift+ArrowLeft');
 const input=frame(0).getByLabel('Ask AI',{exact:true});
 await input.fill('why');await input.press('Enter');
 assert.deepEqual(await p.evaluate(()=>calls[1]),{text:'flow',instruction:'why',id:'request'});
 await p.keyboard.press('Escape');
 await para.click();
 await p.keyboard.press('Meta+ArrowRight');
 for(let n=0;n<4;n++)await p.keyboard.press('Shift+ArrowLeft');
 const target=await para.evaluate(el=>String(el.ownerDocument.getSelection()));assert.match(target,/flow/);await p.keyboard.press('Shift+F10');
 const ctx=frame(0).locator('.tufte-context-menu');
 await ctx.first().waitFor();
 await ctx.locator('.PlaygroundEditorTheme__contextMenuItem').filter({hasText:'AI'}).first().click();
 await frame(0).getByText('Ask AI',{exact:true}).last().click();
 await p.waitForFunction(()=>calls.length===3);
 assert.deepEqual(await p.evaluate(()=>calls[2]),{text:target,instruction:'',id:'request'});
 await p.evaluate(()=>{window.render(true)});
 assert.deepEqual(await p.evaluate(()=>errors),[]);
 assert.deepEqual(errors,[]);
 console.log('Installed React plugin host: two editors, toolbar, selection, duplicate, teardown, read-only OK');
}finally{await browser.close()}
