#!/usr/bin/env node
import {cpSync,existsSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const destination=resolve(process.argv[2]||'public','tufte-editor');
const marker=join(destination,'tufte-build.json');
const name='@yunskim/lexical-tufte-editor';
if(existsSync(destination)&&readdirSync(destination).length &&
   (!existsSync(marker)||JSON.parse(readFileSync(marker,'utf8')).name!==name)){
  throw Error('Choose a public directory without an existing tufte-editor folder.');
}
cpSync(new URL('./static/',import.meta.url),destination,{recursive:true});
const {version}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'));
writeFileSync(marker,JSON.stringify({name,version}));
console.log('Installed editor files at',destination);
