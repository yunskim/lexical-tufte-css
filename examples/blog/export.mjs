import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

import {FileAssetStore, FilePostRepository, FilePublicationStore} from '@lexical-tufte/adapter-fs';
import {buildPublicSite} from '@lexical-tufte/blog';

const theme = new URL('.',import.meta.resolve('@lexical-tufte/theme/full-page.css'));

function target(root, publicPath) {
  const segments=publicPath.split('/').filter(Boolean).map(decodeURIComponent);
  if (segments.some(segment=>segment==='.'||segment==='..'||/[/\\:\u0000-\u001f]/.test(segment)))
    throw Error('Generated path is not portable');
  return join(root,...segments,...(publicPath.endsWith('/')?['index.html']:[]));
}

export async function exportSite({dataDirectory,output,baseURL,title='Tufte Blog',timeZone='Asia/Seoul'}) {
  const store = new FilePublicationStore(new FilePostRepository(resolve(dataDirectory,'posts')));
  const images = new FileAssetStore(resolve(dataDirectory,'images'));
  const publicPosts=await store.listPublic();
  if(!publicPosts.ok)throw Error('Could not read the public publication catalog');
  const pages=buildPublicSite(publicPosts.value,{baseURL,title,timeZone});
  const files=new Map();
  const sources=new Set(publicPosts.value.flatMap(post=>post.publication.snapshot.assetSources));
  for(const src of sources){
    const match=/^\/assets\/([a-f0-9]{64}\.(?:png|jpg|gif|webp|pdf|mp4|webm))$/.exec(src);
    const image=match&&await images.read(match[1]);
    if(!image)throw Error('A referenced publication asset is missing or invalid');
    files.set(src,image.bytes);
  }
  for(const path of ['full-page.css','upstream.css','publication.css','fonts/fonts.css',
    'et-book/et-book-roman-line-figures/et-book-roman-line-figures.woff',
    'et-book/et-book-display-italic-old-style-figures/et-book-display-italic-old-style-figures.woff',
    'et-book/et-book-bold-line-figures/et-book-bold-line-figures.woff',
    'et-book/et-book-roman-old-style-figures/et-book-roman-old-style-figures.woff']){
    await readFile(new URL(path,theme));
  }
  const root=resolve(output);
  await mkdir(root);
  try{
    for(const [path,body] of [...pages,...files]){
      const filename=target(root,path);
      await mkdir(dirname(filename),{recursive:true});
      await writeFile(filename,body,{flag:'wx'});
    }
    const themeRoot=join(root,'theme');
    await mkdir(themeRoot);
    for(const css of ['full-page.css','upstream.css','publication.css'])
      await cp(new URL(css,theme),join(themeRoot,css));
    for(const folder of ['et-book','fonts'])
      await cp(new URL(folder,theme),join(themeRoot,folder),{recursive:true});
  }catch(error){
    await rm(root,{recursive:true,force:true});
    throw error;
  }
  return {pages:pages.size,assets:files.size};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [, , output]=process.argv;
  if(!output||!process.env.TUFTE_BLOG_BASE_URL)throw Error('Set TUFTE_BLOG_BASE_URL and provide a new output directory.');
  const result=await exportSite({dataDirectory:process.env.TUFTE_BLOG_DATA??'.blog-data',output,baseURL:process.env.TUFTE_BLOG_BASE_URL});
  console.log('Exported '+result.pages+' public pages/feeds and '+result.assets+' managed images.');
}
