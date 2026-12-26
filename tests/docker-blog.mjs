import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';

const token = randomBytes(32).toString('hex');
const scratch = await mkdtemp(join(process.env.TUFTE_BLOG_TEST_SECRET_DIR ?? tmpdir(), 'tufte-p8-'));
const tokenFile = join(scratch, 'admin-token');
const project = 'tufte-p8-' + randomBytes(5).toString('hex');
const imageTag = process.env.TUFTE_BLOG_IMAGE_TAG ?? 'local';
const port = Number(process.env.TUFTE_BLOG_TEST_PORT ?? 15292);
const main = {name:project, port};
const restored = {name:project + '-restore', port:port+1};
const url = ({port}) => 'http://127.0.0.1:' + port;
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=', 'base64');

function compose(site, args, {input, cleanup = false} = {}) {
  const child = spawnSync('docker', ['compose','-p',site.name,...args], {
    env:{...process.env,TUFTE_BLOG_ADMIN_TOKEN_PATH:tokenFile,TUFTE_BLOG_IMAGE_TAG:imageTag,
      TUFTE_BLOG_HOST_PORT:String(site.port),TUFTE_BLOG_ORIGIN:url(site)},
    input, timeout:120_000, maxBuffer:32*1024*1024,
  });
  if (child.status !== 0) {
    const message = 'docker compose ' + args.join(' ') + '\n' + String(child.stderr ?? child.error);
    if (cleanup) console.error(message);
    else if (message.includes('bind source path does not exist') && message.includes(tokenFile)) {
      throw Error(message + '\nSet TUFTE_BLOG_TEST_SECRET_DIR to a private directory shared with the Docker VM.');
    } else throw Error(message);
  }
  return child.stdout;
}

async function fetchReady(site) {
  for (let attempt=0; attempt<25; attempt++) {
    try {
      const response=await fetch(url(site)+'/healthz',{signal:AbortSignal.timeout(1200)});
      if (response.ok) return;
    } catch (error) {
      if (attempt===24) throw error;
    }
    await new Promise(resolve=>setTimeout(resolve,400));
  }
  assert.fail('Published healthcheck did not become ready.');
}

function start(site) {
  compose(site,['up','-d','--no-build','--wait','--wait-timeout','40']);
  return fetchReady(site);
}

let browser;
try {
  await writeFile(tokenFile,token+'\n',{flag:'wx',mode:0o444});
  await start(main);
  assert.equal(String(compose(main,['exec','-T','blog','id','-u'])).trim(),'1000');
  compose(main,['exec','-T','blog','sh','-ec','test -r /run/secrets/admin_token && test -z "${TUFTE_BLOG_ADMIN_TOKEN:-}" && test ! -w /app && test -w /var/lib/tufte']);
  compose(main,['exec','-T','blog','sh','-ec','test ! -e /usr/local/bin/npm && test ! -e /app/examples/blog/node_modules/@lexical-tufte/editor-react']);
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const page=await browser.newPage();
  const status=page.getByRole('status');
  await page.goto(url(main)+'/admin/');
  await page.getByLabel('Admin token').fill(token);
  await page.getByRole('button',{name:'Sign in'}).click();
  await status.filter({hasText:'Signed in.'}).waitFor();
  await page.getByLabel('New post title').fill('Container rehearsal');
  await page.getByLabel('New post slug').fill('container-rehearsal');
  await page.getByRole('button',{name:'Create draft'}).click();
  await status.filter({hasText:'Draft created.'}).waitFor();
  await page.getByRole('textbox',{name:'Post body'}).click();
  await page.keyboard.insertText('Persisted from Docker');
  await page.getByText('Add image',{exact:true}).click();
  await page.getByLabel('Image alt text').fill('Container image');
  await page.getByLabel('Image file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:png});
  await status.filter({hasText:'Image added.'}).waitFor();
  const asset = await page.getByRole('img',{name:'Container image'}).getAttribute('src');
  assert.match(asset,/^\/assets\//);
  assert.equal((await fetch(url(main)+asset)).status,404);
  await page.getByRole('button',{name:'Save draft'}).click();
  await status.filter({hasText:'Draft saved.'}).waitFor();
  await page.getByRole('button',{name:'Publish saved draft'}).click();
  await status.filter({hasText:'Post published.'}).waitFor();
  await page.getByLabel('Post title',{exact:true}).fill('Private container draft');
  await page.getByRole('button',{name:'Save draft'}).click();
  await status.filter({hasText:'Draft saved.'}).waitFor();
  const article='/posts/container-rehearsal/';

  async function verifyPublished(site) {
    const response=await fetch(url(site)+article);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-security-policy'),/script-src 'none'/);
    const html=await response.text();
    assert.match(html,/Persisted from Docker/);
    assert.doesNotMatch(html,/<script|admin\/assets/);
    assert.doesNotMatch(html,/Private container draft/);
    assert.deepEqual(Buffer.from(await (await fetch(url(site)+asset)).arrayBuffer()),png);
    assert.equal((await fetch(url(site)+'/admin/api')).status,401);
  }

  await verifyPublished(main);
  compose(main,['stop']);
  const report=JSON.parse(String(compose(main,['ps','--all','--format','json'])).trim());
  const container=Array.isArray(report)?report[0]:report;
  assert.equal(container.ExitCode,0,'SIGTERM shutdown');
  const backup=compose(main,['run','--rm','--no-deps','-T','blog','tar','-C','/var/lib/tufte','-cf','-','.']);
  assert.ok(backup.length>0);
  await start(main);
  await verifyPublished(main);
  assert.equal((await page.request.get(url(main)+'/admin/api')).status(),401,'Restart clears the previous session');

  compose(main,['kill','--signal','SIGKILL','blog']);
  await start(main);
  await verifyPublished(main);
  compose(restored,['run','--rm','--no-deps','-T','blog','tar','-C','/var/lib/tufte','-xf','-'],{input:backup});
  await start(restored);
  await verifyPublished(restored);
  const restoredHeaders={'Content-Type':'application/json',Origin:url(restored)};
  const login=await fetch(url(restored)+'/admin/login',{
    method:'POST',headers:restoredHeaders,body:JSON.stringify({token}),
  });
  assert.equal(login.status,200);
  const drafts=await fetch(url(restored)+'/admin/api',{
    method:'POST',headers:{...restoredHeaders,Cookie:login.headers.get('set-cookie').split(';')[0]},
    body:JSON.stringify({action:'list'}),
  });
  assert.equal(drafts.status,200);
  assert.match(await drafts.text(),/Private container draft/);
  console.log('Compose passed: non-root, read-only, auth, publish, stop, restart, SIGKILL recovery, and volume backup/restore.');
} catch (error) {
  for (const site of [main,restored]) {
    console.error(String(compose(site,['logs','--no-color','--tail','25','blog'],{cleanup:true})));
  }
  throw error;
} finally {
  await browser?.close();
  for (const site of [restored,main]) compose(site,['down','--volumes'],{cleanup:true});
  await rm(scratch,{recursive:true,force:true});
}
