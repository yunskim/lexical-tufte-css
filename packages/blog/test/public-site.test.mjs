import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildPublicSite} from '../dist/index.js';

const post = (slug, title, firstPublishedAt, tags = []) => ({
  slug,
  publication: {snapshot:{
    firstPublishedAt, publishedAt:firstPublishedAt,
    html:'<article><p>Published content</p></article>',
    post:{document:{title,locale:'ko-KR'},metadata:{summary:'Summary & text',tags}},
  }},
});
test('P5 public site emits UTC-offset archives, stable pagination, tags, escaped feeds and aliases',()=>{
  const first=post('first','A < B','2026-01-31T16:00:00Z',['가/나', '..']);
  const second=post('second','Second','2026-02-01T01:00:00+09:00');
  const third=post('third','Third','2026-01-28T00:00:00Z');
  first.aliases=['old-path'];
  const pages=buildPublicSite([first,second,third],{
    title:'Blog & archive',baseURL:'https://posts.example',timeZone:'Asia/Seoul',pageSize:1,
  });
  assert.match(pages.get('/'),/href="\/posts\/first\/"[^>]*>A &lt; B/);
  assert.match(pages.get('/page/2/'),/href="\/posts\/second\/"/);
  assert.match(pages.get('/archive/2026-02/'),/A &lt; B/);
  assert.doesNotMatch(pages.get('/archive/2026-02/'),/\/posts\/third\//);
  assert.ok([...pages.keys()].filter(path=>/^\/tags\/[a-f0-9]+\/$/.test(path)).length===2);
  assert.match(pages.get('/posts/old-path/'),/https:\/\/posts.example\/posts\/first\//);
  assert.doesNotMatch(pages.get('/sitemap.xml'),/old-path/);
  assert.match(pages.get('/atom.xml'),/Summary &amp; text/);
  assert.match(pages.get('/rss.xml'),/Blog &amp; archive/);
  assert.doesNotMatch(pages.get('/posts/first/'),/<script|contenteditable/);
});

test('Only active incoming links appear, once per referring post, including aliases',()=>{
 const a=post('first','A < B','2026-02-01T12:00:00Z');
 const b=post('second','B','2026-02-02T12:00:00Z');
 b.aliases=['old'];
 a.publication.snapshot.post.document.lexicalState={root:{type:'root',children:[
   {type:'link',url:'/posts/old/'},{type:'link',url:'/posts/second/#note'},{type:'link',url:'/posts/first/'},
 ]}};
 const options={baseURL:'https://blog.example/',title:'Blog'};
 const site=buildPublicSite([a,b],options);
 assert.equal(site.get('/posts/second/').match(/A &lt; B/g).length,1);
 assert.doesNotMatch(site.get('/posts/first/'),/Linked from/);
 assert.doesNotMatch(buildPublicSite([b],options).get('/posts/second/'),/Linked from/);
});

test('only directly linked local media enter the publication manifest',async()=>{
 const {publicationAssetSources}=await import('../dist/index.js');
 const stem='/assets/'+'a'.repeat(64);
 const files=['gif','jpg','mp4','pdf','png','webm','webp'].map(ext=>stem+'.'+ext);
 const children=[...files,stem+'.exe','https://example.org'+stem+'.png'].map(url=>({type:'link',url,children:[]}));
 assert.deepEqual(publicationAssetSources({assets:[],lexicalState:{root:{children}}}),files);
});
