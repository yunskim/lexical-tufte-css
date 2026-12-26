import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {promisify} from 'node:util';
import {FileAssetStore, FilePostRepository} from '../dist/index.js';
import {replaceFile} from '../dist/storage.js';

const run = promisify(execFile);
const source = JSON.parse(await readFile(new URL('../../../fixtures/tufte/server-document-v2.json', import.meta.url), 'utf8'));
const ok = result => { assert.equal(result.ok, true, JSON.stringify(result.diagnostics)); return result.value; };
const code = result => result.diagnostics[0]?.code;
export function draft(id = 'example', slug = id) {
  return {document: {...structuredClone(source), id}, metadata: {
    slug, summary: '', tags: [], authors: ['editor'], status: 'draft',
    createdAt: '2026-10-16T00:00:00Z', updatedAt: '2026-10-16T00:00:00Z', revision: 1,
  }};
}
async function temporary(t) {
  const path = await mkdtemp(join(tmpdir(), 'tufte-fs-'));
  t.after(() => rm(path, {recursive: true, force: true}));
  return path;
}
test('P5.1.a concurrent Node writers use the same revision CAS', async t => {
  const path = await temporary(t);
  const repo = new FilePostRepository(path);
  const first = ok(await repo.insert(draft()));
  const input = JSON.stringify({...first, metadata: {...first.metadata, revision: 2}});
  const adapter = new URL('../dist/index.js', import.meta.url).href;
  const worker = `import {FilePostRepository} from ${JSON.stringify(adapter)};
    const [, , ...unused] = process.argv;
    const [path, raw, title] = process.argv.slice(1);
    const draft = JSON.parse(raw);
    draft.document.title = title;
    console.log(JSON.stringify(await new FilePostRepository(path).compareAndSwap(draft, 1)));`;
  const outcomes = await Promise.all(['A', 'B'].map(title =>
    run(process.execPath, ['--input-type=module', '-e', worker, path, input, title]).then(r => JSON.parse(r.stdout))));
  assert.equal(outcomes.filter(item => item.ok).length, 1);
  assert.equal(code(outcomes.find(item => !item.ok)), 'REVISION_CONFLICT');
  const current = ok(await new FilePostRepository(path).readDraft(first.document.id));
  assert.equal(current.metadata.revision, 2);
  assert.equal(current.document.title, outcomes.find(item => item.ok).value.document.title);
});

test('P5.1.a duplicate paths, reserved Windows names and CAS backup restore', async t => {
  const path = await temporary(t);
  const repo = new FilePostRepository(path);
  const original = ok(await repo.insert(draft()));
  assert.equal(code(await repo.insert(draft('Example', 'other'))), 'POST_ID_EXISTS');
  assert.equal(code(await repo.insert(draft('another', 'example'))), 'SLUG_EXISTS');
  for (const name of ['con', 'NUL', 'COM1', 'lpt9', '../outside', 'name.', 'back\\slash'])
    assert.equal((await repo.insert(draft(name))).ok, false, name);
  const backup = ok(await repo.backup('example'));
  const changed = structuredClone(original);
  changed.document.title = 'changed';
  changed.metadata.revision++;
  ok(await repo.compareAndSwap(changed, 1));
  assert.equal(code(await repo.restoreBackup('example', backup, 1)), 'REVISION_CONFLICT');
  const restored = ok(await repo.restoreBackup('example', backup, 2));
  assert.equal(restored.document.title, original.document.title);
  assert.equal(restored.metadata.revision, 3);
  assert.equal(code(await repo.deleteDraft('example', 2)), 'REVISION_CONFLICT');
  ok(await repo.deleteDraft('example', 3));
  assert.equal(code(await repo.readDraft('example')), 'POST_NOT_FOUND');
});

test('P5.1.a abandoned lock preserves committed data; failed rename removes its temporary file', async t => {
  const path = await temporary(t);
  const repo = new FilePostRepository(path);
  ok(await repo.insert(draft()));
  const before = await readFile(join(path, 'state.json'));
  await mkdir(join(path, '.write-lock'));
  assert.equal(code(await repo.deleteDraft('example', 1)), 'FS_STORAGE_BUSY');
  assert.deepEqual(await readFile(join(path, 'state.json')), before);
  await mkdir(join(path, 'existing'));
  await assert.rejects(replaceFile(join(path, 'existing'), Buffer.from('replacement')));
  assert.ok((await readdir(path)).every(name => !name.endsWith('.tmp')));
  await writeFile(join(path, 'state.json'), '{"checksum":"invalid","body":"{}"}');
  assert.equal(code(await repo.readDraft('example')), 'FS_STORAGE_ERROR');
});

