// Offline example by default. The installed local server uses a separate build.
import {build} from '../examples/editor/node_modules/vite/dist/node/index.js';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const local=process.argv[2]==='--local' ? resolve(process.argv[3]) : null;
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const {output}=await build({
 root:'examples/editor',configFile:false,publicDir:false,envFile:false,logLevel:'error',
 define:{'process.env.NODE_ENV':JSON.stringify('production')},
 build:{write:false,cssCodeSplit:false,
  rolldownOptions:{input:resolve('examples/editor/src/aiDemo.tsx'),output:{format:'iife',codeSplitting:false}}
 }
});
const js=output.find(item=>item.isEntry)?.code;
const css=output.find(item=>item.fileName.endsWith('.css'))?.source;
if(!js||!css)throw Error('Missing AI demo assets');
const page=readFileSync('examples/editor/ai.html','utf8')
 .replace('</head>',()=>'<style>'+css+'</style></head>')
 .replace('<head>', local?'<head><meta name="ai-provider-endpoint" content="/api/ai">':`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'">`)
 .replace('<script type="module" src="/src/aiDemo.tsx"></script>',
   ()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
if(local){
 writeFileSync(local,page);
}else{
if(page.includes('src="/src/')||/<meta\s[^>]*ai-(?:edit|provider)-endpoint/i.test(page))throw Error('Unexpected external demo dependency');
mkdirSync('dist/ai-demo',{recursive:true});
writeFileSync('dist/ai-demo/index.html',page);
}
