#!/usr/bin/env node
import {randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {capture,inspect,restore,verify} from './backup.mjs';
import {initialize} from './examples.mjs';
import {startBlog} from './server.mjs';

process.umask(0o077);
const [command='start',archive,target]=process.argv.slice(2);
const root=resolve(process.env.TUFTE_HOME||join(homedir(),'.lexical-tufte'));
const tokenPath=join(root,'admin-token');
const config=join(root,'custom.css');
async function main(){
  if(Number(process.versions.node.split('.')[0])<24)throw Error('Use Node.js 24 or later.');
  if(command==='backup')return console.log(await capture(root,join(root,'backups')));
  if(command==='verify'&&archive){
    await verify(archive);
    return console.log('Verified files:',(await inspect(archive)).size);
  }
  if(command==='restore'&&archive&&target){
    await restore(archive,resolve(target));
    return console.log('Restored. Set TUFTE_HOME to',resolve(target));
  }
  if(command==='token')return console.log((await readFile(tokenPath,'utf8')).trim());
  if(command!=='start')throw Error('Usage: node start.mjs [token | backup | verify FILE | restore FILE NEW_FOLDER]');
  const port=Number(process.env.TUFTE_BLOG_PORT||5192);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
  await mkdir(root,{recursive:true,mode:0o700});
  for(const [file,content] of [[tokenPath,randomBytes(32).toString('hex')+'\n'],[config,'/* Custom styles for the article and editor */\n']]){
    try{await writeFile(file,content,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
  }
  if(process.env.TUFTE_EXAMPLES!=='0')await initialize(root);
  const app=await startBlog({locale:'en-US',dataDirectory:join(root,'blog'),port,
    adminToken:(await readFile(tokenPath,'utf8')).trim(),customCSS:await readFile(config,'utf8'),
    title:process.env.TUFTE_BLOG_TITLE||'Tufte Blog',requestOrigin:process.env.TUFTE_BLOG_ORIGIN});
  console.log(app.origin+'/admin/','\nData:',root,'\nAdmin token: node start.mjs token\nStop: Ctrl+C');
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>void app.close());
}
main().catch(e=>{console.error(e.code==='EADDRINUSE'?'Port in use. Set TUFTE_BLOG_PORT.':e.message);process.exitCode=1;});