test('P5.1.a store and image reads reject substituted links', async t => {
  const path = await temporary(t);
  const target = join(path, 'external');
  await writeFile(target, 'private');
  await symlink(target, join(path, 'state.json'));
  const repo = new FilePostRepository(path);
  assert.equal(code(await repo.insert(draft())), 'FS_STORAGE_ERROR');
  assert.equal(await readFile(target, 'utf8'), 'private');
  const assetStore = new FileAssetStore(join(path, 'images'));
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=', 'base64');
  const png = new File([bytes], 'anything.png', {type:'image/png'});
  const options = {signal: new AbortController().signal, onProgress() {}};
  const upload = await assetStore.upload(png, options);
  const name = upload.src.split('/').at(-1);
  assert.deepEqual((await assetStore.read(name)).bytes, bytes);
  assert.deepEqual(await assetStore.upload(png, options), upload);
  await assert.rejects(assetStore.upload(new File([bytes], 'image.jpg', {type:'image/jpeg'}), options), /matching file type/);
  assert.equal(await assetStore.read('../external'), null);
  await rm(join(path, 'images', name));
  await symlink(target, join(path, 'images', name));
  assert.equal(await assetStore.read(name), null);
});

test('P5.1.b actual file-backed publication and private sequence recovery survive reopening', async t => {
  const {AuthorizedRecoveryService, PublicationService} = await import('@lexical-tufte/blog');
  const {FilePublicationStore, FileRecoveryStore} = await import('../dist/index.js');
  const path = await temporary(t);
  let repo = new FilePostRepository(path);
  const post = ok(await repo.insert(draft()));
  const name = post.document.id;
  const recovery = new AuthorizedRecoveryService(new FileRecoveryStore(repo), request=>request.sessionId!=='denied');
  const slot = {postId:name,sessionId:'session',baseRevision:1,sequence:1,savedAt:post.metadata.createdAt,payload:'{"private":"editor buffer"}'};
  ok(await recovery.save(slot,0));
  assert.equal(code(await recovery.save(slot,0)), 'RECOVERY_CONFLICT');
  assert.equal(code(await recovery.read(name,'denied')), 'RECOVERY_ACCESS_DENIED');
  assert.equal('payload' in ok(await recovery.list(name))[0],false);
  let store = new FilePublicationStore(repo);
  let publisher = new PublicationService(store);
  const allow = async()=>true;
  const first = ok(await publisher.publish(name,{expectedRevision:1,expectedGeneration:0,publishedAt:'2026-10-16T01:00:00Z',assetExists:allow}));
  const changed = structuredClone(post);
  changed.document.title = 'working title';
  changed.metadata.revision = 2;
  ok(await repo.compareAndSwap(changed,1));
  assert.equal(ok(await store.readPublic(name)).snapshotId,first.snapshotId);
  const second = ok(await publisher.publish(name,{expectedRevision:2,expectedGeneration:1,publishedAt:'2026-10-16T02:00:00Z',assetExists:allow}));
  assert.notEqual(first.snapshotId,second.snapshotId);
  repo = new FilePostRepository(path);
  store = new FilePublicationStore(repo);
  publisher = new PublicationService(store);
  assert.equal(ok(await store.readPublic(name)).snapshotId,second.snapshotId);
  assert.equal(ok(await new FileRecoveryStore(repo).read(name,'session')).payload,slot.payload);
  assert.doesNotMatch(ok(await store.readPublic(name)).snapshot.html,/editor buffer/);
  ok(await publisher.unpublish(name,{expectedGeneration:2,authorize:allow}));
  assert.equal(code(await store.readPublic(name)),'NOT_PUBLISHED');
  assert.equal(code(await publisher.restore(name,first.snapshotId,{expectedGeneration:3,authorize:allow,assetExists:async()=>false})),'MISSING_PUBLICATION_ASSET');
  const restored = ok(await publisher.restore(name,first.snapshotId,{expectedGeneration:3,authorize:allow,assetExists:allow}));
  assert.equal(restored.snapshotId,first.snapshotId);
  assert.equal(ok(await repo.readDraft(name)).document.title,'working title');
  const renamed = ok(await repo.renameSlug(name,'새-주소',2,'2026-10-16T02:30:00Z'));
  assert.equal(renamed.metadata.revision,3);
  assert.equal(ok(await store.resolveSlug('example')).slug,'새-주소');
  ok(await publisher.publish(name,{expectedRevision:3,expectedGeneration:4,publishedAt:'2026-10-16T03:00:00Z',assetExists:allow}));
  assert.equal(code(await repo.insert(draft('second','example'))),'SLUG_EXISTS');
  ok(await publisher.unpublish(name,{expectedGeneration:5,authorize:allow}));
  ok(await repo.deleteDraft(name,3));
  assert.equal(code(await store.readSnapshot(first.snapshotId)),'SNAPSHOT_NOT_FOUND');
});
