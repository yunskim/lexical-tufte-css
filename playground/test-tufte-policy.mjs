import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';
const browser = await launchPlaygroundBrowser();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  page.setDefaultNavigationTimeout(60000);
  await page.goto(process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/');
  const bar = page.getByRole('toolbar', {name:'Editor toolbar'});
  const menu = page.locator('.dropdown:has(> .tufte-menu-group)');
  const actions = page.locator('.tufte-playground-actions');
  const doc = page.getByRole('textbox', {name:'Tufte document'});
  const body = doc.locator('section > p');
  async function exported(name) {
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      actions.getByRole('button', {name, exact:true}).click(),
    ]);
    return readFile(await file.path(), 'utf8');
  }
  await body.first().click();
  await bar.getByRole('button', {name:'Paragraph', exact:true}).waitFor();
  await bar.getByRole('button', {name:'Insert', exact:true}).click();
  await menu.getByRole('button', {name:'Paragraph', exact:true}).click();
  await page.keyboard.type('~~strike~~ ==highlight== **bold** ');
  const line = body.nth(1);
  assert.equal(await line.innerText(), '~~strike~~ ==highlight== bold ');
  await line.locator('strong').waitFor();
  const paste = html => doc.evaluate((element, data) => {
    const transfer = new DataTransfer();
    transfer.setData('text/html', data);
    transfer.setData('text/plain', 'clipboard');
    element.dispatchEvent(new ClipboardEvent('paste', {clipboardData:transfer, bubbles:true, cancelable:true}));
  }, html);
  for (const tag of ['u','s','sub','mark']) {
    await paste('<p><' + tag + '>unsupported</' + tag + '></p>');
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    assert.ok(!(await doc.innerText()).includes('unsupported'), tag);
  }
  await paste('<p><em>permitted</em></p>');
  await doc.locator('em').filter({hasText:'permitted'}).first().waitFor();
  const html = await exported('Export HTML');
  assert.ok(html.includes('~~strike~~ ==highlight== <strong>bold</strong>'));
  assert.ok(html.includes('<em>permitted</em>'));
  assert.doesNotMatch(html, /<(u|mark|s|sub)( |>)|tufte-align-/);
  console.log('Tufte Markdown, clipboard, semantic publication passed.');
  // A manual version must outlive a JSON download, unlike the autosave slot.
  await actions.getByRole('button',{name:'Save Local Version'}).click();
  await actions.getByText(/Version saved in this browser/).waitFor();
  const saved=JSON.parse(await exported('Save JSON'));
  await actions.getByRole('button',{name:'Local Draft Recovery'}).click();
  const modal=page.getByRole('dialog',{name:'Local Draft Recovery'});
  const key=await modal.locator('option').filter({hasText:'Version ·'}).first().getAttribute('value');
  await modal.getByRole('combobox').selectOption(key);
  await modal.getByRole('button',{name:'Delete Local Version'}).waitFor();
  await page.keyboard.press('Escape');
  const legacy=saved.lexicalState.root.children[0].children[0].children[0];
  legacy.format=8;
  saved.lexicalState.root.children[0].children[0].textFormat=8;
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),
    actions.getByRole('button',{name:'Open JSON'}).click()]);
  await chooser.setFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
  await actions.getByText(/Publication blocked/).waitFor();
  let downloaded=false;
  page.on('download',()=>{downloaded=true;});
  await actions.getByRole('button',{name:'Export HTML'}).click();
  await actions.getByRole('status').filter({hasText:'Clear formatting'}).waitFor();
  assert.equal(downloaded,false);
  const copy=JSON.parse(await exported('Save JSON'));
  assert.deepEqual(copy.lexicalState.root.children[0].children[0].children[0],legacy);
  await actions.getByRole('button',{name:'Local Draft Recovery'}).click();
  await modal.getByRole('combobox').selectOption(key);
  page.once('dialog',d=>d.accept());
  await modal.getByRole('button',{name:'Restore Selected Draft'}).click();
  await actions.getByText('Local draft restored.').waitFor();
  assert.equal(await exported('Export HTML'),html);
  console.log('Legacy JSON preserved, publication refused, local version restored.');
} finally { await browser.close(); }
