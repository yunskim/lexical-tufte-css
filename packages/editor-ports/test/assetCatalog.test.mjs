import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAssetPage,defaultAssetCaption,ReferenceSelection} from '../dist/index.js';

test('list-only transport accepts open kinds and strips storage and credential fields',()=>{
 const items=['image/png','application/pdf','audio/flac','video/mp4','model/gltf+json','application/octet-stream']
  .map((mediaType,i)=>({id:String(i),mediaType,title:'이름',kind:'custom',currentRevision:'v1',size:0,caption:'설명',alt:'별도'}));
 const page=parseAssetPage({items:items.map(item=>({...item,url:'private',token:'private'})),nextCursor:'opaque'});
 assert.deepEqual(page,{items,nextCursor:'opaque'});
 for(const invalid of [null,{}, {items}, {items,nextCursor:''}, {items:[...items,items[0]],nextCursor:null},
  ...[{id:''},{size:-1},{kind:42},{currentRevision:''},{mediaType:''},{alt:{}}].map(patch=>({items:[{...items[0],...patch}],nextCursor:null}))])
  assert.throws(()=>parseAssetPage(invalid));
});

test('caption is seeded from API metadata, title or alternative text',()=>{
 assert.equal(defaultAssetCaption({caption:' 작가 설명 ',title:'제목',alt:'대체'}),'작가 설명');
 assert.equal(defaultAssetCaption({title:'제목',alt:'대체'}),'제목');
 assert.equal(defaultAssetCaption({title:'IMG_123.JPG',alt:'대체'}),'대체');
 assert.equal(defaultAssetCaption({title:'forest.webp'}),'forest');
});

test('thread, revision and task remain distinct even with identical ids',async()=>{
 const item={namespace:'host',id:'id',title:'label'};
 const picker=new ReferenceSelection({resolve:async ref=>({...item,kind:ref.kind==='thread'?'task':ref.kind})});
 assert.equal(await picker.choose({...item,kind:'thread'}),null);
 assert.deepEqual(await picker.choose({...item,kind:'revision'}),{namespace:'host',id:'id',kind:'revision'});
});
