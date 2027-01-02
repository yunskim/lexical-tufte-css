import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {blogFields} from './blog-fields.mjs';
import {startBlog} from '../examples/blog/server.mjs';
import {exportSite} from '../examples/blog/export.mjs';

const dataDirectory=await mkdtemp(join(tmpdir(),'media-'));
const adminToken=randomBytes(32).toString('hex');
const app=await startBlog({dataDirectory,adminToken});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const p=await browser.newPage({hasTouch:true});
  p.setDefaultTimeout(8000);
  const b=name=>p.getByRole('button',{name,exact:true});
  const login=async()=>{
    await p.goto(app.origin+'/admin/');
    await p.getByLabel('Admin token').fill(adminToken);
    await b('Sign in').click();
  };
  const files=[{name:'가이드.pdf',mimeType:'application/pdf',buffer:await p.pdf()}];
  for(const [ext,codec] of [['mp4','libx264'],['webm','libvpx']]){
    const path=join(dataDirectory,'test.'+ext);
    execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c=green:s=96x64:d=1','-c:v',codec,path]);
    files.push({name:'영상.'+ext,mimeType:'video/'+ext,buffer:await readFile(path)});
  }
  await login();await b('New page').click();
  await p.getByText('Draft created.').waitFor();
  const slug=await p.getByLabel('Post slug').inputValue();
  const fields=await blogFields(p);
  await fields.setTitle('Media test');
  await p.getByText('Versions and recovery',{exact:true}).click();
  const restore=p.getByLabel('Restore draft backup');
  async function audit(input){
    for(const width of [1280,375,320,1280]){
      await p.setViewportSize({width,height:850});
      await p.emulateMedia({colorScheme:width===320?'dark':'light'});
      await input.click({trial:true});
      await input.focus();
      assert.ok(await input.evaluate(el=>{
        const style=getComputedStyle(el,'::file-selector-button');
        return el===document.activeElement&&parseFloat(style.minHeight)>=44&&style.borderRadius==='5px'&&
          el.getBoundingClientRect().right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth+1;
      }));
    }
    const chooser=p.waitForEvent('filechooser');
    await p.keyboard.press('Enter');await (await chooser).setFiles([]);
  }
  await audit(restore);
  p.once('dialog',dialog=>dialog.accept());
  await restore.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')});
  await p.getByText('Invalid backup JSON.').waitFor();
  const sources=[];
  for(const file of files){
    if(!await b('Assets').isVisible())await b('Menu').tap();
    await b('Assets').tap();
    const dialog=p.getByRole('dialog');
    const upload=dialog.getByLabel(/Upload assets/);
    if(!sources.length){
      await audit(upload);
      await upload.setInputFiles([...files,...files.map(f=>({...f,name:'bad-'+f.name,buffer:Buffer.from('bad')}))]);
      await dialog.getByText(/3 of 6 processed/).waitFor();
      assert.match(await dialog.getByRole('alert').innerText(),/bad-영상.mp4/);
    }
    await dialog.getByRole('button',{name:new RegExp(file.name)}).tap();
    assert.equal(await dialog.getByLabel('Insert as').count(),0);
    const pdf=file.mimeType==='application/pdf';
    const src=await dialog.locator(pdf?'a':'video').getAttribute(pdf?'href':'src');
    sources.push(src);
    assert.equal((await fetch(app.origin+src)).status,404);
    if(process.env.MEDIA_COMPLETION){
      await p.keyboard.press('Escape');
      await fields.body.evaluate(el=>{el.closest('[contenteditable=true]').focus();getSelection().collapse(el,0);});
      await p.keyboard.insertText(' [[asset:'+file.name);
      await fields.scope.getByRole('option',{name:new RegExp(file.name)}).waitFor();
      await p.keyboard.press('Enter');
    }else await b('Insert into draft').click();
    await fields.scope.locator('[contenteditable=true] a:not([download])[href="'+src+'"]').waitFor();
    await fields.scope.locator('.blog-media '+(pdf?'iframe':'video')+'[src="'+src+'"]').waitFor();
    await p.locator('.post-state').filter({hasText:'Draft saved'}).waitFor();
  }
  await login();await b('Media test').click();
  const reopened=(await blogFields(p)).scope;
  await reopened.getByText('영상.webm').waitFor();
  assert.equal(await reopened.locator('.blog-media video').count(),2);
  assert.equal(await reopened.locator('.blog-media a[download]').getAttribute('href'),sources[0]);
  await b('Preview').click();
  await p.frameLocator('iframe[title="Publication preview"]').locator('video').first().waitFor();
  await b('Publish saved draft').click();
  await p.getByText('Post published.').waitFor();
  const publicPage=await browser.newPage();
  await publicPage.goto(app.origin+'/posts/'+slug+'/');
  assert.equal(await publicPage.locator('video').count(),2);
  const pdfFrame=publicPage.locator('iframe[src$=".pdf"]');
  assert.equal(await pdfFrame.getAttribute('src'),sources[0]);
  assert.equal(await publicPage.locator('a[download]').getAttribute('href'),sources[0]);
  if(process.env.EVIDENCE){
    await pdfFrame.scrollIntoViewIfNeeded();
    await publicPage.waitForTimeout(1000);
    await pdfFrame.screenshot({path:join(process.env.EVIDENCE,'pdf.png')});
  }
  assert.equal(await publicPage.getByText('가이드.pdf').getAttribute('href'),sources[0]);
  for(const src of sources){
    const reply=await fetch(app.origin+src);
    assert.deepEqual(Buffer.from(await reply.arrayBuffer()),files[sources.indexOf(src)].buffer);
    if(src.endsWith('.pdf'))continue;
    const partial=await fetch(app.origin+src,{headers:{Range:'bytes=0-9'}});
    assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,10);
    assert.equal((await fetch(app.origin+src,{headers:{Range:'bytes=9999999-'}})).status,416);
    await publicPage.locator('video[src="'+src+'"]').evaluate(async v=>{v.muted=true;await v.play();v.pause();});
  }
  const output=join(dataDirectory,'export');
  await exportSite({dataDirectory,output,baseURL:'https://blog.example/'});
  for(const src of sources)assert.deepEqual(await readFile(join(output,src)),files[sources.indexOf(src)].buffer);
  await b('Unpublish').click();await p.getByText('Post unpublished.').waitFor();
  for(const src of sources)assert.equal((await fetch(app.origin+src)).status,404);
  console.log('File controls, media, autosave, reopen, playback, ranges, export and unpublish OK');
}finally{await browser?.close();await app.close();await rm(dataDirectory,{recursive:true,force:true});}
