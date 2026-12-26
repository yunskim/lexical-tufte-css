// Opt-in live rehearsal. Use only a test origin where a temporary public post is allowed.
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin = process.env.TUFTE_BLOG_REHEARSAL_ORIGIN;
assert.ok(origin && new URL(origin).origin === origin && origin.startsWith('https://'));
const token = (await readFile(process.env.TUFTE_BLOG_TOKEN_FILE, 'utf8')).trim();
assert.ok(token.length >= 24);
const slug = 'p74-' + randomUUID();
const url = origin + '/posts/' + slug + '/';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const first = '테스트 발행본 · 첫 번째 기록';
const second = '테스트 발행본 · 두 번째 기록';
const body = '여백에 그림을 더해 봅니다.';
const addition = ' 수정한 문장은 두 번째 판에만 있습니다.';
const alt = '발행 검증용 그림';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const admin = await browser.newPage();
  const reader = await browser.newPage({javaScriptEnabled:false, viewport:{width:390,height:844}});
  admin.setDefaultTimeout(30000);
  const errors = [];
  admin.on('pageerror', () => errors.push('admin page error'));
  const button = name => admin.getByRole('button', {name, exact:true});
  const field = name => admin.getByLabel(name, {exact:true});
  const wait = text => admin.getByRole('status').filter({hasText:text}).waitFor();
  const click = async (name, text) => {
    await button(name).click();
    await wait(text);
    console.log(text);
  };
  const query = async (action, id) => {
    const res = await admin.request.post(origin+'/admin/api', {
      headers:{origin}, data:{action,id}, maxRedirects:0,
    });
    assert.equal(res.status(), 200);
    const result = await res.json();
    assert.ok(result.ok);
    return result.value;
  };
  await reader.setContent('<main style="background:#fffff8;padding:28px;font:22px Georgia;color:#22352e">Tufte CSS · P7.4<hr>'+slug.slice(-8)+'</main>');
  const png = await reader.locator('main').screenshot();
  const asset = '/assets/'+hash(png)+'.png';
  console.log(slug, asset);
  const hidden = async () => {
    for (const path of [url,origin+asset]) {
      assert.equal((await reader.request.get(path,{maxRedirects:0})).status(),404);
    }
    const home = await reader.request.get(origin+'/');
    assert.equal(home.status(),200);
    assert.ok(!(await home.text()).includes(slug));
    console.log('Private post and PNG: 404');
  };
  const visible = async title => {
    const res = await reader.goto(url);
    assert.equal(res.status(),200);
    assert.equal(reader.url(),url);
    await reader.getByRole('heading',{name:title,exact:true}).waitFor();
    const html = await res.text();
    assert.ok(html.includes(body) && !html.includes(token));
    assert.equal(html.includes(addition.trim()),title===second);
    assert.equal(await reader.locator('script,[contenteditable]').count(),0);
    const image = reader.getByRole('img',{name:alt});
    assert.equal(await image.getAttribute('src'),asset);
    assert.ok(await image.evaluate(img=>img.complete && img.naturalWidth>0));
    assert.ok(await reader.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    const file = await reader.request.get(origin+asset);
    assert.equal(file.status(),200);
    assert.equal(hash(await file.body()),hash(png));
    const home = await reader.request.get(origin+'/');
    assert.equal(home.status(),200);
    assert.ok((await home.text()).includes(slug));
    console.log('Public post and PNG: 200',hash(html).slice(0,12));
    return hash(html);
  };
  await admin.goto(origin+'/admin/');
  assert.equal(admin.url(),origin+'/admin/');
  await field('Admin token').fill(token);
  await click('Sign in','Signed in.');
  const before = hash(JSON.stringify(await query('list')));
  await hidden();
  await field('New post title').fill(first);
  await field('New post slug').fill(slug);
  await click('Create draft','Draft created.');
  const own = (await query('list')).filter(item=>item.metadata.slug===slug);
  assert.equal(own.length,1);
  const id = own[0].document.id;
  const check = async (revision,generation) => {
    const entry = await query('open',id);
    assert.equal(entry.draft.metadata.slug,slug);
    assert.equal(entry.draft.metadata.revision,revision);
    assert.equal(entry.head.generation,generation);
    assert.equal(entry.draft.document.title,revision===3?second:first);
    console.log('revision',revision,'generation',generation,'history',entry.snapshots.length);
    return entry;
  };
  await check(1,0);
  const editor = admin.getByRole('textbox',{name:'Post body'});
  await editor.click();
  await admin.keyboard.insertText(body);
  await field('Summary').fill('테스트 서버 발행 및 복원 검증');
  await admin.getByText('Add image',{exact:true}).click();
  await field('Image alt text').fill(alt);
  await field('Image file').setInputFiles({name:'rehearsal.png',mimeType:'image/png',buffer:png});
  await wait('Image added.');
  assert.equal(await admin.getByRole('img',{name:alt}).getAttribute('src'),asset);
  assert.ok(await button('Publish saved draft').isDisabled());
  await button('Preview').click();
  await admin.frameLocator('iframe').getByText(body).waitFor();
  await click('Save draft','Draft saved.');
  await check(2,0);
  await hidden();
  await click('Publish saved draft','Post published.');
  const original = await check(2,1);
  const snapshot = original.head.snapshotId;
  assert.ok(snapshot);
  const published = await visible(first);
  await field('Post title').fill(second);
  await editor.locator('p').first().click();
  await admin.keyboard.press('Meta+ArrowRight');
  await admin.keyboard.insertText(addition);
  await click('Save draft','Draft saved.');
  const edited = await check(3,1);
  assert.equal(edited.head.snapshotId,snapshot);
  assert.equal(await visible(first),published);
  await click('Publish saved draft','Post published.');
  const updated = await check(3,2);
  assert.equal(updated.snapshots.length,2);
  assert.notEqual(updated.head.snapshotId,snapshot);
  assert.notEqual(await visible(second),published);
  await click('Unpublish','Post unpublished.');
  assert.equal((await check(3,3)).head.snapshotId,null);
  await hidden();
  await admin.getByText('Slug and recovery',{exact:true}).click();
  await admin.getByRole('combobox', {name:'Publication snapshot',exact:true}).selectOption(snapshot);
  await click('Restore publication','Publication restored.');
  const restored = await check(3,4);
  assert.equal(restored.head.snapshotId,snapshot);
  assert.equal(hash(JSON.stringify(restored.draft)),hash(JSON.stringify(edited.draft)));
  assert.equal(await visible(first),published);
  assert.equal(await field('Post title').inputValue(),second);
  // Remove only this run's temporary post after proving the restoration.
  await click('Unpublish','Post unpublished.');
  const final = await check(3,5);
  assert.equal(final.head.snapshotId,null);
  assert.equal(await field('Post slug').inputValue(),slug);
  admin.once('dialog',dialog=>dialog.type()==='confirm'?dialog.accept():dialog.dismiss());
  await click('Delete','Post deleted.');
  await hidden();
  assert.equal(hash(JSON.stringify(await query('list'))),before);
  assert.equal(errors.length,0);
  console.log('P7.4 passed. Original draft list unchanged.');
} finally {
  await browser.close();
}
