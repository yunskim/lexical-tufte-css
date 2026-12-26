import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectStoredDocument,migrateStoredDocument,validateDocumentV2} from '../dist/index.js';

const text=(value)=>({type:'text',version:1,text:value,format:0});
const note=(kind,id)=>({type:'tufte-note',version:1,kind,noteId:id,children:[text(kind)]});
const document=()=>({
 schemaVersion:1,id:'note-migration',locale:'en',title:'Notes',assets:[],
 lexicalState:{root:{type:'root',version:1,children:[{
  type:'tufte-section',version:1,children:[{
   type:'paragraph',version:1,children:[text('Hello'),note('sidenote','note-a'),note('marginnote','note-b')]
  }]
 }]}}
});
test('explicit migration converts both legacy note kinds without mutating input',()=>{
 const original=document();
 const snapshot=structuredClone(original);
 const result=migrateStoredDocument(original);
 assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
 assert.deepEqual(original,snapshot);
 const children=result.document.lexicalState.root.children[0].children[0].children;
 assert.equal(children[1].type,'tufte-sidenote');
 assert.equal(children[2].type,'tufte-marginnote');
 assert.equal(Object.hasOwn(children[1],'kind'),false);
 assert.equal(Object.hasOwn(children[2],'kind'),false);
 assert.equal(validateDocumentV2(result.document).ok,true);
});
test('unknown legacy kind is rejected rather than silently coerced',()=>{
 const original=document();
 original.lexicalState.root.children[0].children[0].children[1].kind='other';
 assert.equal(migrateStoredDocument(original).ok,false);
});
test('migration is idempotent for a migrated v2 document',()=>{
 const first=migrateStoredDocument(document());
 assert.equal(first.ok,true);
 const second=migrateStoredDocument(first.document);
 assert.equal(second.ok,true);
 assert.deepEqual(second.document,first.document);
});

test('noncloneable nested values fail with diagnostics rather than throwing',()=>{
 const original=document();
 original.lexicalState.root.children[0].children[0].children[1].children.push({type:'text',version:1,text:'bad',format:0,callback:()=>42});
 assert.doesNotThrow(()=>migrateStoredDocument(original));
 assert.equal(migrateStoredDocument(original).ok,false);
});
test('legacy note without a recognized kind cannot bypass strict validation',()=>{
 const original=document();
 delete original.lexicalState.root.children[0].children[0].children[1].kind;
 const result=migrateStoredDocument(original);
 assert.equal(result.ok,false);
});

test('nested accessors are never invoked during legacy migration',()=>{
 const original=document();
 let invoked=0;
 Object.defineProperty(original.lexicalState.root.children[0].children[0].children[1],'extra',{
  enumerable:true,get(){invoked++;throw Error('getter must not run');}
 });
 const result=migrateStoredDocument(original);
 assert.equal(result.ok,false);
 assert.equal(invoked,0);
});

test('P2.5.a migration rejects unsupported node versions without rewriting the source',()=>{
 const original=document();
 original.lexicalState.root.children[0].children[0].children[1].version=2;
 const before=JSON.stringify(original);
 const result=migrateStoredDocument(original);
 assert.equal(result.ok,false);
 assert.ok(result.diagnostics.some(item=>item.code==='UNSUPPORTED_NODE_VERSION'));
 assert.equal(JSON.stringify(original),before);
});

test('P2.5.a preflight rejects a deeply nested input with diagnostics instead of throwing',()=>{
 const original=document();
 let extra={};
 for(let depth=0;depth<5000;depth++)extra={extra};
 original.extra=extra;
 const result=migrateStoredDocument(original);
 assert.equal(result.ok,false);
 assert.equal(result.diagnostics[0].code,'LIMIT_EXCEEDED');
});

test('P2.5.a migration never reads values from accessor-backed array entries',()=>{
 const original=document();
 const children=original.lexicalState.root.children;
 let invoked=0;
 Object.defineProperty(children,0,{enumerable:true,get(){invoked++;throw Error('entry must not run');}});
 const result=migrateStoredDocument(original);
 assert.equal(result.ok,false);
 assert.equal(result.diagnostics[0].code,'INVALID_DOCUMENT');
 assert.equal(invoked,0);
});

test('P2.5.a standalone format inspection also rejects nested accessor-backed arrays',()=>{
 const original=document();
 const children=original.lexicalState.root.children;
 let invoked=0;
 Object.defineProperty(children,0,{enumerable:true,get(){invoked++;throw Error('entry must not run');}});
 const result=inspectStoredDocument(original);
 assert.equal(result.ok,false);
 assert.equal(result.diagnostics[0].path,'$.lexicalState.root.children[0]');
 assert.equal(invoked,0);
});
