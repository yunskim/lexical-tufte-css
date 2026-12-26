import type {Diagnostic} from './types.js';
import {inspectStoredDocument} from './inspectStoredDocument.js';
import {inspectStoredData} from './storedData.js';
import {isRecord} from './schema.js';
import {validateDocument} from './validate.js';
import {validateDocumentV2,type TufteDocumentV2} from './validateV2.js';

export type MigrationResult=
 | {ok:true;document:TufteDocumentV2;from:{schemaVersion:1;formatVersion:'legacy-v1'}|{schemaVersion:2;formatVersion:1};to:{schemaVersion:2;formatVersion:1};diagnostics:[]}
 | {ok:false;diagnostics:Diagnostic[]};

/** Convert only known legacy note wire identities in a detached payload. */
function normalizeLegacyNotes(input:unknown):unknown{
 if(!isRecord(input))return input;
 const copy=structuredClone(input);
 const seen=new WeakSet<object>();
 const visit=(node:unknown):void=>{
  if(!isRecord(node)||seen.has(node))return;
  seen.add(node);
  if(node.type==='tufte-note'&&(node.kind==='sidenote'||node.kind==='marginnote')){
   node.type=node.kind==='sidenote'?'tufte-sidenote':'tufte-marginnote';
   delete node.kind;
  }
  if(Array.isArray(node.children))for(const child of node.children)visit(child);
 };
 if(isRecord(copy.lexicalState))visit(copy.lexicalState.root);
 return copy;
}
/** Migrate supported stored envelopes before the strict Lexical runtime round trip. */
export function migrateStoredDocument(input:unknown):MigrationResult{
 const invalid=inspectStoredData(input);
 if(invalid)return {ok:false,diagnostics:[invalid]};
 let normalized:unknown;
 try{normalized=normalizeLegacyNotes(input);}catch{
  return {ok:false,diagnostics:[{code:'INVALID_DOCUMENT',path:'$',message:'Stored document could not be cloned as data'}]};
 }
 const inspected=inspectStoredDocument(normalized);
 if(!inspected.ok)return inspected;
 if(inspected.format.schemaVersion===2){
  const checked=validateDocumentV2(normalized);
  if(!checked.ok)return checked;
  return {ok:true,document:checked.document,from:inspected.format,to:{schemaVersion:2,formatVersion:1},diagnostics:[]};
 }
 const checked=validateDocument(normalized);
 if(!checked.ok)return checked;
 const candidate:TufteDocumentV2={
  ...structuredClone(checked.document),
  schemaVersion:2,
  editorFormat:{engine:'lexical',formatVersion:1},
 };
 const validated=validateDocumentV2(candidate);
 if(!validated.ok)return validated;
 return {ok:true,document:validated.document,from:inspected.format,to:{schemaVersion:2,formatVersion:1},diagnostics:[]};
}
