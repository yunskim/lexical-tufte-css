import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateDocument,parseDocument,canonicalizeDocument,parseCanonicalDocument,validateMetadata,validatePostRecord,isTimestamp,NODE_SCHEMA,DOCUMENT_LIMITS} from '../dist/index.js';
const fixture=()=>JSON.parse(readFileSync(new URL('../../../fixtures/tufte/server-document.json',import.meta.url),'utf8'));
const text=(value='한글')=>({type:'text',version:1,text:value,format:0});
const el=(type,children=[],props={})=>({type,version:1,children,...props});
const p=(...children)=>el('paragraph',children.length?children:[text()]);
const note=d=>d.lexicalState.root.children[0].children[0].children[1];
const metadata=()=>({slug:'한글-블로그',summary:'소개',tags:['Tufte'],authors:['작성자'],status:'draft',createdAt:'2026-10-16T09:00:00+09:00',updatedAt:'2026-10-16T10:00:00+09:00',revision:1});
const has=(result,code)=>!result.ok&&result.diagnostics.some(d=>d.code===code);
test('canonical P1 fixture stays valid without mutation and JSON parse preserves storage',()=>{
 const d=fixture(),before=JSON.stringify(d);assert.equal(validateDocument(d).ok,true);assert.equal(JSON.stringify(d),before);assert.deepEqual(parseDocument(before).document,d);
 assert.equal(parseDocument('<article>not JSON</article>').ok,false);
 assert.equal(Object.isFrozen(NODE_SCHEMA.paragraph.children),true);
});
test('planned semantic node contracts compose in one document before editor/render implementation',()=>{
 const d=fixture(),s=d.lexicalState.root.children[0];
 s.children.push(
  el('heading',[text('제목')],{tag:'h2'}),
  p(el('tufte-span',[text('새 생각')],{kind:'newthought'})),
  el('list',[el('listitem',[text(),el('list',[el('listitem',[text()],{value:1})],{listType:'bullet',tag:'ul',start:1})],{value:1})],{listType:'number',tag:'ol',start:1}),
  el('tufte-definition-list',[el('tufte-term',[text('용어')]),el('tufte-definition',[p()])]),
  {type:'horizontalrule',version:1},
  el('tufte-epigraph',[el('quote',[p(),el('tufte-attribution',[text('출처'),el('tufte-cite',[text('책')])])])]),
  el('tufte-section-footer',[text('각 섹션의 끝')]),
  el('tufte-fullwidth',[p()]),
  el('tufte-code',[text('const x ='),{type:'tab',version:1,text:'\t',format:0},{type:'code-highlight',version:1,text:'1',format:0,highlightType:'number'},{type:'linebreak',version:1}],{width:'fullwidth',language:'typescript'}),
  {type:'tufte-embed',version:1,provider:'youtube',src:'https://www.youtube-nocookie.com/embed/abcdefghijk',title:'예제 동영상',wrapper:'figure',width:'body',aspectRatio:16/9},
  el('tufte-figure',[{type:'tufte-imagequilt',version:1,src:'/quilt.svg',alt:'완성된 ImageQuilt',width:800,height:400},el('tufte-caption',[text('그림 설명')]),el('tufte-marginnote',[text('그림 여백')],{noteId:'figure-margin'})],{width:'fullwidth'})
 );
 const result=validateDocument(d);assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
});
test('malformed structures and unsupported versions fail with precise paths',()=>{
 for(const [mutate,code]of [
  [d=>d.schemaVersion=2,'UNSUPPORTED_VERSION'],[d=>note(d).version=2,'UNSUPPORTED_NODE_VERSION'],
  [d=>d.locale='not_a_locale','INVALID_LOCALE'],[d=>note(d).kind=['sidenote'],'UNKNOWN_FIELD'],
  [d=>d.lexicalState.root.children[0].children.push(el('heading',[text()],{tag:'h4'})),'INVALID_HEADING'],
  [d=>d.lexicalState.root.children[0].children.push(el('tufte-definition-list',[el('tufte-definition',[p()])])),'INVALID_DEFINITION_LIST'],
  [d=>note(d).children.push(el('paragraph',[text()])),'INVALID_CHILD'],
  [d=>note(d).children.push(structuredClone(note(d))),'NESTED_NOTE'],
  [d=>note(d).children[0].future=true,'UNKNOWN_FIELD'],
 ]){const d=fixture();mutate(d);const r=validateDocument(d);assert.ok(has(r,code),JSON.stringify(r));assert.ok(r.diagnostics.every(x=>x.path.startsWith('$.')));}
});
test('E1 published heading anchors must remain unique across all nine sections',()=>{
 const d=fixture();
 d.titleId='tufte-css';
 const first=el('heading',[text('Getting Started')],{tag:'h2',id:'getting-started'});
 const second=el('heading',[text('Again')],{tag:'h3',id:'getting-started'});
 d.lexicalState.root.children[0].children.push(first);
 d.lexicalState.root.children.push(el('tufte-section',[second]));
 const original=JSON.stringify(d);
 const collision=validateDocument(d);
 assert.ok(has(collision,'DUPLICATE_HEADING_ID'),JSON.stringify(collision));
 assert.equal(collision.diagnostics.some(x=>x.path==='$.lexicalState.root.children[1].children[0].id'),true);
 assert.equal(JSON.stringify(d),original,'Validation must not mutate either heading');
 second.id='another-section';
 assert.equal(validateDocument(d).ok,true,'Distinct heading anchors in separate sections are valid');
 second.id=d.titleId;
 assert.ok(has(validateDocument(d),'DUPLICATE_TITLE_ID'),'Heading IDs must not reuse the article title anchor');
});

