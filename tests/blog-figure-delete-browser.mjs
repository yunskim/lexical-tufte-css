import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {startBlog} from '../examples/blog/server.mjs';

const dataDirectory=await mkdtemp(join(tmpdir(),'image-library-'));
const adminToken=randomBytes(32).toString('hex');
const app=await startBlog({dataDirectory,adminToken});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const p=await browser.newPage({hasTouch:true});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',res=>{
    if(res.status()>=400&&res.url().includes('/admin/writer/'))errors.push(res.url());
  });
  const button=name=>p.getByRole('button',{name,exact:true});
  const field=name=>p.getByLabel(name,{exact:true});
  const api=async data=>(await p.request.post(app.origin+'/admin/api',{headers:{origin:app.origin},data})).json();
  await p.goto(app.origin+'/admin/');
  await field('Admin token').fill(adminToken);
  await button('Sign in').click();
  await button('New page').click();
  const frame=p.frameLocator('.blog-writer');
  const root=frame.locator('.tufte-document [contenteditable=true]').first();
  await root.waitFor();
  const el=(type,children=[],props={})=>({type,version:1,direction:null,format:'',indent:0,children,...props});
  const text=(text='검증지점')=>({type:'text',version:1,detail:0,mode:'normal',style:'',text,format:0});
  const image={type:'tufte-inline-image',version:1,src:'/figure.png',alt:'그림'};
  const figure=(...children)=>el('tufte-figure',children,{width:'body'});
  const caption=el('tufte-caption',[text('설명'),el('link',[text('출처')],{url:'https://example.org',rel:null,title:null,target:null})]);
  let [post]=(await api({action:'list'})).value;
  for(const mode of ['all','image','allBlocks','caption','after','before','single','quilt']){
    const asset=mode==='quilt'?{...image,type:'tufte-imagequilt',width:600,height:400}:image;
    const blocks=[el('paragraph',[],{textFormat:0,textStyle:''}),figure(asset,caption),figure(asset,caption),el('paragraph',[],{textFormat:0,textStyle:''})];
    const doc={schemaVersion:1,id:'sample',title:'이미지 테스트',subtitle:'부제목',locale:'ko-KR',assets:[],
      lexicalState:{root:el('root',[el('tufte-section',mode==='single'?[blocks[1]]:blocks)])}};
    await root.evaluate((el,{doc,mode})=>{
      const win=el.ownerDocument.defaultView;
      win.result={};win.blogWriter.open(JSON.parse(JSON.stringify(doc)),(value,error)=>{win.result={value,error};});
      el.focus();
      const f=el.querySelector('figure'),s=win.getSelection(),sec=el.querySelector('section');
      if(mode==='allBlocks'||mode==='quilt')s.setBaseAndExtent(f,0,sec.querySelectorAll('figure')[1],2);
      else if(mode==='after')s.collapse(sec.lastChild,0);
      else if(mode==='before')s.collapse(sec.firstChild,0);
      else if(mode==='caption')s.collapse(f.querySelector('figcaption'),0);
      else s.setBaseAndExtent(f,0,f,mode==='image'?1:2);
    },{doc,mode});
    await p.waitForTimeout(60);
    await p.keyboard.press(mode==='before'?'Delete':'Backspace');
    await p.waitForTimeout(70);
    const {error,value}=await root.evaluate(el=>el.ownerDocument.defaultView.result);
    assert.equal(error,undefined,mode);
    assert.ok(value,mode);
    const children=value.lexicalState.root.children[0].children;
    assert.ok(children.length);
    if(['allBlocks','single','quilt'].includes(mode)){
      assert.ok(children.every(n=>n.type==='paragraph'));
      await p.keyboard.insertText('계속 작성');
      await p.waitForTimeout(80);
      const next=await root.evaluate(el=>el.ownerDocument.defaultView.result);
      assert.equal(next.error,undefined);
      assert.match(JSON.stringify(next.value.lexicalState),/계속 작성/);
    }
    if(['image','caption','quilt'].includes(mode)){
      assert.equal(children[1].type,'paragraph');
      assert.equal(children[1].children[0].text,'설명');
      assert.equal(children[1].children[1].url,'https://example.org');
    }
    const snapshot=await root.evaluate(el=>el.ownerDocument.defaultView.result.value);
    const saved=await api({action:'save',id:post.document.id,revision:post.metadata.revision,summary:'',tags:[],
      document:{...snapshot,id:post.document.id,schemaVersion:2,editorFormat:{engine:'lexical',formatVersion:1}}});
    assert.ok(saved.ok,JSON.stringify(saved.diagnostics));
    post=(await api({action:'open',id:post.document.id})).value.draft;
    assert.deepEqual(post.document.lexicalState,snapshot.lexicalState);
    console.log('Delete and reopen OK',mode);
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();await app.close();await rm(dataDirectory,{recursive:true,force:true});
}
