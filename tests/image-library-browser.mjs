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
  const library=button('Asset library');
  const dialog=p.getByRole('dialog');
  assert.equal((await api({action:'images'})).ok,false);
  await p.goto(app.origin+'/admin/');
  await field('Admin token').fill('invalid');
  await button('Sign in').click();
  await p.locator('#notice[data-error=true]').waitFor();
  await field('Admin token').fill(adminToken);
  await button('Sign in').click();
  await library.focus();await p.keyboard.press('Enter');
  await p.getByText(/No assets yet/).waitFor();
  const png={name:'바다.png',mimeType:'image/png',buffer:await dialog.screenshot()};
  const upload=p.getByLabel(/Upload assets/);
  await upload.setInputFiles([png,{...png,name:'bad.png',buffer:Buffer.from('invalid')}]);
  await dialog.getByRole('alert').waitFor();
  assert.match(await dialog.innerText(),/bad.png/);
  const [old]=(await api({action:'images'})).value;
  assert.equal((await fetch(app.origin+old.src)).status,404);
  await button('바다.png').tap();
  await field('Asset title').fill('겨울 바다');
  await field('Collection name').fill('여행');
  await field('Alternative text').fill('푸른 파도');
  await button('Save details').click();
  await p.getByText(/Asset details saved/).waitFor();
  assert.equal((await api({...old,action:'describe-image'})).ok,false);
  await button('Back to assets').click();
  await upload.setInputFiles(png);
  await p.getByText(/1 of 1 processed/).waitFor();
  await p.getByRole('combobox',{name:'Collection',exact:true}).selectOption('여행');
  await field('Search assets').fill('없는 제목');
  assert.equal(await dialog.locator('.image-grid button').count(),0);
  await field('Search assets').fill('파도');
  for(const width of [1280,768,375,320,1280]){
    await p.setViewportSize({width,height:760});
    await p.emulateMedia({colorScheme:width===320?'dark':'light'});
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const searchBox=await field('Search assets').boundingBox();
    const collectionBox=await p.getByRole('combobox',{name:'Collection',exact:true}).boundingBox();
    assert.ok(searchBox.height>=44);
    assert.equal(searchBox.height,collectionBox.height);
    if(width>=768)assert.equal(searchBox.y,collectionBox.y);
    await button('겨울 바다').waitFor();
  }
  await p.keyboard.press('Escape');assert.equal(await field('Search assets').inputValue(),'');await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert.ok(await library.evaluate(el=>el===document.activeElement));
  await button('New page').click();
  await p.getByText('Draft created.').waitFor();
  const slug=await field('Post slug').inputValue();
  const embedded=await p.locator('.blog-writer').count();
  if(embedded){
    assert.equal((await fetch(app.origin+'/admin/writer/')).status,401);
    const frame=p.frameLocator('.blog-writer');
    const heading=frame.locator('.tufte-document-title');
    await heading.getByText('제목 없음').first().waitFor();
    await p.keyboard.insertText('여행 기록 수정');
    assert.equal(await heading.innerText(),'여행 기록 수정');
    await frame.locator('section p').first().click();await p.keyboard.insertText('작은 해변');
    for(const width of [1280,375,320,1280]){
      await p.setViewportSize({width,height:850});
      await p.waitForTimeout(200);
      await p.locator('.blog-writer').scrollIntoViewIfNeeded();
      if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+width+'.png'});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const canvas=await p.locator('.blog-writer').boundingBox();
      assert.equal(canvas.width,width);
      assert.ok(canvas.y<=57);
      const line=await frame.locator('section p').first().boundingBox();
      const measure=width<=760?width*.84:Math.min(1400,width*.875)*.55;
      assert.ok(Math.abs(line.width-measure)<1);
      assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    }
  }
  if(!embedded)await field('Post title').fill('여행 기록 수정');
  await field('Summary').fill('내용 유지');
  const posts=button('Posts');
  await posts.focus();await p.keyboard.press('Enter');
  await p.getByRole('dialog',{name:'Posts'}).waitFor();
  for(const width of [1280,768,375,320,1280]){
    await p.setViewportSize({width,height:850});
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.equal(await dialog.locator('[aria-current=true]').count(),1);
  }
  await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert.ok(await posts.evaluate(el=>el===document.activeElement));
  await posts.tap();await dialog.locator('[aria-current=true]').tap();
  assert.equal(await field('Summary').inputValue(),'내용 유지');
  assert.equal(await p.locator('aside:visible').count(),0);
  if(embedded)assert.ok((await p.locator('.blog-writer').boundingBox()).width>=1200);
  await library.click();
  await button('겨울 바다').click();
  assert.equal(await field('Alternative text').inputValue(),'푸른 파도');
  assert.equal(await p.getByRole('combobox',{name:'Insert as'}).inputValue(),'figure');
  await button('Insert into draft').click();
  if(embedded){
    const frame=p.frameLocator('.blog-writer');
    const caption=frame.locator('figure > figcaption').first();
    await caption.waitFor();
    await p.waitForTimeout(120);
    assert.equal(await caption.innerText(),'겨울 바다');
    await p.keyboard.insertText('겨울 해변');
    assert.equal(await caption.innerText(),'겨울 해변');
    await p.keyboard.press('Enter');
    await p.keyboard.insertText('그림 다음');
    await frame.locator('figure + p').filter({hasText:'그림 다음'}).waitFor();
    await library.click();await button('겨울 바다').click();
    await p.getByRole('combobox',{name:'Insert as'}).selectOption('quilt');
    const size=await dialog.locator('.large-image').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];});
    for(const width of [375,320,1280]){
      await p.setViewportSize({width,height:800});
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    }
    await p.evaluate(()=>{
      const decode=HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode=function(){
        HTMLImageElement.prototype.decode=decode;
        return Promise.reject(new Error('Failed to decode'));
      };
    });
    await button('Insert into draft').tap();
    await dialog.getByRole('alert').filter({hasText:'Cannot read'}).waitFor();
    assert.equal(await frame.locator('figure').count(),1);
    await button('Insert into draft').tap();
    await frame.locator('figure').nth(1).waitFor();
    await p.waitForTimeout(120);
    assert.equal(await frame.locator('figcaption').nth(1).innerText(),'겨울 바다');
    await p.keyboard.insertText('모음 그림');
    assert.equal(await frame.locator('figcaption').nth(1).innerText(),'모음 그림');
    await p.locator('.post-state').filter({hasText:'Draft saved'}).waitFor();
    const [post]=(await api({action:'list'})).value;
    const figures=post.document.lexicalState.root.children[0].children.filter(n=>n.type==='tufte-figure');
    assert.deepEqual(figures.map(n=>n.children[0].type),['tufte-inline-image','tufte-imagequilt']);
    const quilt=figures[1].children[0];
    assert.deepEqual([quilt.width,quilt.height],size);
    await library.click();await button('겨울 바다').click();
    assert.equal(await p.getByRole('combobox',{name:'Insert as'}).inputValue(),'figure');
    await button('Insert into draft').click();
    await frame.locator('figcaption').nth(2).waitFor();
    await p.keyboard.press('Enter');
    await dialog.waitFor({state:'hidden'});
    assert.equal(await frame.locator('figcaption').nth(2).innerText(),'겨울 바다');
    await p.keyboard.insertText('설명 건너뛰기');
    await frame.locator('figure + p').filter({hasText:'설명 건너뛰기'}).waitFor();
    await library.click();await button('겨울 바다').click();
    await button('Insert into draft').click();
    await frame.locator('figcaption').nth(3).waitFor();
    await p.keyboard.press('Backspace');
    await p.locator('.post-state').filter({hasText:'Draft saved'}).waitFor();
  }
  assert.equal(await field('Summary').inputValue(),'내용 유지');
  await button('Save draft').click();
  await p.getByText('Draft saved.').waitFor();
  assert.equal((await fetch(app.origin+old.src)).status,404);
  await button('Publish saved draft').click();
  await p.getByText('Post published.').waitFor();
  const html=await (await fetch(app.origin+'/posts/'+slug+'/')).text();
  assert.match(html,/푸른 파도/);
  if(embedded){
    assert.match(html,/<figcaption[^>]*>겨울 해변<\/figcaption>/);
    assert.match(html,/class="imagequilt"/);
    assert.match(html,/모음 그림/);
    assert.match(html,/여행 기록 수정/);assert.match(html,/작은 해변/);}
  assert.equal((await fetch(app.origin+old.src)).status,200);
  if(embedded){
    assert.equal(html.match(/<figcaption[ >]/g)?.length,3);
    assert.ok(!html.includes('Write a caption'));
    const before=(await api({action:'list'})).value;
    await p.reload();await field('Admin token').fill(adminToken);await button('Sign in').click();
    await button('여행 기록 수정').click();
    const frame=p.frameLocator('.blog-writer');
    const empty=frame.locator('figure > figcaption').nth(3);
    await empty.waitFor();
    assert.equal((await empty.innerText()).trim(),'');
    assert.equal(await frame.locator('figcaption').nth(2).innerText(),'겨울 바다');
    await p.waitForTimeout(1250);
    assert.deepEqual((await api({action:'list'})).value,before);
    await empty.click();await p.keyboard.insertText('나중에 쓴 설명');
    await p.locator('.post-state').filter({hasText:'Draft saved'}).waitFor();
    assert.match(JSON.stringify((await api({action:'list'})).value),/나중에 쓴 설명/);
    const root=frame.locator('.tufte-document [contenteditable=true]').first();
    await root.evaluate(el=>{
      el.focus();
      const figures=el.querySelectorAll('figure');
      el.ownerDocument.getSelection().setBaseAndExtent(figures[2],0,figures[3],2);
    });
    await p.waitForTimeout(75);
    await p.keyboard.press('Backspace');
    await p.waitForTimeout(100);
    assert.equal(await frame.locator('figure').count(),2);
    assert.equal(await p.getByRole('alert').count(),0);
    await p.keyboard.insertText('삭제 후에도 자동 저장');
    await p.locator('.post-state').filter({hasText:'Draft saved'}).waitFor();
    assert.match(JSON.stringify((await api({action:'list'})).value),/삭제 후에도 자동 저장/);
    assert.equal(await (await fetch(app.origin+'/posts/'+slug+'/')).text(),html);
  }
  assert.deepEqual(errors,[]);
  console.log('Asset library OK');
}finally{
  await browser?.close();await app.close();await rm(dataDirectory,{recursive:true,force:true});
}