test('managed images resolve declared assets, dimensions and duplicate identifiers',()=>{
 const d=fixture(),image=note(d).children[2];
 d.assets=[{id:'chart',src:image.src,mimeType:'image/svg+xml',width:800,height:400,byteLength:120,sha256:'a'.repeat(64)}];
 Object.assign(image,{assetId:'chart',width:800,height:400});assert.equal(validateDocument(d).ok,true);
 image.src='/different.svg';assert.ok(has(validateDocument(d),'ASSET_MISMATCH'));image.src=d.assets[0].src;
 image.assetId='missing';assert.ok(has(validateDocument(d),'MISSING_ASSET'));image.assetId='chart';
 d.assets.push({...d.assets[0]});assert.ok(has(validateDocument(d),'INVALID_ASSET_ID'));
});
test('URL/style injection and nested links through spans are blocked',()=>{
 for(const url of ['javascript:alert(1)','//evil.test/a','https://user:pass@example.com/a','data:image/svg+xml,foo','/a\\b']){const d=fixture();note(d).children[2].src=url;assert.ok(has(validateDocument(d),'UNSAFE_URL'));}
 const d=fixture();note(d).children[1].children=[el('tufte-span',[el('link',[text()],{url:'https://lexical.dev'})],{kind:'sans'})];assert.ok(has(validateDocument(d),'NESTED_LINK'));
 note(d).children=[text()];note(d).children[0].style='background:url(//evil.test)';assert.ok(has(validateDocument(d),'UNSUPPORTED_STYLE'));
});
test('embed URLs are provider specific and titles are mandatory',()=>{
 const d=fixture();const embed={type:'tufte-embed',version:1,provider:'vimeo',src:'https://player.vimeo.com/video/1234',title:'설명',wrapper:'div',width:'body',aspectRatio:1.5};d.lexicalState.root.children[0].children.push(embed);assert.equal(validateDocument(d).ok,true);
 for(const src of ['https://player.vimeo.com.evil.test/video/1234','https://player.vimeo.com/video/1234?autoplay=1','http://player.vimeo.com/video/1234']){embed.src=src;assert.ok(has(validateDocument(d),'UNSAFE_EMBED'));}
 embed.src='https://player.vimeo.com/video/1234';embed.title='';assert.ok(has(validateDocument(d),'INVALID_EMBED_TITLE'));
});
test('budgets, cyclic objects, accessors and ragged tables return diagnostics',()=>{
 let d=fixture();d.lexicalState.root.children.push(d.lexicalState.root);assert.ok(has(validateDocument(d),'CYCLIC_OR_SHARED_NODE'));
 d=fixture();note(d).children=[text('x'.repeat(DOCUMENT_LIMITS.textCharacters+1))];assert.ok(has(validateDocument(d),'LIMIT_EXCEEDED'));
 d=fixture();note(d).children=Array.from({length:10001},()=>text());assert.ok(has(validateDocument(d),'LIMIT_EXCEEDED'));
 d=fixture();let child=el('tufte-span',[text()],{kind:'sans'});for(let i=0;i<65;i++)child=el('tufte-span',[child],{kind:'sans'});note(d).children=[child];assert.ok(has(validateDocument(d),'LIMIT_EXCEEDED'));
 d=fixture();let read=false;const malicious={version:1};Object.defineProperty(malicious,'type',{enumerable:true,get(){read=true;throw Error('must not execute');}});d.lexicalState.root.children[0].children.push(malicious);assert.equal(validateDocument(d).ok,false);assert.equal(read,false);
 d=fixture();d.lexicalState.root.children[0].children[4].children[0].children[0].children.pop();assert.ok(has(validateDocument(d),'RAGGED_TABLE'));
});
test('metadata validates Korean slugs, strict calendar dates, offsets and lifecycle relationships',()=>{
 const m=metadata();assert.equal(validateMetadata(m).ok,true);
 const published={...m,status:'published',publishedAt:'2026-10-16T00:30:00Z'};assert.equal(validateMetadata(published).ok,true);
 for(const stamp of ['2026-02-29T00:00:00Z','2026-04-31T00:00:00Z','2026-10-16T24:00:00Z','2026-10-16T09:00:00','2026-10-16T09:00:00+14:01'])assert.equal(isTimestamp(stamp),false,stamp);
 assert.equal(isTimestamp('2024-02-29T12:00:00+09:00'),true);
 for(const patch of [{slug:'../secret'},{slug:'a/b'},{tags:['same','same']},{authors:[]},{status:'published'},{revision:0},{updatedAt:'2026-10-15T23:00:00+09:00'},{publishedAt:'2026-10-16T00:30:00Z'},{status:'published',publishedAt:'2026-10-17T00:00:00Z'}])assert.equal(validateMetadata({...m,...patch}).ok,false,JSON.stringify(patch));
});
test('post validation keeps body and metadata separate and returns contextual paths',()=>{
 const post={document:fixture(),metadata:metadata()};assert.equal(validatePostRecord(post).ok,true);
 post.metadata.revision=-1;post.document.id='bad/id';const r=validatePostRecord(post);assert.equal(r.ok,false);assert.ok(r.diagnostics.some(x=>x.path==='$.metadata.revision'));assert.ok(r.diagnostics.some(x=>x.path==='$.document.id'));
});

