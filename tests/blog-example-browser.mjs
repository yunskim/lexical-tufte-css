import {blogFields,insertLibraryImage} from './blog-fields.mjs';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {cp,readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {startBlog} from '../examples/blog/server.mjs';
import {exportSite} from '../examples/blog/export.mjs';

const root=await mkdtemp(join(tmpdir(),'tufte-blog-example-'));
const rehearsal=await mkdtemp(join(tmpdir(),'tufte-blog-rehearsal-'));
const token=randomBytes(32).toString('hex');
const app=await startBlog({dataDirectory:root,adminToken:token,...(process.env.SIMPLE_BLOG?{useWriter:false}:{})});
let browser;
let restoredApp;
const endpoint=path=>app.origin+path;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=','base64');

try{
  assert.equal((await fetch(endpoint('/admin/api'))).status,401);
  assert.equal((await fetch(endpoint('/admin/login'),{
    method:'POST',headers:{origin:'https://unrelated.example','content-type':'application/json'},body:JSON.stringify({token}),
  })).status,403);
  browser=process.env.TUFTE_BLOG_BROWSER==='webkit'
    ? await (await import('../playground/browser-test-runtime.mjs')).launchPlaygroundBrowser()
    : await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
  });
  const page=await browser.newPage({viewport:{width:1100,height:900}});
  const errors=[];
  const adminScriptRequests=new Set();
  page.on('request',request=>{
    if (request.resourceType()==='script' && new URL(request.url()).pathname.startsWith('/admin/'))
      adminScriptRequests.add(request.url());
  });
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.goto(endpoint('/admin/'));
  const status=page.getByRole('status');
  await page.getByLabel('Admin token').fill(token);
  await page.getByRole('button',{name:'Sign in'}).click();
  await status.filter({hasText:'Signed in.'}).waitFor();
  const loginScripts=adminScriptRequests.size;
  assert.ok(loginScripts>0,'Administrator shell should load a browser entry');
  await page.getByRole('button',{name:'New page'}).click();
  await status.filter({hasText:'Draft created.'}).waitFor().catch(async()=>{throw Error((await status.textContent())??'No create status');});

  const contextHeaders={origin:app.origin};
  const api=async data=>{
    const reply=await page.request.post(endpoint('/admin/api'),{headers:contextHeaders,data});
    const result=await reply.json();
    assert.ok(result.ok,JSON.stringify(result.diagnostics));
    return result.value;
  };
  const [created]=await api({action:'list'});
  const id=created.document.id;
  const initialSlug=created.metadata.slug;
  assert.match(initialSlug,/^page-[0-9-]+-[a-f0-9]{12}$/);
  assert.equal(created.document.title,'제목 없음');
  assert.equal((await page.request.post(endpoint('/admin/api'),{data:{action:'list'},headers:{origin:'https://unrelated.example'}})).status(),403);
  assert.equal((await fetch(endpoint('/posts/'+initialSlug+'/'))).status,404);
  assert.equal((await page.request.post(endpoint('/admin/upload'),{
    headers:{...contextHeaders,'content-type':'image/svg+xml'},data:Buffer.from('<svg width="10" height="10"></svg>'),
  })).status(),422);
  const fields=await blogFields(page);
  await fields.setTitle('A & B');
  await fields.body.click();
  assert.ok(adminScriptRequests.size>loginScripts,'Editor code should be fetched only when a draft opens');
  await page.keyboard.insertText('Published body');
  await page.getByLabel('Summary').fill('Filed under & tests');
  await page.getByLabel('Tags',{exact:true}).fill('테스트, publications');
  await insertLibraryImage(page,'pixel.png',png,'Managed picture');
  await status.filter({hasText:'Image added.'}).waitFor();
  const image=fields.scope.getByRole('img',{name:'Managed picture'});
  const assetPath=await image.getAttribute('src');
  assert.match(assetPath,/^\/assets\/[a-f0-9]{64}\.png$/);
  assert.equal((await fetch(endpoint(assetPath))).status,404);
  const privateImage=await page.request.get(endpoint(assetPath));
  assert.equal(privateImage.status(),200);
  assert.equal(privateImage.headers()['cache-control'],'no-store');
  assert.equal(await page.getByRole('button',{name:'Publish saved draft'}).isEnabled(),false);

  await page.getByRole('button',{name:'Preview',exact:true}).click();
  await page.frameLocator('iframe[title="Publication preview"]').getByText('Published body').waitFor();
  await page.getByRole('button',{name:'Save draft'}).click();
  await status.filter({hasText:'Draft saved.'}).waitFor();
  await page.getByRole('button',{name:'Publish saved draft'}).click();
  await status.filter({hasText:'Post published.'}).waitFor();

  const reader=await browser.newPage({storageState:await page.context().storageState()});
  await reader.goto(endpoint('/posts/'+initialSlug+'/'));
  await reader.getByRole('link',{name:'Edit',exact:true}).click();
  const summary=reader.getByLabel('Summary',{exact:true});
  await summary.waitFor();
  const read=reader.getByRole('button',{name:'Read',exact:true});
  await read.click();
  await reader.waitForURL(endpoint('/posts/'+initialSlug+'/'));
  await reader.getByRole('link',{name:'Edit',exact:true}).click();
  await summary.fill('Do not lose this draft');
  await reader.route('**/admin/api',route=>route.fulfill({json:{ok:false,diagnostics:[{message:'Save unavailable'}]}}));
  await read.click();
  await reader.getByText('Error: Save unavailable',{exact:true}).waitFor();
  assert.equal(await summary.inputValue(),'Do not lose this draft');
  await reader.close();

  const publicPage=await browser.newPage({javaScriptEnabled:false});
  await publicPage.goto(endpoint('/posts/'+initialSlug+'/'));
  await publicPage.getByRole('heading',{name:'A & B'}).waitFor();
  assert.equal(await publicPage.locator('script,[contenteditable]').count(),0);
  const publicBody=await (await fetch(endpoint('/posts/'+initialSlug+'/'))).text();
  assert.match(publicBody,/A &amp; B/);
  assert.doesNotMatch(publicBody,/post-mode|admin\/assets|tufte_blog_session/);
  assert.ok(publicBody.includes(endpoint('/posts/'+initialSlug+'/')));
  const publicImage=await fetch(endpoint(assetPath));
  assert.equal(publicImage.headers.get('content-type'),'image/png');
  assert.equal(publicImage.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await publicImage.arrayBuffer()),png);
  assert.match(await (await fetch(endpoint('/rss.xml'))).text(),/Filed under &amp; tests/);
  assert.match(await (await fetch(endpoint('/atom.xml'))).text(),/A &amp; B/);
  assert.match(await (await fetch(endpoint('/sitemap.xml'))).text(),new RegExp('posts/'+initialSlug));
  assert.match(await (await fetch(endpoint('/robots.txt'))).text(),/Disallow: \/admin\//);

  const restoreURL=endpoint('/admin/recovery/'+id+'/editor');
  const uploaded=await page.request.put(restoreURL,{headers:contextHeaders,data:{
    postId:id,sessionId:'editor',baseRevision:2,sequence:1,expectedSequence:0,
    savedAt:'2026-10-16T00:00:00Z',payload:'{"privateBuffer":"keep private"}',
  }});
  assert.equal(uploaded.status(),200);
  assert.equal((await fetch(restoreURL)).status,401);
  const [first]= (await api({action:'open',id})).snapshots;
  for (const action of ['backup','restore-draft','restore-publication','delete']) {
    const denied=await fetch(endpoint('/admin/api'),{
      method:'POST',
      headers:{...contextHeaders,'Content-Type':'application/json'},
      body:JSON.stringify({action,id}),
    });
    assert.equal(denied.status,401,action);
    assert.equal(denied.headers.get('cache-control'),'no-store',action);
  }
  const backup=await page.request.post(endpoint('/admin/api'),{
    headers:contextHeaders,data:{action:'backup',id},
  });
  assert.equal(backup.status(),200);
  assert.equal(backup.headers()['cache-control'],'no-store');
  assert.equal((await backup.json()).ok,true);

  await fields.setTitle('Second edition');
  await page.getByRole('button',{name:'Save draft'}).click();
  await status.filter({hasText:'Draft saved.'}).waitFor();
  assert.match(await (await fetch(endpoint('/posts/'+initialSlug+'/'))).text(),/A &amp; B/);
  await page.getByRole('button',{name:'Publish saved draft'}).click();
  await status.filter({hasText:'Post published.'}).waitFor();
  await page.getByText('Versions and recovery',{exact:true}).click();
  await page.getByLabel('Post slug',{exact:true}).fill('second-post');
  await page.getByRole('button',{name:'Rename'}).click();
  await status.filter({hasText:'Slug updated.'}).waitFor();
  const redirect=await fetch(endpoint('/posts/'+initialSlug+'/'),{redirect:'manual'});
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.get('location'),'/posts/second-post/');

  const omitted=join(root,'missing-asset-output');
  await rm(join(root,'images',assetPath.split('/').at(-1)));
  await assert.rejects(exportSite({dataDirectory:root,output:omitted,baseURL:'https://blog.example/'}),/missing or invalid/);
  const reupload=await page.request.post(endpoint('/admin/upload'),{
    headers:{...contextHeaders,'content-type':'image/png'},data:png,
  });
  assert.equal(reupload.status(),200);

  await fields.setTitle('Private buffer title');
  await page.getByRole('button',{name:'Save private recovery'}).click();
  await status.filter({hasText:'Private recovery saved.'}).waitFor();
  await fields.setTitle('Changed unsaved title');
  await page.getByRole('button',{name:'List recovery copies'}).click();
  await status.filter({hasText:'Private recovery copies loaded.'}).waitFor();
  const choices=page.getByRole('combobox',{name:'Recovery copy',exact:true});
  await choices.selectOption(await choices.locator('option').filter({hasText:'Revision 4'}).getAttribute('value'));
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Open recovery copy'}).click();
  await status.filter({hasText:'Recovery loaded into the editor.'}).waitFor();
  assert.equal(await fields.titleValue(),'Private buffer title');
  assert.equal((await api({action:'open',id})).draft.document.title,'Second edition');
  await fields.setTitle('Second edition');

  const publishedPath=join(root,'public-output');
  await exportSite({dataDirectory:root,output:publishedPath,baseURL:'https://blog.example/'});
  assert.doesNotMatch(await readFile(join(publishedPath,'posts','second-post','index.html'),'utf8'),/post-mode/);
  assert.match(await readFile(join(publishedPath,'posts','second-post','index.html'),'utf8'),/Second edition/);
  assert.match(await readFile(join(publishedPath,'posts',initialSlug,'index.html'),'utf8'),/https:\/\/blog.example\/posts\/second-post\//);
  assert.doesNotMatch(await readFile(join(publishedPath,'index.html'),'utf8'),/keep private|admin\/assets/);
  assert.deepEqual(await readFile(join(publishedPath,...assetPath.split('/').filter(Boolean))),png);
  await assert.rejects(exportSite({dataDirectory:root,output:publishedPath,baseURL:'https://blog.example/'}),{code:'EEXIST'});
  // The last modifying request has settled. Copy the stores at this checkpoint.
  for (const folder of ['posts','images']) {
    await cp(join(root,folder),join(rehearsal,folder),{recursive:true});
  }

  await page.getByRole('button',{name:'Unpublish',exact:true}).click();
  await status.filter({hasText:'Post unpublished.'}).waitFor();
  assert.equal((await fetch(endpoint('/posts/second-post/'))).status,404);
  assert.equal((await fetch(endpoint(assetPath))).status,404);
  await page.getByLabel('Publication snapshot').selectOption(first.id);
  await page.getByRole('button',{name:'Restore publication'}).click();
  await status.filter({hasText:'Publication restored.'}).waitFor();
  assert.match(await (await fetch(endpoint('/posts/second-post/'))).text(),/A &amp; B/);
  assert.equal((await api({action:'open',id})).draft.document.title,'Second edition');
  await page.getByRole('button',{name:'Unpublish',exact:true}).click();
  await status.filter({hasText:'Post unpublished.'}).waitFor();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Delete',exact:true}).click();
  await status.filter({hasText:'Post deleted.'}).waitFor();
  assert.deepEqual(await api({action:'list'}),[]);
  assert.equal((await fetch(endpoint(assetPath))).status,404);
  assert.deepEqual(errors,[]);
  restoredApp=await startBlog({dataDirectory:rehearsal,adminToken:token});
  const restoredPath=restoredApp.origin+'/posts/second-post/';
  const restoredPage=await browser.newPage({javaScriptEnabled:false});
  await restoredPage.goto(restoredPath);
  await restoredPage.getByRole('heading',{name:'Second edition'}).waitFor();
  assert.equal((await fetch(restoredApp.origin+'/admin/api')).status,401);
  assert.deepEqual(Buffer.from(await (await fetch(restoredApp.origin+assetPath)).arrayBuffer()),png);
  const restoredHeaders={'Content-Type':'application/json',Origin:restoredApp.origin};
  const restoredSession=await fetch(restoredApp.origin+'/admin/login',{
    method:'POST',headers:restoredHeaders,body:JSON.stringify({token}),
  });
  assert.equal(restoredSession.status,200);
  const restoredDraft=await fetch(restoredApp.origin+'/admin/api',{
    method:'POST',headers:{...restoredHeaders,Cookie:restoredSession.headers.get('set-cookie').split(';')[0]},
    body:JSON.stringify({action:'open',id}),
  });
  assert.equal(restoredDraft.status,200);
  assert.equal((await restoredDraft.json()).value.draft.document.title,'Second edition');
  assert.equal((await fetch(endpoint('/posts/second-post/'))).status,404);
  console.log('Blog backup rehearsal passed: independent restored public post, draft and image, original deletion retained.');
  console.log('P5 blog browser passed: edit, managed image, preview, drafts, publish, metadata, rename, static export, private recovery, restore and delete.');
} finally {
  await browser?.close();
  await restoredApp?.close();
  await app.close();
  await rm(root,{recursive:true,force:true});
  await rm(rehearsal,{recursive:true,force:true});
}
