// Pass the extracted blog directory and original public origin. Only a private copy is mutated.
import assert from 'node:assert/strict';
import {createHash, randomBytes} from 'node:crypto';
import {cp, lstat, mkdtemp, rm, stat} from 'node:fs/promises';
import {crc32} from 'node:zlib';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startBlog} from '../examples/blog/server.mjs';

const [, , source, baseURL] = process.argv;
assert.ok(source && baseURL && new URL(baseURL).origin === baseURL);
assert.ok((await stat(join(source, 'posts/state.json'))).isFile());
const hash = value => createHash('sha256').update(value).digest('hex');
const work = await mkdtemp(join(tmpdir(), 'tufte-p67-'));
const dataDirectory = join(work, 'blog');
const adminToken = randomBytes(32).toString('hex');
let app;
try {
  await cp(source, dataDirectory, {recursive:true, filter:async path => {
    const info = await lstat(path);
    assert.ok(info.isDirectory() || info.isFile(), 'Unexpected backup entry');
    return true;
  }});
  app = await startBlog({dataDirectory, adminToken, baseURL});
  const headers = {Origin:app.origin, 'Content-Type':'application/json'};
  const post = (path, data) => fetch(app.origin + path, {method:'POST', headers, body:JSON.stringify(data)});
  const login = await post('/admin/login', {token:adminToken});
  assert.equal(login.status, 200);
  headers.Cookie = login.headers.get('set-cookie').split(';')[0];
  async function api(data, status = 200) {
    const res = await post('/admin/api', data);
    assert.equal(res.status, status, data.action);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const result = await res.json();
    assert.equal(result.ok, status === 200);
    return result.ok ? result.value : result.diagnostics[0].code;
  }
  const list = await api({action:'list'});
  assert.ok(list.length);
  let published = 0;
  for (const {document:{id}} of list) {
    const open = () => api({action:'open', id});
    const entry = await open();
    const {draft, head} = entry;
    const {revision, slug, summary, tags} = draft.metadata;
    if (!head.snapshotId) continue;
    const url = app.origin + '/posts/' + encodeURIComponent(slug) + '/';
    const read = async () => {
      const res = await fetch(url, {redirect:'error'});
      assert.equal(res.status, 200);
      return hash(await res.text());
    };
    const original = await read();
    console.log('Public and admin SHA-256:', original, hash(JSON.stringify(entry)));
    const backup = await api({action:'backup', id});
    assert.equal(await api({action:'delete', id, revision}, 422), 'POST_IS_PUBLIC');
    await api({action:'save', id, revision, summary, tags,
      document:{...draft.document, title:'P6.7 temporary ' + randomBytes(4).toString('hex')}});
    assert.equal(await read(), original);
    const restore = {action:'restore-draft', id, backup, revision:revision+1};
    const changed = await open();
    assert.notEqual(hash(JSON.stringify(changed.draft.document)), hash(JSON.stringify(draft.document)));
    assert.equal(await api({...restore, revision}, 409), 'REVISION_CONFLICT');
    await api({...restore, backup:{}}, 422);
    assert.equal(hash(JSON.stringify(await open())), hash(JSON.stringify(changed)));
    await api(restore);
    const after = await open();
    assert.equal(after.draft.metadata.revision, revision+2);
    assert.equal(hash(JSON.stringify(after.draft.document)), hash(JSON.stringify(draft.document)));
    assert.equal(hash(JSON.stringify(after.head)), hash(JSON.stringify(head)));
    assert.equal(hash(JSON.stringify(after.snapshots)), hash(JSON.stringify(entry.snapshots)));
    assert.equal(await read(), original);
    await api({action:'unpublish', id, generation:head.generation});
    assert.equal((await fetch(url)).status, 404);
    await api({action:'restore-publication', id, snapshotId:head.snapshotId, generation:head.generation+1});
    assert.equal(await read(), original);
    published++;
  }
  assert.ok(published);

  // Use a new draft in the scratch copy for destructive lifecycle checks.
  const slug = 'p67-' + randomBytes(8).toString('hex');
  await api({action:'create', slug, title:'P6.7 image permissions'});
  const {document, metadata} = (await api({action:'list'})).find(item => item.metadata.slug === slug);
  const {id} = document;
  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=', 'base64');
  // Distinct content even if an existing article uses the same test pixel.
  const chunk = Buffer.from('tEXtComment\0' + slug);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(chunk.length - 4);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(chunk));
  const png = Buffer.concat([pixel.subarray(0, -12), size, chunk, checksum, pixel.subarray(-12)]);
  const upload = await fetch(app.origin + '/admin/upload', {
    method:'POST', headers:{...headers, 'Content-Type':'image/png'}, body:png,
  });
  assert.equal(upload.status, 200);
  const asset = (await upload.json()).value;
  assert.equal(asset.sha256, hash(png));
  assert.equal(asset.src, '/assets/' + hash(png) + '.png');
  const image = app.origin + asset.src;
  const privateImage = await fetch(image, {headers});
  assert.equal(privateImage.status, 200);
  assert.equal(privateImage.headers.get('cache-control'), 'no-store');
  document.assets.push(asset);
  document.lexicalState.root.children[0].children.push({
    type:'tufte-figure', version:1, width:'body', direction:null, format:'', indent:0,
    children:[{type:'tufte-inline-image', version:1, src:asset.src, assetId:asset.id, alt:'P6.7 pixel'}],
  });
  await api({action:'save', id, document, revision:metadata.revision, summary:'', tags:[]});
  assert.equal((await fetch(image)).status, 404);
  const entry = await api({action:'open', id});
  const revision = entry.draft.metadata.revision;
  await api({action:'publish', id, revision, generation:entry.head.generation});
  await app.close();
  app = await startBlog({dataDirectory, adminToken, baseURL});
  headers.Origin = app.origin;
  assert.equal((await fetch(app.origin + '/admin/api', {headers})).status, 401);
  const fresh = await post('/admin/login', {token:adminToken});
  assert.equal(fresh.status, 200);
  headers.Cookie = fresh.headers.get('set-cookie').split(';')[0];
  const restoredImage = app.origin + asset.src;
  const visible = await fetch(restoredImage);
  assert.equal(visible.status, 200);
  assert.equal(visible.headers.get('content-type'), 'image/png');
  assert.equal(visible.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(hash(Buffer.from(await visible.arrayBuffer())), hash(png));
  await api({action:'unpublish', id, generation:entry.head.generation+1});
  assert.equal((await fetch(restoredImage)).status, 404);
  await api({action:'delete', id, revision});
  assert.equal((await api({action:'list'})).length, list.length);
  console.log('Isolated image 404/200/404 and private deletion passed.');
  console.log('Verified isolated draft, publication, deletion guard and revision checks:', published);
} finally {
  await app?.close();
  await rm(work, {recursive:true, force:true});
}
