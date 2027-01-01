import {cp,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function buildTour(pkg,site,base){
  const {initialize}=await import(pathToFileURL(join(pkg,'examples.mjs')));
  const {exportSite}=await import(pathToFileURL(join(pkg,'export.mjs')));
  const tour=join(site,'tour');
  const sample=join(tour,'sample');
  await cp(new URL('./tour/',import.meta.url),tour,{recursive:true});
  const home=await mkdtemp(join(tmpdir(),'tufte-tour-'));
  const baseURL='https://yunskim.github.io';
  try{
    await initialize(home);
    await exportSite({dataDirectory:join(home,'blog'),output:sample,baseURL});
  }finally{
    await rm(home,{recursive:true,force:true});
  }
  // The normal blog owns its origin. Pages serves the sample in a subdirectory.
  const mount=base+'tour/sample/';
  for(const file of await readdir(sample,{recursive:true})){
    if(!/\.(html|xml)$/.test(file)&&file!=='robots.txt')continue;
    const path=join(sample,file);
    const html=await readFile(path,'utf8');
    const mounted=html.replaceAll(baseURL+'/',baseURL+mount)
      .replace(/(href|src)="\//g,'$1="'+mount)
      .replace('</head>','<link rel="icon" href="'+base+'lexical-tufte-css.svg"></head>')
      .replace('</nav>','<a href="'+base+'tour/">Blog tour</a></nav>');
    await writeFile(path,mounted);
  }
}