test('R03 canonical serialization is deterministic, reversible and rejects unknown fields',()=>{
 const original=fixture();
 const shuffled=Object.fromEntries(Object.entries(original).reverse());
 const a=canonicalizeDocument(original),b=canonicalizeDocument(shuffled);
 assert.equal(a.ok,true);
 assert.equal(b.ok,true);
 assert.equal(a.value,b.value);
 assert.deepEqual(parseCanonicalDocument(a.value).value,original);
 assert.equal(canonicalizeDocument({...original,unexpected:'must not drop'}).ok,false);
 assert.equal(canonicalizeDocument({...original,schemaVersion:2}).ok,false);
 assert.equal(canonicalizeDocument(original).value,a.value);
});

test('P2.2.d.1 capability matrix tracks every canonical node field',()=>{
 const source=readFileSync(new URL('../../../docs/CAPABILITY_F01_F09_P22D.ko.md',import.meta.url),'utf8');
 const section=source.split('## NODE_SCHEMA 필드 대조표')[1]?.split('## 남은 체크리스트')[0];
 assert.ok(section,'Schema matrix section is missing');
 const expected=Object.keys(NODE_SCHEMA);
 const rows=[...section.matchAll(/^\| ([a-z][a-z-]*) \| ([^|]+) \|/gm)];
 const actual=new Map(rows.map(([,type,fields])=>[type,fields.trim()]));
 assert.equal(rows.length,actual.size,'Duplicate capability row');
 assert.deepEqual([...actual.keys()].sort(),[...expected].sort(),'Canonical capability rows changed');
 for(const type of expected){
  const fields=NODE_SCHEMA[type]?.fields;
  assert.ok(fields,'NODE_SCHEMA no longer contains '+type);
  const documented=actual.get(type);
  assert.ok(documented,'Missing capability row: '+type);
  if(fields.length===0){
   assert.equal(documented,'없음',type+' must document empty fields');
  }else{
   const listed=documented.split(',').map(s=>s.trim().replaceAll('`',''));
   assert.deepEqual(listed,[...fields],type+' fields drifted from NODE_SCHEMA');
  }
 }
});

