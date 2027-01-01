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
  const para=(...nodes)=>el('paragraph',nodes.length?nodes:[text()],{textFormat:0,textStyle:''});
  const list=(kind,children=[text()])=>el('list',[el('listitem',children,{value:1})],{tag:kind==='bullet'?'ul':'ol',listType:kind,start:1});
  const image={type:'tufte-inline-image',version:1,src:'/figure.png',alt:'그림'};
  const figure=(...children)=>el('tufte-figure',children,{width:'body'});
  const note=(kind)=>el('tufte-'+kind,[text()],{noteId:'note'});
  const embed={type:'tufte-embed',version:1,provider:'youtube',src:'https://www.youtube-nocookie.com/embed/abcdefghijk',title:'예제 동영상',wrapper:'figure',width:'body',aspectRatio:16/9};
  const cases={
    titleStart:para(text('기존')),title:para(text('기존')),subtitle:para(text('기존')),paragraph:para(),
    h2:el('heading',[text()],{tag:'h2'}),h3:el('heading',[text()],{tag:'h3'}),
    bullet:list('bullet'),number:list('number'),nested:list('number',[text('바깥'),el('list',[el('listitem',[text()],{value:1,indent:1})],{tag:'ul',listType:'bullet',start:1})]),
    quote:el('quote',[text()]),epigraph:el('tufte-epigraph',[el('quote',[text()])]),
    attribution:el('quote',[para(text('글')),el('tufte-attribution',[text()])]),
    cite:el('quote',[para(text('글')),el('tufte-attribution',[el('tufte-cite',[text()])])]),
    footer:el('tufte-section-footer',[text()]),
    term:el('tufte-definition-list',[el('tufte-term',[text()]),el('tufte-definition',[para(text('설명'))])]),
    definition:el('tufte-definition-list',[el('tufte-term',[text('용어')]),el('tufte-definition',[para()])]),
    code:el('tufte-code',[text()],{width:'body',language:null}),
    fullwidth:el('tufte-fullwidth',[para()]),
    caption:figure(image,el('tufte-caption',[text()])),
    margin:figure(image,note('marginnote')),
    sidenote:para(text('본문'),note('sidenote'),text('뒤')),
    marginnote:para(text('본문'),note('marginnote'),text('뒤')),
    inlineImage:para(image,text()),
    link:para(el('link',[text()],{url:'https://example.org',rel:null,title:null,target:null})),
    table:el('tufte-table-layout',[el('table',[el('tablerow',[el('tablecell',[para()],{headerState:0,colSpan:1,rowSpan:1,backgroundColor:null})])])],{layout:'body'}),
    figure:[figure(image),para()],quilt:[figure({...image,type:'tufte-imagequilt',width:400,height:200}),para()],
    embed:[embed,para()],rule:[{type:'horizontalrule',version:1},para()],
    ...Object.fromEntries(['newthought','sans','numeral','danger'].map(kind=>[kind,para(el('tufte-span',[text()],{kind}))])),
  };
  let [post]=(await api({action:'list'})).value;
  const failed=[];
  for(const [name,block] of Object.entries(cases)){
    const value={schemaVersion:1,id:'sample',title:name.startsWith('title')?'검증지점':'제목',locale:'ko-KR',assets:[],
      ...(name==='subtitle'?{subtitle:'검증지점'}:{}),lexicalState:{root:el('root',[el('tufte-section',[block].flat())])}};
    try{
      await root.evaluate((el,{doc,name})=>{
        const win=el.ownerDocument.defaultView;
        win.result={};win.blogWriter.open(doc,(value,error)=>{win.result={value,error};});
        el.focus();
        const marker=[...el.querySelectorAll('[data-lexical-text]')].find(n=>n.textContent==='검증지점');
        if(!marker)throw Error('marker missing');
        const t=marker.firstChild;win.getSelection().collapse(t,name==='titleStart'?0:t.length);
      },{doc:value,name});
      await p.waitForTimeout(35);
      await p.keyboard.press('Enter');
      await p.waitForTimeout(30);
      const cursor=await root.evaluate(el=>{
        const s=el.ownerDocument.getSelection(),node=s.anchorNode;
        return (node?.nodeType===1?node:node?.parentElement)?.tagName+':'+s.anchorOffset;
      });
      await p.keyboard.insertText('이어서');
      await p.waitForTimeout(30);
      const {value:doc,error}=await root.evaluate(el=>el.ownerDocument.defaultView.result);
      if(['title','titleStart','subtitle','paragraph','h2','h3','quote','epigraph','footer','attribution','cite','margin','caption'].includes(name))
        assert.equal(cursor,'P:0');
      if(name==='code')assert.match(cursor,/^PRE:/);
      if(['bullet','nested','number'].includes(name))assert.match(cursor,/^LI:/);
      if(error||!doc||!JSON.stringify(doc).includes('이어서'))throw Error(error||'not saved');
      assert.ok(JSON.stringify(doc).includes('검증지점'));
      const payload={id:post.document.id,revision:post.metadata.revision,summary:'',tags:[],
        document:{...doc,id:post.document.id,schemaVersion:2,editorFormat:{engine:'lexical',formatVersion:1}}};
      for(const action of ['preview','save']){
        const check=await api({...payload,action});
        if(!check.ok)throw Error(JSON.stringify(check.diagnostics[0]));
      }
      post=(await api({action:'open',id:post.document.id})).value.draft;
      const {editorFormat,...stored}=post.document;
      assert.deepEqual(stored,{...doc,id:post.document.id,schemaVersion:2});
      await root.evaluate((el,doc)=>el.ownerDocument.defaultView.blogWriter.open(doc,()=>{}),{...stored,schemaVersion:1});
      console.log(name,cursor);
    }catch(e){failed.push(name);console.log('FAIL',name,e.message.split('\n')[0].slice(0,158));}
  }
  for(const tag of ['h2','h3']){
    const heading=tag=>el('heading',[text(tag)],{tag});
    const empty=el('paragraph',[],{textFormat:0,textStyle:''});
    const sections=[[heading('h2'),para()],tag==='h2'?[empty]:[heading('h2'),heading('h3'),para(),empty]];
    const doc={schemaVersion:1,id:'sample',title:'제목',subtitle:'기존',locale:'ko-KR',assets:[],
      lexicalState:{root:el('root',sections.map(blocks=>el('tufte-section',blocks)))}};
    await root.evaluate((el,doc)=>{
      const win=el.ownerDocument.defaultView;
      win.blogWriter.open(doc,()=>{});
      el.focus();
      win.getSelection().collapse(el.querySelector('section:last-child p:last-child'),0);
    },doc);
    await root.locator("section:last-child p:last-child").click();
    const suggestion=frame.locator('.tufte-structure-suggestion');
    await suggestion.waitFor();
    assert.match(await suggestion.innerText(),new RegExp(tag.toUpperCase()));
    await suggestion.click();
    await p.keyboard.insertText('구조 제안');
    await root.locator('section:last-child '+tag).filter({hasText:'구조 제안'}).waitFor();
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(failed,[]);
}finally{
  await browser?.close();await app.close();await rm(dataDirectory,{recursive:true,force:true});
}
