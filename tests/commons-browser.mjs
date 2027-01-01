import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {startBlog} from '../examples/blog/server.mjs';

const dataDirectory=await mkdtemp(join(tmpdir(),'image-library-'));
const adminToken=randomBytes(32).toString('hex');
const request=globalThis.fetch;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=','base64');
const thumburl='https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/sea.png';
const url='https://upload.wikimedia.org/wikipedia/commons/1/12/sea.png';
const info={thumburl,url,mime:'image/png',size:png.length,sha1:createHash('sha1').update(png).digest('hex'),
  extmetadata:{Artist:{value:'<b>작가</b>'},LicenseShortName:{value:'CC BY-SA 4.0'},
    LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'}}};
let calls=0;
globalThis.fetch=async (input,init)=>{
  if(String(input).startsWith('https://commons.wikimedia.org/w/api.php?')){
    calls++;
    if(calls===1)return Response.json({error:{code:'busy'}});
    if(calls===2)return Response.json({error:{code:'cirrussearch-too-busy-error'}});
    assert.equal(input.searchParams.get('gsrsearch'),'바다');
    return Response.json({query:{pages:[
      {pageid:1,title:'File:바다.png',imageinfo:[info]},
      {pageid:2,title:'File:No rights.png',imageinfo:[{...info,extmetadata:{}}]},
      {pageid:3,title:'File:Large.png',imageinfo:[{...info,size:12000000}]},
    ]}});
  }
  if(input===url)return new Response(png,{headers:{'Content-Type':'image/png'}});
  return request(input,init);
};
const app=await startBlog({dataDirectory,adminToken,...(process.env.SIMPLE_BLOG?{useWriter:false}:{})});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const p=await browser.newPage({hasTouch:true});
  await p.route(thumburl,route=>route.fulfill({body:png,contentType:'image/png'}));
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
  await field('Post slug').waitFor();const writer=await p.locator('.blog-writer').count();
  const scope=writer?p.frameLocator('.blog-writer'):p;
  const slug=await field('Post slug').inputValue();
  if(writer){
    await scope.locator('.tufte-document-title').waitFor();
    await p.keyboard.insertText('그림');
    await p.keyboard.press('Enter');
  }else await field('Post title').fill('그림');
  await button('Assets').click();
  await button('Public images').click();
  await field('Search Wikimedia Commons').fill('바다');
  await button('Search').click();
  await p.getByRole('alert').waitFor();
  await button('Search').click();
  const insert=p.getByRole('button',{name:/Insert into draft ·/}).first();
  await insert.waitFor({timeout:25000});
  assert.equal(await p.locator('.commons-search .credit').count(),1);
  assert.equal((await api({action:'commons-import',key:'https://example.com'})).ok,false);
  for(const width of [1280,375,320,1280]){
    await p.setViewportSize({width,height:840});
    await p.emulateMedia({colorScheme:width===320?'dark':'light'});
    assert.ok(await p.locator('dialog[open]').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+width+'.png'});
  }
  await p.getByRole('combobox',{name:'Insert as'}).selectOption('quilt');
  await insert.tap();
  await p.getByText(/Image added/).waitFor();
  const caption=scope.locator('figcaption').first();
  await caption.waitFor();
  const note=scope.locator('figure [data-kind="marginnote"]').first();
  assert.match(await note.innerText(),/작가/);
  assert.equal(await caption.locator('a').count(),0);
  assert.equal(await note.locator('a').count(),2);
  if(writer){
    await p.locator('.post-state').filter({hasText:'Draft saved'}).waitFor();
    const [post]=(await api({action:'list'})).value;
    const figure=post.document.lexicalState.root.children[0].children.find(n=>n.type==='tufte-figure');
    assert.match(figure.children[2].children[0].text,/바다/);
    assert.equal(figure.children[0].children[0].text,'작가 · ');
    await p.keyboard.insertText('공개 사진 설명');
    assert.match(await caption.innerText(),/^공개 사진 설명$/);
  }
  const [img]=(await api({action:'images'})).value;
  assert.equal((await fetch(app.origin+img.src)).status,404);
  const saved=await api({...img,action:'describe-image',title:'새 이름',credit:undefined});
  assert.equal(saved.value.credit.author,'작가');
  await button('Save draft').click();
  await p.getByText('Draft saved.').waitFor();
  await button('Publish saved draft').click();
  await p.getByText('Post published.').waitFor();
  const html=await (await fetch(app.origin+'/posts/'+slug+'/')).text();
  assert.match(html,/class="imagequilt"/);
  if(writer)assert.match(html,/공개 사진 설명/);
  for(const part of ['<figcaption','작가',img.credit.source,img.credit.licenseUrl,'CC BY-SA 4.0'])assert.ok(html.includes(part),part);
  const reader=await browser.newPage();
  await reader.goto(app.origin+'/posts/'+slug+'/');
  for(const width of [1280,375]){
    for(const [page,label] of [[reader,reader.locator('figcaption').first()],[p,caption]]){
      await page.setViewportSize({width,height:850});
      const alignment=await label.evaluate(el=>{
        const image=el.closest('figure').querySelector('img').getBoundingClientRect();
        const box=el.getBoundingClientRect();
        return {offset:Math.round(box.left-image.left),below:box.top>=image.bottom-1,
          fits:el.scrollWidth<=el.clientWidth+1};
      });
      assert.deepEqual(alignment,{offset:0,below:true,fits:true});
    }
    const credit=reader.locator('figure .marginnote').first();
    assert.equal(await credit.isVisible(),width>760);
    if(width<=760){
      await reader.locator('figure label.margin-toggle').first().click();
      await credit.waitFor();
    }else{
      const photo=await reader.locator('figure img').first().boundingBox();
      assert.ok((await credit.boundingBox()).x>=photo.x+photo.width);
    }
    assert.equal(await credit.locator('a').count(),2);
  }
  await reader.close();
  await p.setViewportSize({width:1280,height:720});
  const before=(await api({action:'list'})).value;
  await p.reload();await field('Admin token').fill(adminToken);await button('Sign in').click();
  await button('그림').click();
  await caption.waitFor();
  assert.equal(await note.locator('a').count(),2);
  if(writer)assert.match(await caption.innerText(),/^공개 사진 설명/);
  await p.waitForTimeout(1200);
  assert.deepEqual((await api({action:'list'})).value,before);
  assert.deepEqual(errors,[]);
  console.log('Commons search retry, insertion, private storage, attribution, publication and reopen OK');
}finally{
  await browser?.close();await app.close();await rm(dataDirectory,{recursive:true,force:true});
}
