import {readFile,rename,mkdtemp,rm,lstat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {FilePostRepository,FilePublicationStore,FileAssetStore} from '@lexical-tufte/adapter-fs';
import {PublicationService} from '@lexical-tufte/blog';
import {makeDraft} from './server.mjs';

const text=value=>({type:'text',version:1,text:value,detail:0,format:0,mode:'normal',style:''});
const element=(type,children,attrs={})=>({type,version:1,direction:null,format:'',indent:0,children,...attrs});
const paragraph=(...children)=>element('paragraph',children,{textFormat:0,textStyle:''});
const link=(url,title)=>element('link',[text(title)],{url,rel:null,target:null,title:null});
const read=name=>readFile(new URL(name,import.meta.url));
const unwrap=result=>{
  if(!result.ok)throw Error(JSON.stringify(result.diagnostics));
  return result.value;
};

export async function initialize(root){
  const destination=join(root,'blog');
  try{await lstat(destination);return;}catch(error){if(error.code!=='ENOENT')throw error;}
  const dir=await mkdtemp(join(root,'.welcome-'));
  try{
    const posts=new FilePostRepository(join(dir,'posts'));
    const publisher=new PublicationService(new FilePublicationStore(posts));
    const images=new FileAssetStore(join(dir,'images'));
    const asset=await images.upload(new File([await read('rain.png')],'rain.png',{type:'image/png'}),
      {signal:new AbortController().signal,onProgress(){}});
    const alt='Rainfall over five mornings in millimeters: 2, 5, 3, 9 and 6.';
    const body=JSON.stringify({title:'Five mornings of rain',alt,collection:'Examples'});
    await writeFile(join(dir,asset.sha256+'.json'),JSON.stringify({body,checksum:createHash('sha256').update(body).digest('hex')}));
    const sample=JSON.parse(await read('playground.json'));
    const pages=[
      ['connections','How one page leads to another','Follow a link and look for the way back.',[
        paragraph(text('On Thursday the rain gauge filled three times as fast as it had on Wednesday. You can see the difference in '),link('/posts/figures/','the five-day chart'),text('.')),
        paragraph(text('Follow the link. Under the chart, Linked from lists this page. That list follows published links and updates when you unpublish a source.')),
        paragraph(text('To add a connection, place the cursor in a paragraph. Open Posts, choose Link to post and type part of a published title or tag. Use the arrow keys and Enter to choose a result.')),
      ]],
      ['figures','Five mornings of rain','A figure puts the evidence next to the claim.',[
        paragraph(text('A weekly total of 25 mm hides the shape of the week. Thursday alone accounted for 9 mm.')),
        element('tufte-figure',[{type:'tufte-inline-image',version:1,assetId:asset.id,src:asset.src,alt},
          element('tufte-caption',[text('Monday to Friday. Each grid interval marks 1 mm. Illustrative data.')])],{width:'body'}),
        paragraph(text('Open this post in the editor and change the caption. The alternative text stays with the image. Try Asset library to use the figure again or add a PDF or video.')),
      ]],
      ['margins','Reading in the margins','Try a sidenote on a wide screen and on a phone.',[
        sample.lexicalState.root.children[0].children[0],
        paragraph(text('Tufte CSS is a stylesheet for essays with a readable column, generous margins and notes beside the passage they explain. Lexical Tufte CSS lets you write that structure directly in a browser.')),
        paragraph(text('Open this page in the editor. Select Insert to add another note, then preview the result at different widths.')),
        paragraph(text('Next, see '),link('/posts/figures/','a figure with a caption'),text(' or explore '),link('/posts/connections/','links between pages'),text('.')),
      ]],
    ];
    for(const [i,[slug,title,summary,children]] of pages.entries()){
      const stamp=new Date(Date.now()-(pages.length-i)*1000).toISOString();
      const draft=makeDraft({title,slug,locale:'en-US'},stamp);
      draft.document.lexicalState.root.children[0].children=children;
      draft.document.subtitle=summary;
      if(slug==='figures')draft.document.assets=[asset];
      Object.assign(draft.metadata,{summary,tags:['Examples']});
      unwrap(await posts.insert(draft));
      unwrap(await publisher.publish(draft.document.id,{expectedRevision:1,expectedGeneration:0,publishedAt:stamp,
        assetExists:async src=>src===asset.src}));
    }
    await rename(dir,destination);
  }finally{await rm(dir,{recursive:true,force:true});}
}
