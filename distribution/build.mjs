import {cpSync,readFileSync,writeFileSync,mkdirSync,readdirSync,realpathSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';
import {deflateSync,crc32} from 'node:zlib';
import {fileURLToPath} from 'node:url';

const out=resolve(process.argv[2]);
const site=resolve(process.argv[3]);
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const blog='examples/blog/';
const writer=blog+'writer/dist/';
const upstream='playground/.cache/sources/lexical-0.52.0/';
const copy=(src,dest)=>cpSync(src,dest,{recursive:true,dereference:true,filter:path=>!path.endsWith('.map')&&!path.endsWith('.tsbuildinfo')&&!path.endsWith('.DS_Store')});
for(const dir of [out,site]){
  mkdirSync(dir);
  for(const f of ['LICENSE','THIRD_PARTY_NOTICES.md','licenses'])copy(f,join(dir,f));
  for(const [name,path] of Object.entries({lexical:upstream,react:blog+'node_modules/react/',reactDOM:blog+'node_modules/react-dom/',katex:upstream+'packages/lexical-playground/node_modules/katex/'}))
    copy(path+'LICENSE',join(dir,'licenses',name+'.txt'));
  const dest=dir===out?join(out,'writer/dist'):site;
  for(const name of ['index.html','lexical-tufte-css.svg','tufte-sample/et-book','tufte-sample/fonts','tufte-sample/editor.css','tufte-sample/editor-et-book.css'])copy(writer+name,join(dest,name));
  for(const name of readdirSync(writer+'assets'))if(/\.(js|css|woff2?|ttf)(\.br)?$/.test(name)&&!(dir===site&&name.endsWith('.br')))copy(writer+'assets/'+name,join(dest,'assets',name));
}
for(const file of ['server.mjs','commons.mjs','export.mjs','dist'])copy(blog+file,join(out,file));
for(const file of ['start.mjs','backup.mjs','examples.mjs','playground.json'])copy('distribution/'+file,join(out,file));
for(const file of ['README.md','docs/INSTALL.md','docs/CUSTOMIZE.md'])copy(file,join(out,file));
const manifest=JSON.parse(readFileSync('distribution/package.json'));
manifest.name='@yunskim/lexical-tufte-css';
delete manifest.private;
Object.assign(manifest,{license:'MIT',repository:'github:yunskim/lexical-tufte-css',description:'Write and publish Tufte CSS articles with Lexical.',bin:{'lexical-tufte-css':'start.mjs'},bundleDependencies:true});
const parse=realpathSync('packages/document/node_modules/parse5');
for(const [name,path] of Object.entries({tar:'distribution/node_modules/tar',parse5:parse,entities:resolve(parse,'../entities'),
  ...Object.fromEntries(['adapter-fs','blog','document','editor-ports','render','theme'].map(n=>['@lexical-tufte/'+n,'packages/'+n]))})){
  const dest=join(out,'node_modules',name);
  const pkg=JSON.parse(readFileSync(join(path,'package.json')));
  manifest.dependencies[name]=pkg.version;
  for(const f of readdirSync(path))if(f==='dist'||f==='package.json'||f.startsWith('LICENSE'))copy(join(path,f),join(dest,f));
}
writeFileSync(join(out,'package.json'),JSON.stringify(manifest,null,2)+'\n');
const num=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
const chunk=(name,data)=>{const body=Buffer.concat([Buffer.from(name),data]);return Buffer.concat([num(data.length),body,num(crc32(body))]);};
const rows=[];
for(let y=0;y<320;y++){
  const row=Buffer.alloc(2401);
  for(let x=0;x<800;x++){
    const i=Math.floor(x/160);
    const bar=x%160>=35&&x%160<125&&y>=300-[2,5,3,9,6][i]*30&&y<300;
    row.writeUIntBE(bar?0x245345:y%30===0&&y<=300?0xbcc6bb:0xfffff8,1+x*3,3);
  }
  rows.push(row);
}
writeFileSync(join(out,'rain.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(800),num(320),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(Buffer.concat(rows))),chunk('IEND',Buffer.alloc(0))]));
const base='/lexical-tufte-css/';
for(const file of ['index.html',...readdirSync(join(site,'assets')).filter(n=>n.endsWith('.js')).map(n=>'assets/'+n)]){
  const path=join(site,file);
  const source=readFileSync(path,'utf8');
  const updated=source.replaceAll('/admin/writer/',base).replaceAll('/tufte-sample/',base+'tufte-sample/').replaceAll('/lexical-tufte-css.svg',base+'lexical-tufte-css.svg')
    .replaceAll(base+'lexical-tufte-css/',base);
  if(source!==updated)writeFileSync(path,updated);
}
writeFileSync(join(site,'.nojekyll'),'');

// Generate only the bundled examples, never articles from the operator's store.
const {buildTour}=await import('./build-tour.mjs');
await buildTour(out,site,base);

// Add the counter only to GitHub Pages, after building both installable packages.
copy('distribution/pages-analytics.js',join(site,'pages-analytics.js'));
for(const file of ['index.html','tour/index.html']){
  const path=join(site,file);
  const tag='<script defer src="'+base+'pages-analytics.js"></script>';
  writeFileSync(path,readFileSync(path,'utf8').replace('</head>',tag+'</head>'));
}
