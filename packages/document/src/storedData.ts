import type {Diagnostic} from './types.js';
import {DOCUMENT_LIMITS,isRecord} from './schema.js';

// A serialized Lexical level contains a node object and a children array.
const maxInputDepth=2*DOCUMENT_LIMITS.depth+8;

export function inspectStoredData(value:unknown,path='$',depth=0,seen=new WeakSet<object>()):Diagnostic|undefined{
 if(depth>maxInputDepth)return {code:'LIMIT_EXCEEDED',path,message:'Stored document exceeds the input data depth'};
 if(value===null||typeof value!=='object')return;
 const array=Array.isArray(value);
 if(array&&value.length>DOCUMENT_LIMITS.nodes)
  return {code:'LIMIT_EXCEEDED',path,message:'Document array exceeds the node limit'};
 if(array?Object.getPrototypeOf(value)!==Array.prototype:!isRecord(value))
  return {code:'INVALID_DOCUMENT',path,message:'Stored document must contain plain data objects'};
 if(seen.has(value))return;
 seen.add(value);
 if(Object.getOwnPropertySymbols(value).length)
  return {code:'INVALID_DOCUMENT',path,message:'Stored document cannot contain symbol keys'};
 const descriptors=Object.entries(Object.getOwnPropertyDescriptors(value));
 if(array&&(descriptors.length!==value.length+1||descriptors.some(([key])=>
  key!=='length'&&(!/^(?:0|[1-9]\d*)$/.test(key)||Number(key)>=value.length))))
  return {code:'INVALID_DOCUMENT',path,message:'Document arrays must contain consecutive indexed values'};
 for(const [key,descriptor] of descriptors){
  if(array&&key==='length')continue;
  const childPath=array?`${path}[${key}]`:`${path}.${key}`;
  if(!('value' in descriptor)||!descriptor.enumerable)
   return {code:'INVALID_DOCUMENT',path:childPath,message:'Stored document must contain enumerable data values'};
  const invalid=inspectStoredData(descriptor.value,childPath,depth+1,seen);
  if(invalid)return invalid;
 }
}
