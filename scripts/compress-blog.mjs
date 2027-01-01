import {readdir,readFile,writeFile} from 'node:fs/promises';
import {brotliCompressSync,constants} from 'node:zlib';
const blog=new URL('../examples/blog/',import.meta.url);
for(const directory of ['dist/assets/','writer/dist/assets/','writer/dist/tufte-sample/fonts/']){
  const base=new URL(directory,blog);
  for(const file of await readdir(base)){
    if(!/\.(js|css)$/.test(file))continue;
    const bytes=await readFile(new URL(file,base));
    if(bytes.length<1024)continue;
    const encoded=brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:6}});
    await writeFile(new URL(file+'.br',base),encoded);
  }
}
