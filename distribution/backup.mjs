import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {lstat,mkdir,mkdtemp,open,readdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {basename,dirname,join} from 'node:path';
import {deepStrictEqual,ok} from 'node:assert/strict';
import {create,entries} from 'tar';

export const archiveName=/^daily-(\d{8}T\d{6}Z)-([a-f0-9]{64})\.tgz$/;
const state='blog/posts/state.json';
const details=/^blog\/[a-f0-9]{64}\.json$/;
const asset=/^(?:blog\/images|uploads)\/([a-f0-9]{64})\.(?:png|jpg|gif|webp|mp4|pdf|webm)$/;
const allowed=name=>name===state||details.test(name)||asset.test(name);
const digest=data=>createHash('sha256').update(data).digest('hex');
export async function hash(path){
  const sha=createHash('sha256');
  for await(const chunk of createReadStream(path))sha.update(chunk);
  return sha.digest('hex');
}
function validate(name,bytes){
  const sum=digest(bytes);
  const match=asset.exec(name);
  if(match)ok(sum===match[1],'Invalid asset checksum');
  else {
    const {body,checksum}=JSON.parse(bytes.toString());
    ok(typeof body==='string'&&digest(body)===checksum,'Invalid state checksum');
    const data=JSON.parse(body);
    if(name===state)ok(Array.isArray(data.entries),'Invalid post store');
    else{
      const {credit,...fields}=data;
      deepStrictEqual(Object.keys(fields).sort(),['alt','collection','title']);
      ok(Object.values(fields).every(v=>typeof v==='string'&&v.length<=500),'Invalid asset details');
      if(credit!==undefined){
        deepStrictEqual(Object.keys(credit).sort(),['author','license','licenseUrl','source','title']);
        ok(Object.values(credit).every(v=>typeof v==='string'&&v.length>0&&v.length<=500)&&
          credit.source.startsWith('https://commons.wikimedia.org/?curid=')&&
          credit.licenseUrl.startsWith('https://creativecommons.org/'),'Invalid credit');
      }
    }
  }
  return sum;
}
async function inventory(root,host){
  const files=new Map();
  async function visit(folder){
    const path=join(root,folder);
    ok((await lstat(path)).isDirectory(),'Expected a data directory');
    for(const entry of await readdir(path,{withFileTypes:true})){
      const name=folder+'/'+entry.name;
      if(entry.isDirectory()&&['blog/posts','blog/images'].includes(name))await visit(name);
      else{
        ok(entry.isFile()&&allowed(name),'Unexpected file or active write');
        files.set(name,validate(name,await readFile(join(root,name))));
      }
    }
  }
  await visit('blog');
  if(host)await visit('uploads');
  ok(files.has(state),'No saved post store');
  return files;
}
export async function inspect(path,target){
  const files=new Map();
  for await(const entry of entries(createReadStream(path),{strict:true})){
    const name=entry.path;
    ok(entry.type==='File'&&allowed(name)&&!files.has(name)&&entry.size<=256*1024*1024,'Unexpected archive member');
    const bytes=Buffer.from(await entry.bytes());
    files.set(name,validate(name,bytes));
    if(target)await writeFile(join(target,name),bytes,{flag:'wx',mode:0o600});
  }
  ok(files.has(state),'Missing post store');
  return files;
}
export async function capture(root,directory,host=false){
  const before=await inventory(root,host);
  await mkdir(directory,{recursive:true,mode:0o700});
  const work=await mkdtemp(join(directory,'.snapshot-'));
  try{
    const file=join(work,'backup.tgz');
    await create({file,cwd:root,portable:true,gzip:true,strict:true,noDirRecurse:true},[...before.keys()].sort());
    deepStrictEqual(await inspect(file),before,'Archive mismatch');
    deepStrictEqual(await inventory(root,host),before,'Data changed during backup');
    const fd=await open(file,'r');
    try{await fd.sync();}finally{await fd.close();}
    const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
    const dest=join(directory,'daily-'+stamp+'-'+await hash(file)+'.tgz');
    await rename(file,dest);
    return dest;
  }finally{await rm(work,{recursive:true,force:true});}
}
export async function verify(path){
  const match=archiveName.exec(basename(path));
  ok(match&&(await lstat(path)).isFile()&&await hash(path)===match[2],'Archive checksum mismatch');
}
export async function restore(path,target){
  await verify(path);
  const work=await mkdtemp(join(dirname(target),'.restore-'));
  try{
    for(const folder of ['blog/posts','blog/images','uploads'])await mkdir(join(work,folder),{recursive:true,mode:0o700});
    const files=await inspect(path,work);
    deepStrictEqual(await inventory(work,true),files,'Restored data mismatch');
    await verify(path);
    ok(!await lstat(target).catch(e=>{if(e.code!=='ENOENT')throw e;}),'Choose a new restore directory');
    await rename(work,target);
  }finally{await rm(work,{recursive:true,force:true});}
}
