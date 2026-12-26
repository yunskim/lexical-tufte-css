import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';

const url=process.env.EDITOR_URL||'http://127.0.0.1:5192/';
const server=process.env.EDITOR_URL?null:spawn(process.execPath,[
  'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5192','--strictPort'
],{cwd:'examples/editor',stdio:'ignore'});
let browser;
try{
  for(let i=0;i<100;i++){
    try{if((await fetch(url)).ok)break;}catch{}
    if(i===99)throw Error('Editor server not ready');
    await sleep(100);
  }
  browser=await chromium.launch({headless:true,
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    args:['--no-sandbox']});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    window.__hostCalls={search:[],revisions:[],resolve:[]};
    window.__hostMode='normal';
    window.__hostExpiryMs=3600_000;
    window.lexicalTufteAssetNamespace='test-host';
    window.lexicalTufteAssetProvider={
      async search(query,signal){
        window.__hostCalls.search.push(query);
        if(signal?.aborted)throw Error('aborted');
        return {items:[{id:'remote-image',title:'Remote image',mediaType:'image/svg+xml',
          currentRevision:'rev-2'}],nextCursor:null};
      },
      async revisions(id,query,signal){
        window.__hostCalls.revisions.push({id,query});
        if(signal?.aborted)throw Error('aborted');
        return {items:[{id:'rev-1',assetId:id},{id:'rev-2',assetId:id}],nextCursor:null};
      },
      async resolve(locator){
        window.__hostCalls.resolve.push(locator);
        if(window.__hostMode==='deferred'){
          return await new Promise(resolve=>{
            (window.__hostPendingResolves??=[]).push({locator,resolve});
          });
        }
        if(window.__hostMode==='throw'||(window.__hostMode==='partial'&&locator.assetId==='remote-image'&&locator.revisionId==='rev-1'))throw Error('Temporary provider outage');
        if(window.__hostMode==='invalid')return null;
        if(window.__hostMode==='malformed-media')return {assetId:locator.assetId,
          revisionId:locator.revisionId||'rev-2',url:'/fixture.svg'};
        if(window.__hostMode==='malformed-url')return {assetId:locator.assetId,
          revisionId:locator.revisionId||'rev-2',mediaType:'image/svg+xml'};
        if(window.__hostMode==='expired'||window.__hostMode==='bad-expiry')
          return {assetId:locator.assetId,revisionId:locator.revisionId||'rev-2',
            mediaType:'image/svg+xml',url:'/fixture.svg',
            expiresAt:window.__hostMode==='expired'
              ?new Date(Date.now()-1000).toISOString():'not-a-date'};
        return {assetId:locator.assetId,revisionId:locator.revisionId||'rev-2',
          mediaType:'image/svg+xml',url:'/fixture.svg',
          expiresAt:new Date(Date.now()+(window.__hostExpiryByRevision?.[locator.revisionId]??window.__hostExpiryMs)).toISOString()};
      }
    };
  });
  await page.clock.install({time:new Date('2026-10-31T12:00:00.000Z')});
  await page.goto(url);
  await page.clock.pauseAt(new Date('2026-10-31T12:10:00.000Z'));
  const editor=page.getByRole('textbox',{name:'본문과 사이드노트 편집'});
  const button=name=>page.getByRole('button',{name,exact:true});
  const placeAtStart=async()=>{
    await editor.evaluate(root=>{
      root.focus();
      const range=document.createRange();
      range.selectNodeContents(root.firstElementChild);
      range.collapse(true);
      const selection=window.getSelection();
      selection.removeAllRanges();selection.addRange(range);
    });
    await page.clock.runFor(32);
  };
  await placeAtStart();
  await button('본문을 섹션으로 묶기').click();
  await placeAtStart();
  await page.keyboard.press('Alt+ArrowDown');
  await button('노트 이미지 삽입').click();
  await button('호스트 이미지 자산 선택').click();
  const dialog=page.getByRole('dialog',{name:'호스트 이미지 자산'});
  await dialog.getByRole('radio',{name:/Remote image/}).check();
  await dialog.getByRole('combobox',{name:'버전'}).selectOption('rev-1');
  await dialog.getByRole('textbox',{name:/대체 텍스트/}).fill('외부 자산 이미지');
  await dialog.getByRole('button',{name:'외부 이미지 연결'}).click();
  await dialog.waitFor({state:'hidden'});
  assert.deepEqual((await page.evaluate(()=>window.__hostCalls.resolve))[0],
    {assetId:'remote-image',revisionId:'rev-1'});
  await button('저장').click();
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('lexical-tufte-p1-document')));
  assert.ok(stored);
  const images=[];
  const scan=node=>{if(node.type==='tufte-inline-image')images.push(node);
    node.children?.forEach(scan);};
  scan(stored.lexicalState.root);
  assert.deepEqual(images[0].hostAsset,{namespace:'test-host',assetId:'remote-image',revisionId:'rev-1'});
  assert.equal(images[0].alt,'외부 자산 이미지');
  assert.equal(images[0].assetId,undefined);
  await button('불러오기').click();
  await page.clock.runFor(16); // Commit the restore requestAnimationFrame while time is paused.
  await page.waitForFunction(()=>window.__hostCalls.resolve.length>=2);
  await button('외부 이미지 URL 다시 확인').click();
  await page.waitForFunction(()=>window.__hostCalls.resolve.length>=3);
  // Invalid resolver responses must leave the existing image reference intact.
  await page.evaluate(()=>{window.__hostMode='invalid';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/재시도 예약/).waitFor();
  const afterInvalid=await page.evaluate(()=>document.querySelector('[data-note-id="seed-note"] img')?.getAttribute('src'));
  assert.equal(afterInvalid,'/fixture.svg');

  // Provider errors must be surfaced, not leak as unhandled page exceptions.
  await page.evaluate(()=>{window.__hostMode='throw';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/실패 1개, 재시도 예약/).waitFor();
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();
  // Reject a resolved URL whose expiry is already past or cannot be parsed.
  for(const mode of ['expired','bad-expiry','malformed-media','malformed-url']){
    await page.evaluate(value=>{window.__hostMode=value;},mode);
    await button('외부 이미지 URL 다시 확인').click();
    await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/실패 1개, 재시도 예약/).waitFor();
  }
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();

  // An expiring signed URL should refresh 60 seconds before expiration.
  await page.evaluate(()=>{window.__hostExpiryMs=120_000;});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();
  const beforeExpiry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(59_999);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),beforeExpiry,
    'No premature refresh before expiry margin');
  await page.clock.runFor(1);
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>count,beforeExpiry);
  await page.evaluate(()=>{window.__hostExpiryMs=3600_000;});

  // A successful full refresh must replace, not retain, the old expiry deadline.
  await page.evaluate(()=>{window.__hostExpiryMs=120_000;});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();
  await page.clock.runFor(10_000);
  await page.evaluate(()=>{window.__hostExpiryMs=3600_000;});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();
  const afterReplacingExpiry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(50_001);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),afterReplacingExpiry,
    'Obsolete short-lived URL must not trigger a refresh after a new long-lived URL resolves');

  // Automatic retry uses a five-second initial backoff.
  await page.evaluate(()=>{window.__hostMode='invalid';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/재시도 예약/).waitFor();
  const beforeRetry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(4999);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),beforeRetry);
  await page.evaluate(()=>{window.__hostMode='normal';});
  await page.clock.runFor(1);
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>count,beforeRetry);

  // A manual successful refresh must cancel the outstanding retry timer.
  await page.evaluate(()=>{window.__hostMode='invalid';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/재시도 예약/).waitFor();
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();
  const afterManualRecovery=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(5000);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),afterManualRecovery,
    'Successful manual refresh cancels the stale retry');

  // An expiry refresh must survive an independently scheduled failed-request retry.
  await page.evaluate(()=>{window.__hostExpiryMs=120_000;});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();
  await page.evaluate(()=>{window.__hostMode='invalid';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/재시도 예약/).waitFor();
  const beforeConcurrentRetry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(5000);
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>count,beforeConcurrentRetry);
  await page.evaluate(()=>{window.__hostMode='normal';window.__hostExpiryMs=3600_000;});
  const beforeConcurrentExpiry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(55_000);
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>count,beforeConcurrentExpiry);

  // A single provider failure is reported without corrupting the saved host locator.
  await page.evaluate(()=>{window.__hostMode='partial';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/실패 1개, 재시도 예약/).waitFor();
  const locatorAfterFailure=await page.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem('lexical-tufte-p1-document'));
    const images=[];
    const visit=node=>{if(node.type==='tufte-inline-image')images.push(node);
      node.children?.forEach(visit);};
    visit(saved.lexicalState.root);
    return images[0].hostAsset;
  });
  assert.deepEqual(locatorAfterFailure,{namespace:'test-host',assetId:'remote-image',revisionId:'rev-1'});
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 1\/1개/).waitFor();

  // With two distinct host images, a retry must request only the failed locator.
  await page.evaluate(()=>{
    window.__hostMode='normal';
    window.__hostCalls.resolve.length=0;
  });
  const noteText=editor.locator('[data-note-id="seed-note"] [data-lexical-text="true"]').last();
  await noteText.evaluate(node=>{
    node.closest('[contenteditable]').focus();
    const range=document.createRange();
    range.selectNodeContents(node);range.collapse(false);
    const selection=window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
  });
  await page.clock.runFor(32);
  await button('노트 이미지 삽입').click();
  await button('호스트 이미지 자산 선택').click();
  const secondDialog=page.getByRole('dialog',{name:'호스트 이미지 자산'});
  const targets=secondDialog.getByRole('group',{name:'연결 대상'}).getByRole('radio',{name:/seed-note/});
  assert.equal(await targets.count(),2,'Selective retry requires two real note images');
  await targets.last().check();
  await secondDialog.getByRole('radio',{name:/Remote image/}).check();
  await secondDialog.getByRole('combobox',{name:'버전'}).selectOption('rev-2');
  await secondDialog.getByRole('button',{name:'외부 이미지 연결'}).click();
  await secondDialog.waitFor({state:'hidden'});
  await page.evaluate(()=>{window.__hostMode='partial';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/실패 1개, 재시도 예약/).waitFor();
  const beforeSelectiveRetry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.evaluate(()=>{window.__hostMode='normal';});
  await page.clock.runFor(5000);
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>count,beforeSelectiveRetry);
  const selectiveCalls=await page.evaluate(count=>window.__hostCalls.resolve.slice(count),beforeSelectiveRetry);
  assert.deepEqual(selectiveCalls,[{assetId:'remote-image',revisionId:'rev-1'}],
    'Automatic retry must skip the already-refreshed second revision');

  // Distinct revisions may expire at different times. Schedule the earliest one.
  await page.evaluate(()=>{
    window.__hostMode='normal';
    window.__hostExpiryByRevision={'rev-1':120_000,'rev-2':240_000};
  });
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 2\/2개/).waitFor();
  const beforeEarliestExpiry=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(59_999);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),beforeEarliestExpiry,
    'Neither revision should refresh before the earliest expiry margin');
  await page.evaluate(()=>{window.__hostExpiryByRevision={'rev-1':3600_000,'rev-2':3600_000};});
  await page.clock.runFor(1);
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>=count+2,beforeEarliestExpiry);
  const earliestCalls=await page.evaluate(count=>window.__hostCalls.resolve.slice(count),beforeEarliestExpiry);
  assert.deepEqual(earliestCalls,[
    {assetId:'remote-image',revisionId:'rev-1'},
    {assetId:'remote-image',revisionId:'rev-2'}
  ],'Earliest expiry triggers a full refresh of both linked revisions');
  await page.evaluate(()=>{delete window.__hostExpiryByRevision;});

  // A delayed older response cannot overwrite a newer successful URL.
  await page.evaluate(()=>{window.__hostMode='deferred';window.__hostPendingResolves=[];});
  await button('외부 이미지 URL 다시 확인').click();
  await page.waitForFunction(()=>window.__hostPendingResolves.length===1);
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 2\/2개/).waitFor();
  const afterNewerRefresh=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.evaluate(()=>{
    const pending=window.__hostPendingResolves.shift();
    pending.resolve({assetId:pending.locator.assetId,
      revisionId:pending.locator.revisionId,mediaType:'image/svg+xml',
      url:'/obsolete.svg',expiresAt:new Date(Date.now()+120_000).toISOString()});
  });
  await page.waitForFunction(()=>window.__hostPendingResolves.length===0);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),afterNewerRefresh,
    'Stale completion must not issue more resolve calls');
  assert.equal(await page.evaluate(()=>
    [...document.querySelectorAll('[data-note-id] img')]
      .some(image=>image.getAttribute('src')==='/obsolete.svg')),false,
    'Stale provider response must not overwrite the latest image URL');

  // Repeated automatic resume signals must not start concurrent provider requests.
  await page.clock.runFor(60_001);
  await page.evaluate(()=>{
    window.__hostMode='deferred';
    window.__hostPendingResolves=[];
    window.dispatchEvent(new Event('pageshow'));
  });
  await page.waitForFunction(()=>window.__hostPendingResolves.length===1);
  const beforeDuplicateResume=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.evaluate(()=>{
    window.dispatchEvent(new Event('pageshow'));
    window.dispatchEvent(new Event('pageshow'));
  });
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),beforeDuplicateResume,
    'Automatic resume signals must coalesce while a refresh is in flight');

  // A manual refresh is still allowed to supersede that pending automatic request.
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('외부 이미지 URL 다시 확인').click();
  await page.getByRole('status',{name:'편집 작업 상태'}).getByText(/갱신: 2\/2개/).waitFor();
  const afterManualOverride=await page.evaluate(()=>window.__hostCalls.resolve.length);
  assert.equal(afterManualOverride,beforeDuplicateResume+2,
    'Manual refresh must resolve both images despite a pending automatic refresh');
  await page.evaluate(()=>{
    const pending=window.__hostPendingResolves.shift();
    pending.resolve({assetId:pending.locator.assetId,revisionId:pending.locator.revisionId,
      mediaType:'image/svg+xml',url:'/obsolete.svg',
      expiresAt:new Date(Date.now()+120_000).toISOString()});
  });
  await page.waitForFunction(()=>window.__hostPendingResolves.length===0);
  assert.equal(await page.evaluate(()=>window.__hostCalls.resolve.length),afterManualOverride,
    'Superseded automatic request must not continue to the second image');

  // Changing the target image while resolve is pending must discard the stale result.
  page.once('dialog',dialog=>{assert.equal(dialog.type(),'confirm');void dialog.accept();});
  await button('저장').click();
  const beforeReplacementImages=await page.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem('lexical-tufte-p1-document')),images=[];
    const scan=node=>{if(node.type==='tufte-inline-image')images.push(node);node.children?.forEach(scan);};scan(saved.lexicalState.root);return images;
  });
  assert.equal(beforeReplacementImages.length,2);
  const replacementRevision=beforeReplacementImages[0].hostAsset.revisionId==='rev-1'?'rev-2':'rev-1';
  await page.evaluate(()=>{window.__hostMode='deferred';window.__hostPendingResolves=[];});
  await button('외부 이미지 URL 다시 확인').click();
  await page.waitForFunction(()=>window.__hostPendingResolves.length===1);
  await page.evaluate(()=>{window.__hostMode='normal';});
  await button('호스트 이미지 자산 선택').click();
  const changedDialog=page.getByRole('dialog',{name:'호스트 이미지 자산'});
  const revisionTargets=changedDialog.getByRole('group',{name:'연결 대상'}).getByRole('radio',{name:/seed-note/});
  await revisionTargets.first().check();
  await changedDialog.getByRole('radio',{name:/Remote image/}).check();
  await changedDialog.getByRole('combobox',{name:'버전'}).selectOption(replacementRevision);
  await changedDialog.getByRole('button',{name:'외부 이미지 연결'}).click();
  await changedDialog.waitFor({state:'hidden'});
  page.once('dialog',dialog=>{assert.equal(dialog.type(),'confirm');void dialog.accept();});
  await button('저장').click();
  const replacedState=await page.evaluate(()=>JSON.parse(localStorage.getItem('lexical-tufte-p1-document')));
  const replacedImages=[];
  const collectReplaced=node=>{
    if(node.type==='tufte-inline-image')replacedImages.push(node);
    node.children?.forEach(collectReplaced);
  };
  collectReplaced(replacedState.lexicalState.root);
  assert.equal(replacedImages[0].hostAsset.revisionId,replacementRevision,
    'Revision replacement must be committed before releasing the stale resolve');
  assert.equal(replacedImages.length,2,
    'Changing a revision must not insert or remove an image');
  assert.notEqual(replacedImages[0].hostAsset.revisionId,beforeReplacementImages[0].hostAsset.revisionId);
  assert.deepEqual(replacedImages[1],beforeReplacementImages[1],
    'The revision change must preserve the other linked image');
  assert.ok(replacedImages.every(image=>image.hostAsset?.namespace==='test-host'&&
    image.hostAsset.assetId==='remote-image'),
    'Both images must retain the host namespace and asset identity');
  await page.evaluate(()=>{
    const pending=window.__hostPendingResolves.shift();
    pending.resolve({assetId:pending.locator.assetId,revisionId:pending.locator.revisionId,
      mediaType:'image/svg+xml',url:'/obsolete.svg',
      expiresAt:new Date(Date.now()+120_000).toISOString()});
  });
  await page.waitForFunction(()=>window.__hostPendingResolves.length===0);
  assert.equal(await page.evaluate(()=>
    [...document.querySelectorAll('[data-note-id] img')]
      .some(image=>image.getAttribute('src')==='/obsolete.svg')),false,
    'A pending response must not overwrite an image whose revision was replaced');

  // Returning to a visible tab after the 60-second cooldown rechecks URLs.
  const beforeResume=await page.evaluate(()=>window.__hostCalls.resolve.length);
  await page.clock.runFor(60_001);
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  await page.waitForFunction(count=>window.__hostCalls.resolve.length>count,beforeResume);
  // Keep the deletion scenario independent from the prior image selection and
  // resume tests: wait for a fresh pending request before removing its node.
  await page.evaluate(()=>{window.__hostMode='deferred';window.__hostPendingResolves=[];});
  await button('외부 이미지 URL 다시 확인').click();
  await page.waitForFunction(()=>window.__hostPendingResolves.length===1);
  const beforeDelete=await page.locator('[data-note-id] img').count();
  await page.locator('[data-note-id] img').first().click();
  await page.keyboard.press('Backspace');
  await page.waitForFunction(count=>document.querySelectorAll('[data-note-id] img').length<count,beforeDelete);
  // Verify Backspace changed the Lexical document, not just the rendered DOM.
  page.once('dialog',dialog=>{assert.equal(dialog.type(),'confirm');void dialog.accept();});
  await button('저장').click();
  const afterDeleteState=await page.evaluate(()=>
    JSON.parse(localStorage.getItem('lexical-tufte-p1-document')));
  const remainingImages=[];
  const collectRemaining=node=>{
    if(node.type==='tufte-inline-image')remainingImages.push(node);
    node.children?.forEach(collectRemaining);
  };
  collectRemaining(afterDeleteState.lexicalState.root);
  assert.equal(remainingImages.length,beforeDelete-1,
    'Backspace must remove an image from the persisted Lexical tree');
  await page.evaluate(()=>{
    window.__hostMode='normal';
    const pending=window.__hostPendingResolves.shift();
    pending.resolve({assetId:pending.locator.assetId,revisionId:pending.locator.revisionId,
      mediaType:'image/svg+xml',url:'/obsolete.svg',
      expiresAt:new Date(Date.now()+120_000).toISOString()});
  });
  await page.getByRole('status',{name:'편집 작업 상태'})
    .getByText(/외부 이미지 URL 갱신:/).waitFor();
  assert.equal(await page.locator('[data-note-id] img').count(),beforeDelete-1,
    'A delayed provider response must not restore a deleted image');
  assert.equal(await page.locator('[data-note-id] img[src="/obsolete.svg"]').count(),0,
    'Deleted image must not receive a stale URL');
  assert.deepEqual(errors,[]);
  console.log('Host asset search, revisions, resolve, persistence and reload regressions written.');
}finally{
  await browser?.close();
  server?.kill();
}
