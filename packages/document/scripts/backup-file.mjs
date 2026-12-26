import {open,rename,rm,mkdir} from 'node:fs/promises';
import {dirname,basename,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createPostBackupV2,inspectPostBackupV2} from '../dist/index.js';

const BACKUP_MAX_BYTES=16*1024*1024;
function assertByteLimit(maxBytes){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<0||maxBytes===Number.MAX_SAFE_INTEGER)
  throw new RangeError('Backup byte limit must allow one extra byte for overflow detection');
}
function backupTooLarge(){
 return {ok:false,diagnostics:[{code:'BACKUP_TOO_LARGE',path:'$',message:'Backup exceeds size limit'}]};
}

/**
 * Host-controlled destination only. Caller must supply an authorized path.
 * Never derive destination from untrusted slug or document ID.
 */
export async function writePostBackupFile(path,record,{filesystem,maxBytes=BACKUP_MAX_BYTES}={}){
 assertByteLimit(maxBytes);
 const fs=filesystem??{open,rename,rm,mkdir};
 const checked=createPostBackupV2(record);
 if(!checked.ok)return checked;
 const encoded=JSON.stringify(checked.value)+'\n';
 if(Buffer.byteLength(encoded,'utf8')>maxBytes)return backupTooLarge();
 const directory=dirname(path);
 await fs.mkdir(directory,{recursive:true});
 const temporary=join(directory,'.'+basename(path)+'.'+randomUUID()+'.tmp');
 let handle;
 let temporaryCreated=false;
 try{
  handle=await fs.open(temporary,'wx',0o600);
  temporaryCreated=true;
  await handle.writeFile(encoded,'utf8');
  await handle.sync();
  const completed=handle;
  handle=undefined;
  await completed.close();
  // Same-directory rename is atomic on supported local filesystems.
  await fs.rename(temporary,path);
  temporaryCreated=false;
  // Durability of directory metadata varies by platform/filesystem.
  try{const dir=await fs.open(directory,'r');try{await dir.sync();}finally{await dir.close();}}
  catch{/* directory fsync unsupported: caller must assess durability */}
  return {ok:true,value:{path},diagnostics:[]};
 }finally{
  try{await handle?.close();}
  finally{if(temporaryCreated)await fs.rm(temporary,{force:true});}
 }
}

export async function readPostBackupFile(path,{maxBytes=BACKUP_MAX_BYTES}={}){
 assertByteLimit(maxBytes);
 const handle=await open(path,'r');
 try{
  const stat=await handle.stat();
  if(stat.size>maxBytes)return backupTooLarge();
  // The file can grow after stat. Stop as soon as its actual bytes exceed the limit.
  const chunks=[];
  let total=0;
  for(;;){
   const chunk=Buffer.allocUnsafe(Math.min(64*1024,maxBytes+1-total));
   const {bytesRead}=await handle.read(chunk);
   if(!bytesRead)break;
   total+=bytesRead;
   if(total>maxBytes)return backupTooLarge();
   chunks.push(chunk.subarray(0,bytesRead));
  }
  let parsed;
  try{
   const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Buffer.concat(chunks,total));
   parsed=JSON.parse(raw);
  }catch{
   return {ok:false,diagnostics:[{code:'INVALID_BACKUP_JSON',path:'$',message:'Invalid UTF-8 or backup JSON'}]};
  }
  return inspectPostBackupV2(parsed);
 }finally{await handle.close();}
}