test('P2.5.b directly validated arrays must contain enumerable indexed data',()=>{
 const tablePath='$.lexicalState.root.children[0].children[4].children[0].colWidths';
 const childrenPath='$.lexicalState.root.children[0]';
 let invoked=0;
 const getter=fixture();
 Object.defineProperty(getter.lexicalState.root.children,0,{
  enumerable:true,get(){invoked++;throw Error('array accessor must not run');},
 });
 const arrayResult=validateDocument(getter);
 assert.ok(has(arrayResult,'INVALID_DOCUMENT'));
 assert.equal(arrayResult.diagnostics[0].path,childrenPath);
 assert.equal(invoked,0);
 const sparse=fixture();
 const table=sparse.lexicalState.root.children[0].children[4].children[0];
 table.colWidths=Array(table.children[0].children.length);
 table.colWidths[0]=150;
 const result=validateDocument(sparse);
 assert.ok(has(result,'INVALID_DOCUMENT'));
 assert.equal(result.diagnostics[0].path,tablePath);
});

test('P2.5.b concrete note identities, asset references and unknown fields report exact paths',()=>{
 const prefix='$.lexicalState.root.children[0].children[0].children';
 const cases=[
  [d=>d.lexicalState.root.children[0].children[0].children.push({...structuredClone(note(d)),type:'tufte-marginnote'}),'INVALID_NOTE_ID',d=>prefix+'['+(d.lexicalState.root.children[0].children[0].children.length-1)+'].noteId'],
  [d=>d.assets=[{id:'img',src:'/one.png',mimeType:'image/png'},{id:'img',src:'/two.png',mimeType:'image/png'}],'INVALID_ASSET_ID',()=> '$.assets[1].id'],
  [d=>note(d).children[2].assetId='missing','MISSING_ASSET',()=>prefix+'[1].children[2].assetId'],
  [d=>note(d).children[2].src='data:image/svg+xml,bad','UNSAFE_URL',()=>prefix+'[1].children[2].src'],
  [d=>note(d).children[0].futureField=true,'UNKNOWN_FIELD',()=>prefix+'[1].children[0].futureField'],
 ];
 for(const [mutate,code,path] of cases){
  const document=fixture();
  mutate(document);
  const source=JSON.stringify(document);
  const result=parseDocument(source);
  assert.equal(result.ok,false,code);
  assert.ok(result.diagnostics.some(item=>item.code===code&&item.path===path(document)),JSON.stringify(result.diagnostics));
  assert.equal(JSON.stringify(document),source);
 }
});

test('P2.5.b exact JSON, text, node, depth and asset limits accept the boundary and reject overflow',()=>{
 const document=fixture();
 document.lexicalState.root.children=[el('tufte-section',[p(text('x'))])];
 const paragraph=document.lexicalState.root.children[0].children[0];
 const raw=JSON.stringify(document);
 const atLimit=raw.padEnd(DOCUMENT_LIMITS.jsonCharacters);
 assert.equal(parseDocument(atLimit).ok,true);
 assert.ok(has(parseDocument(atLimit+' '),'INVALID_JSON'));
 paragraph.children=[text('x'.repeat(DOCUMENT_LIMITS.textCharacters))];
 assert.equal(validateDocument(document).ok,true);
 paragraph.children[0].text+='x';
 assert.ok(has(validateDocument(document),'LIMIT_EXCEEDED'));
 paragraph.children=Array.from({length:DOCUMENT_LIMITS.nodes-3},()=>text('x'));
 assert.equal(validateDocument(document).ok,true);
 paragraph.children.push(text('x'));
 assert.ok(has(validateDocument(document),'LIMIT_EXCEEDED'));
 let nested=text('x');
 for(let depth=3;depth<DOCUMENT_LIMITS.depth;depth++)nested=el('tufte-span',[nested],{kind:'sans'});
 paragraph.children=[nested];
 assert.equal(validateDocument(document).ok,true);
 paragraph.children=[el('tufte-span',[nested],{kind:'sans'})];
 assert.ok(has(validateDocument(document),'LIMIT_EXCEEDED'));
 paragraph.children=[text('x')];
 document.assets=Array.from({length:DOCUMENT_LIMITS.assets},(_,i)=>({id:'asset-'+i,src:'/image.png',mimeType:'image/png'}));
 assert.equal(validateDocument(document).ok,true);
 document.assets.push({id:'asset-overflow',src:'/image.png',mimeType:'image/png'});
 assert.ok(has(validateDocument(document),'INVALID_ASSETS'));
});
