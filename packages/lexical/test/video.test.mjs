import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHeadlessEditor,TUFTE_NODES,parseCanonicalEditorState,exportCanonicalEditorState} from '../dist/index.js';
import {renderArticle} from '../../render/dist/index.js';
import {parseTufteHTMLDocument} from '../../document/dist/htmlTufteDocument.js';
import {publicationAssetSources} from '../../blog/dist/publicAssets.js';
const video={type:'tufte-video',version:1,src:'/assets/'+'a'.repeat(64)+'.mp4',title:'Flow & pressure',caption:'One < two',linkLabel:'Play',duration:14,width:1080,height:1080,poster:'/assets/'+'b'.repeat(64)+'.jpg'};
const doc=v=>({schemaVersion:1,id:'sample',title:'Demo',locale:'en',assets:[],lexicalState:{root:{type:'root',version:1,children:[{type:'tufte-section',version:1,children:[v]}]}}});
test('managed video round trips in Lexical, publication, HTML and asset manifest',()=>{
 const d=doc(video);
 const editor=createHeadlessEditor({nodes:TUFTE_NODES,onError(e){throw e;}});
 assert.deepEqual(exportCanonicalEditorState(parseCanonicalEditorState(editor,d.lexicalState)).root.children[0].children[0],video);
 const result=renderArticle(d);
 assert(result.ok,JSON.stringify(result.diagnostics));
 assert.match(result.html,/One &lt; two/);
 const html=parseTufteHTMLDocument(result.html);
 assert(html.ok,JSON.stringify(html.diagnostics));
 assert.deepEqual(html.document.lexicalState.root.children[0].children[0],video);
 assert.deepEqual(publicationAssetSources(d),[video.src,video.poster]);
 assert(!parseTufteHTMLDocument(result.html.replace('href="'+video.src,'href="invalid')).ok);
});
test('reject unsupported video input',()=>{
 for(const change of [{src:'https://example.org/a.mp4'},{poster:'javascript:void(0)'},{src:'/assets/a.pdf'},{duration:-1},{width:0},{title:''},{linkLabel:''},{onclick:'oops'}])
  assert.equal(renderArticle(doc({...video,...change})).ok,false);
});
test('video registration is scoped to the editor instance',async()=>{
 const {VideoNode}=await import('../dist/index.js');
 const create=nodes=>createHeadlessEditor({nodes,onError(e){throw e;}});
 const without=create(TUFTE_NODES.filter(n=>n!==VideoNode));
 const withVideo=create(TUFTE_NODES);
 assert.equal(without.hasNodes([VideoNode]),false);
 assert.equal(withVideo.hasNodes([VideoNode]),true);
 const plain=doc({type:'paragraph',version:1,children:[]}).lexicalState;
 assert.doesNotThrow(()=>parseCanonicalEditorState(without,plain));
 assert.throws(()=>parseCanonicalEditorState(without,doc(video).lexicalState));
 assert.doesNotThrow(()=>parseCanonicalEditorState(withVideo,doc(video).lexicalState));
 assert.equal(without.hasNodes([VideoNode]),false);
});
