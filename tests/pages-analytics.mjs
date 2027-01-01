import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';

const code=readFileSync(new URL('../distribution/pages-analytics.js',import.meta.url),'utf8');
const origin='https://yunskim.github.io';
const path='/lexical-tufte-css/';
function load({url=origin+path,navigator={},embedded=false,storage=new Map()}={}){
  const requests=[];
  const document={visibilityState:'hidden',referrer:'https://github.com/meta/lexical?secret=1',
    addEventListener(_,fn){this.show=fn},removeEventListener(){this.show=null}};
  const window={};
  runInNewContext(code,{navigator,document,window,top:embedded?{}:window,URL,URLSearchParams,
    location:new URL(url),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    fetch:async(endpoint,options)=>{requests.push(options);throw Error('Blocked')}});
  assert.equal(requests.length,0);
  document.visibilityState='visible';
  document.show?.();
  document.show?.();
  return requests;
}
test('One pageview per visible document, with no private URL or editor data',()=>{
  for(const suffix of ['','tour/']){
    const requests=load({url:origin+path+suffix+'?search=private#draft'});
    assert.equal(requests.length,1);
    assert.equal(requests[0].credentials,'omit');
    assert.equal(requests[0].referrerPolicy,'no-referrer');
    const {payload}=JSON.parse(requests[0].body);
    assert.deepEqual(Object.keys(payload).sort(),['hostname','referrer','title','url','website']);
    assert.equal(payload.url,path+suffix);
    assert.equal(payload.referrer,'https://github.com/');
  }
});
test('Skip other sites, frames, samples and privacy signals',()=>{
  for(const options of [{url:'http://localhost'+path},{url:origin+path+'tour/sample/'},
      {embedded:true},{navigator:{globalPrivacyControl:true}},{navigator:{doNotTrack:'1'}}]){
    assert.equal(load(options).length,0);
  }
  const storage=new Map();
  assert.equal(load({storage,url:origin+path+'?analytics=off'}).length,0);
  assert.equal(load({storage}).length,0);
  assert.equal(load({storage,url:origin+path+'?analytics=on'}).length,1);
});
