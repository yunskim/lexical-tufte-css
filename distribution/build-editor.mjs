import {cpSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const out=resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
mkdirSync(out);
const copy=(src,dest=src)=>cpSync(src,join(out,dest),{recursive:true,dereference:true,
  filter:file=>!file.endsWith('.br')&&!file.endsWith('.DS_Store')});
copy('distribution/editor','.');
// Optional host navigation. Keep React external and ship the matching Blog stylesheet.
execFileSync(resolve('examples/blog/node_modules/.bin/tsc'),[
  '--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--jsx','react-jsx',
  '--strict','--skipLibCheck','--declaration','--outDir',out,'examples/blog/src/BlogNavigation.tsx'
],{stdio:'inherit'});
copy('examples/blog/src/style.css','blog.css');
// Keep the opt-in editor out of the iframe and the default import graph.
const {build}=await import('../examples/editor/node_modules/vite/dist/node/index.js');
copy('packages/theme/dist','theme');
await build({
  configFile:false,publicDir:false,envFile:false,logLevel:'error',
  oxc:{jsx:{runtime:'automatic'}},
  build:{outDir:out,emptyOutDir:false,
    lib:{entry:resolve('examples/blog/src/host.ts'),formats:['es'],fileName:()=> 'blog-host.js'},
    rolldownOptions:{external:[/^react(?:\/.*)?$/, /^react-dom(?:\/.*)?$/]}
  }
});
await build({
  configFile:false,publicDir:false,envFile:false,logLevel:'error',
  ssr:{noExternal:true},define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{outDir:out,emptyOutDir:false,ssr:resolve('distribution/blog-runtime.mjs'),
    rolldownOptions:{output:{entryFileNames:'blog-runtime.mjs',codeSplitting:false}}
  }
});
await build({
  configFile:false,publicDir:false,envFile:false,logLevel:'error',
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{outDir:out,emptyOutDir:false,
    lib:{entry:resolve('packages/editor-react/dist/ai.js'),formats:['es'],fileName:()=> 'ai.js'},
    rolldownOptions:{external:[/^react(?:\/.*)?$/, /^react-dom(?:\/.*)?$/]}
  }
});
copy('packages/editor-react/dist/ai.d.ts','ai.d.ts');
copy('packages/editor-react/dist/aiSettings.d.ts','aiSettings.d.ts');
copy('packages/editor-react/server','server');
execFileSync(process.execPath,['scripts/build-ai-demo.mjs','--local',join(out,'ai-local.html')]);
execFileSync(process.execPath,['scripts/build-ai-demo.mjs'],{stdio:'inherit'});
copy('dist/ai-demo/index.html','ai-demo.html');
copy('packages/editor-react/src/ai.css','ai.css');
for(const name of ['LICENSE','THIRD_PARTY_NOTICES.md','licenses'])copy(name);
const upstream='playground/.cache/sources/lexical-0.52.0/';
for(const [name,path] of Object.entries({lexical:upstream,react:'examples/blog/node_modules/react/',
  reactDOM:'examples/blog/node_modules/react-dom/',katex:upstream+'packages/lexical-playground/node_modules/katex/'}))
  copy(path+'LICENSE','licenses/'+name+'.txt');
copy('packages/document/dist/types.d.ts','types/document.d.ts');
for(const f of readdirSync('packages/editor-ports/dist'))if(f.endsWith('.d.ts'))
  copy('packages/editor-ports/dist/'+f,'types/ports/'+f);

const writer='examples/blog/writer/dist/';
const base='/tufte-editor/';
for(const name of ['lexical-tufte-css.svg','tufte-sample/et-book','tufte-sample/fonts','tufte-sample/editor.css','tufte-sample/editor-et-book.css'])
  copy(writer+name,'static/'+name);
copy('examples/blog/src/writer-article.css','static/article.css');
mkdirSync(join(out,'static/assets'));
for(const file of ['index.html',...readdirSync(writer+'assets').map(name=>'assets/'+name)]){
  if(!/\.(js|css|html)$/.test(file)){
    if(/\.(woff2?|ttf|svg|png|gif|jpg)$/.test(file))copy(writer+file,'static/'+file);
    continue;
  }
  let text=readFileSync(writer+file,'utf8')
    .replaceAll('/admin/writer/',base)
    .replaceAll('/tufte-sample/',base+'tufte-sample/')
    .replaceAll(base+'tufte-editor/',base);
  if(file==='index.html')text=text.replace('<html ','<html data-tufte-embed ')
    .replace('</head>','<link rel="stylesheet" href="./article.css"></head>');
  writeFileSync(join(out,'static',file),text);
}
