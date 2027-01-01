// Linux systemd entry point. The wrapper serializes access with flock.
import {createReadStream} from 'node:fs';
import {lstat,mkdir,readdir,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {archiveName,capture,verify} from './backup.mjs';

process.umask(0o077);
const directory='/var/backups/lexical-tufte/daily';
await mkdir(directory,{recursive:true,mode:0o700});
const info=await lstat(directory);
if(!info.isDirectory()||info.uid!==process.geteuid()||(info.mode&0o077))throw Error('Private backup directory required');
const list=async()=>(await readdir(directory,{withFileTypes:true}))
  .filter(item=>item.isFile()&&archiveName.test(item.name)).map(item=>item.name).sort();
const [command,name]=process.argv.slice(2);
if(command==='capture'){
  const saved=await capture('/var/lib/lexical-tufte',directory,true);
  console.log('Verified',saved);
  for(const old of (await list()).slice(0,-14))await unlink(join(directory,old));
}else if(command==='list'){
  for(const file of await list())console.log(file);
}else if(command==='send'&&(await list()).includes(name)){
  const file=join(directory,name);
  await verify(file);
  await pipeline(createReadStream(file),process.stdout);
}else throw Error('Use capture, list or send NAME');
