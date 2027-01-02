import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),directory=resolve(process.argv[2]??'/tmp/lexical-tufte-packs'),temp=mkdtempSync(join(tmpdir(),'tufte-package-consumer-'));
try{
 const scope=join(temp,'node_modules','@lexical-tufte');mkdirSync(scope,{recursive:true});
 for(const name of ['document','editor-ports','editor-react','lexical','render','blog','theme','adapter-fs']){
  const version=JSON.parse(readFileSync(join(root,'packages',name,'package.json'),'utf8')).version;
  const tarball=join(directory,`lexical-tufte-${name}-${version}.tgz`),list=execFileSync('tar',['-tzf',tarball],{encoding:'utf8'});
  for(const required of ['LICENSE','THIRD_PARTY_NOTICES.md','licenses/lexical-MIT.txt','licenses/tufte-css-MIT.txt','licenses/source-han-serif-OFL.txt','licenses/source-han-sans-OFL.txt'])assert.ok(list.includes('package/'+required),name+': '+required);
  if(name==='theme'){
   for(const asset of ['full-page.css','embedded.css','editor.css','editor-et-book.css','et-book.css','publication.css','upstream.css',
    'fonts/fonts.css','fonts/serif-hangul.woff2','fonts/sans-hangul.woff2',
    'et-book/et-book-roman-line-figures/et-book-roman-line-figures.woff']){
    assert.ok(list.includes('package/dist/'+asset),'theme: '+asset);
   }
   assert.ok(list.includes('package/licenses/et-book-MIT.txt'));
   assert.ok(list.includes('package/licenses/tufte-css-MIT.txt'));
  }
  if(name==='editor-react')for(const file of ['src/styles.css','src/ai.css','dist/ai.d.ts','dist/ai.js','dist/aiCommands.js','dist/aiSettings.d.ts','dist/aiSettings.js','server/ai.mjs','server/ai.d.mts','server/response.schema.json'])
   assert.ok(list.includes('package/'+file),'editor-react: missing '+file);
  const target=join(scope,name);mkdirSync(target);execFileSync('tar',['-xzf',tarball,'--strip-components=1','-C',target]);
  assert.equal(readFileSync(join(target,'LICENSE'),'utf8'),readFileSync(join(root,'LICENSE'),'utf8'));
  const packedManifest = JSON.parse(readFileSync(join(target,'package.json'),'utf8'));
  assert.equal(packedManifest.license,'MIT');
  assert.equal(packedManifest.version,version);
  for (const [dependency, range] of Object.entries(packedManifest.dependencies ?? {})) {
    assert.ok(!range.startsWith('workspace:'), name + ' packed dependency ' + dependency);
    if (!dependency.startsWith('@lexical-tufte/')) continue;
    const manifestFile = join(root,'packages',dependency.split('/')[1],'package.json');
    const dependencyVersion = JSON.parse(readFileSync(manifestFile,'utf8')).version;
    assert.equal(range,dependencyVersion,name + ' packed dependency ' + dependency);
  }
 }
 // Use the already verified external dependency versions without an online install.
 const external=join(root,'packages/lexical/node_modules');for(const entry of readdirSync(external)){if(entry==='@lexical-tufte'||entry==='.bin')continue;symlinkSync(join(external,entry),join(temp,'node_modules',entry),'dir');}
 symlinkSync(join(root,'packages/document/node_modules/parse5'),join(temp,'node_modules','parse5'),'dir');
 writeFileSync(join(temp,'package.json'),'{"private":true,"type":"module"}');
 writeFileSync(join(temp,'fixture.json'),readFileSync(join(root,'fixtures/tufte/server-document.json')));
 writeFileSync(join(temp,'fixture-v2.json'),readFileSync(join(root,'fixtures/tufte/server-document-v2.json')));
 writeFileSync(join(temp,'consumer.mjs'),`
 import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
 import {FilePostRepository,FilePublicationStore,FileRecoveryStore,FileAssetStore} from '@lexical-tufte/adapter-fs';
 assert.equal([FilePostRepository,FilePublicationStore,FileRecoveryStore,FileAssetStore].every(api=>typeof api==='function'),true);
 import {parseTufteHTMLDocument} from '@lexical-tufte/document/html-document';
 assert.equal(parseTufteHTMLDocument('<article><h1>Packed</h1><section><p>Document</p></section></article>').ok,true);
 import {parseTufteMediaFragment} from '@lexical-tufte/document/html-media-fragment';
 assert.equal(parseTufteMediaFragment('<pre><code>packed</code></pre>').ok,true);
 import {validateDocument} from '@lexical-tufte/document';import {renderArticle} from '@lexical-tufte/render';import {SqlitePublicationStore} from '@lexical-tufte/blog';
 import {createHeadlessEditor,TUFTE_NODES,loadDocumentIntoEditor,exportEditorToDocument,loadMigratedDocumentIntoEditor,exportEditorToDocumentV2,registerNoteStructureCommands,registerDocumentAssetCommands} from '@lexical-tufte/lexical';
 import {ToolbarIcon,SelectionToolbar,BlockContextMenu,NoteImagePanel,TufteNoteImageEditorPlugin,OPEN_TUFTE_NOTE_IMAGE_EDITOR_COMMAND,REFRESH_TUFTE_HOST_ASSETS_COMMAND,TufteDocumentAssetCommandsPlugin,TufteDocumentCommandsPlugin,CONNECT_TUFTE_DOCUMENT_ASSET_COMMAND,TufteComposer,TufteEditingSurface,TufteEditor,useTufteAssetContext,HostAssetPicker,HostAssetRefresh,ToolbarButton,TufteNoteInteractionPlugin,TufteNoteStructurePlugin,ENTER_TUFTE_NOTE_COMMAND,LEAVE_TUFTE_NOTE_COMMAND,INSERT_TUFTE_NOTE_COMMAND,SPLIT_TUFTE_NOTE_COMMAND,MERGE_TUFTE_NOTE_COMMAND,MOVE_TUFTE_NOTE_COMMAND,isUsableResolvedImage,nextImageRefreshAt,imageRefreshRetryDelay,connectHostImage,searchHostImages,listHostImageRevisions,HOST_IMAGE_MEDIA_TYPES,INLINE_ACTIONS} from '@lexical-tufte/editor-react';
 const doc=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));assert.equal(validateDocument(doc).ok,true);assert.equal(renderArticle(doc).ok,true);assert.equal(typeof SqlitePublicationStore,'function');
 const editor=createHeadlessEditor({nodes:TUFTE_NODES,onError(error){throw error;}});assert.equal(loadDocumentIntoEditor(editor,doc).ok,true);assert.deepEqual(JSON.parse(JSON.stringify(exportEditorToDocument(editor,doc).value)),doc);
 const storedV2=JSON.parse(readFileSync(new URL('./fixture-v2.json',import.meta.url),'utf8'));
 const migrated=loadMigratedDocumentIntoEditor(editor,doc);
 assert.equal(migrated.ok,true,JSON.stringify(migrated.diagnostics));
 assert.deepEqual(migrated.value,storedV2,'v1 migration preserves the stored v2 fixture');
 assert.equal(loadMigratedDocumentIntoEditor(editor,storedV2).ok,true);
 const savedV2=exportEditorToDocumentV2(editor,storedV2);
 assert.equal(savedV2.ok,true,JSON.stringify(savedV2.diagnostics));
 assert.deepEqual(JSON.parse(JSON.stringify(savedV2.value)),storedV2);
 const {editorFormat,...legacy}=savedV2.value;
 assert.deepEqual(renderArticle({...legacy,schemaVersion:1}),renderArticle(doc));
 assert.equal(loadMigratedDocumentIntoEditor(editor,{...storedV2,editorFormat:{...editorFormat,formatVersion:999}}).ok,false);
 assert.deepEqual(JSON.parse(JSON.stringify(exportEditorToDocumentV2(editor,storedV2).value)),storedV2,'A rejected version leaves the live editor document intact');
 assert.equal([ToolbarIcon,SelectionToolbar,BlockContextMenu,NoteImagePanel,TufteNoteImageEditorPlugin,TufteDocumentAssetCommandsPlugin,TufteDocumentCommandsPlugin,TufteComposer,TufteEditingSurface,TufteEditor,useTufteAssetContext,HostAssetPicker,HostAssetRefresh,ToolbarButton,TufteNoteInteractionPlugin,TufteNoteStructurePlugin].every(value=>typeof value==='function'),true);assert.equal(typeof OPEN_TUFTE_NOTE_IMAGE_EDITOR_COMMAND,'object');assert.equal(typeof REFRESH_TUFTE_HOST_ASSETS_COMMAND,'object');assert.equal(typeof CONNECT_TUFTE_DOCUMENT_ASSET_COMMAND,'object');assert.equal(typeof registerDocumentAssetCommands,'function');assert.deepEqual(INLINE_ACTIONS.map(action=>action.id),['bold','italic','code','superscript']);assert.equal(typeof ENTER_TUFTE_NOTE_COMMAND,'object');assert.equal(typeof LEAVE_TUFTE_NOTE_COMMAND,'object');assert.equal(typeof registerNoteStructureCommands,'function');for(const command of [INSERT_TUFTE_NOTE_COMMAND,SPLIT_TUFTE_NOTE_COMMAND,MERGE_TUFTE_NOTE_COMMAND,MOVE_TUFTE_NOTE_COMMAND])assert.equal(typeof command,'object');assert.equal(Number.isFinite(nextImageRefreshAt(undefined)),false);assert.equal(typeof isUsableResolvedImage,'function');assert.equal(typeof connectHostImage,'function');assert.equal(typeof searchHostImages,'function');assert.equal(typeof listHostImageRevisions,'function');assert.equal(HOST_IMAGE_MEDIA_TYPES.length,4);assert.equal(imageRefreshRetryDelay(1),5000);
 const stylesheet=path=>readFileSync(new URL(import.meta.resolve('@lexical-tufte/theme/'+path)),'utf8');
 import {createAIProviders} from '@lexical-tufte/editor-react/ai/server';
 import {AIEditPlugin,createAIEditClient,toParagraphPatch} from '@lexical-tufte/editor-react/ai';
 const change={documentId:'doc',paragraphId:'p1',revision:'v1',before:'old',after:'next',instruction:'private'};
 assert.deepEqual(toParagraphPatch('my-notes',change),{
  apiVersion:1,plugin:'my-notes',id:'doc',baseRevision:'v1',edits:[{id:'p1',text:'next'}]
 });
 assert.throws(()=>toParagraphPatch('my-notes',{...change,after:change.before}));
 assert.throws(()=>toParagraphPatch('my-notes',{...change,revision:''}));
 assert.equal(typeof createAIProviders,'function');
 assert.equal(typeof AIEditPlugin,'function');
 assert.equal(typeof createAIEditClient,'function');
 assert.equal('AIEditPlugin' in await import('@lexical-tufte/editor-react'),false);
 import {createElement} from 'react';
 import {renderToStaticMarkup} from 'react-dom/server';
 assert.match(renderToStaticMarkup(createElement(TufteEditor,{value:doc,readonly:true,ariaLabel:'Packed SSR editor'})),/Packed SSR editor/);
 assert.ok(stylesheet('editor.css').includes('.tufte-editor-theme'));
 assert.ok(stylesheet('full-page.css').includes('"./upstream.css"'));
 assert.ok(stylesheet('embedded.css').includes('@container tufte-embedded'));
 assert.ok(readFileSync(new URL(import.meta.resolve('@lexical-tufte/blog/sql/001_publications_v1.sql')),'utf8').includes('publication_heads_v1'));
 assert.ok(readFileSync(new URL(import.meta.resolve('@lexical-tufte/document/sql/001_posts_v2.sql')),'utf8').includes('posts_v2'));
 `);
 console.log('Checking packed JS imports and editor roundtrip (15s limit).');
 execFileSync(process.execPath,[join(temp,'consumer.mjs')],{cwd:temp,stdio:'pipe',timeout:15_000});
 writeFileSync(join(temp,'consumer.ts'),`import {parseTufteHTMLDocument} from '@lexical-tufte/document/html-document';const imported=parseTufteHTMLDocument('<article></article>');if(imported.ok){const title:string=imported.document.title;}import {SqlitePublicationStore,type PublicationDatabase,type PublicationSnapshot} from '@lexical-tufte/blog';import {TUFTE_NODES,createHeadlessEditor,registerSectionCommands,SET_TUFTE_BLOCK_COMMAND} from '@lexical-tufte/lexical';declare const db:PublicationDatabase;const store=new SqlitePublicationStore(db);store.readState('post');const editor=createHeadlessEditor({nodes:TUFTE_NODES});registerSectionCommands(editor);editor.dispatchCommand(SET_TUFTE_BLOCK_COMMAND,'h2');import type {TufteEditorProps,TufteEditingSurfaceProps,HostAssetPickerProps,HostAssetRefreshProps,ToolbarButtonProps,TufteNoteInteractionPluginProps,TufteNoteImageEditorPluginProps,TufteDocumentAssetCommandsPluginProps,TufteDocumentCommandsPluginProps,ConnectHostImageOptions,HostImageTarget} from '@lexical-tufte/editor-react';declare const props:TufteEditorProps;const readonlyFlag:boolean|undefined=props.readonly;const valueId:string=props.value.id;const changeHandler:((value:typeof props.value)=>void)|undefined=props.onChange;const advancedRef=props.editorRef;const imageOpenCallback:((open:boolean)=>void)|undefined=props.onNoteImageEditorOpenChange;declare const surfaceProps:TufteEditingSurfaceProps;const accessibleName:string=surfaceProps.ariaLabel;declare const commandProps:TufteDocumentCommandsPluginProps;const commandReadonly:boolean|undefined=commandProps.readonly;declare const pickerProps:HostAssetPickerProps;const pickerNamespace:string=pickerProps.namespace;const preferExisting:boolean|undefined=pickerProps.preferExistingTarget;declare const refreshProps:HostAssetRefreshProps;const refreshNamespace:string=refreshProps.namespace;const legacyTiming:boolean|undefined=refreshProps.legacyTiming;const refreshLabel:string|undefined=refreshProps.buttonLabel;const refreshNotice:((message:string)=>void)|undefined=refreshProps.onStatus;declare const buttonProps:ToolbarButtonProps;const buttonLabel:string=buttonProps.label;declare const notePluginProps:TufteNoteInteractionPluginProps;const noticeHandler:((message:string)=>void)|undefined=notePluginProps.onNotice;declare const imagePluginProps:TufteNoteImageEditorPluginProps;const imageReadonly:boolean|undefined=imagePluginProps.readonly;declare const documentPluginProps:TufteDocumentAssetCommandsPluginProps;const currentCatalog:readonly import('@lexical-tufte/document').AssetRef[]=documentPluginProps.assets;const surfaceCatalog=surfaceProps.documentAssets;declare const hostConnectProps:ConnectHostImageOptions;const hostTarget:HostImageTarget=hostConnectProps.target;declare const snapshot:PublicationSnapshot;const revision:number=snapshot.publishedRevision;`);
 execFileSync(join(root,'packages/lexical/node_modules/.bin/tsc'),['--noEmit','--module','NodeNext','--moduleResolution','NodeNext','--target','ES2022','--skipLibCheck',join(temp,'consumer.ts')],{cwd:temp,stdio:'pipe',timeout:30_000});
 console.log('Eight tarballs: full LICENSE/notices/OFL, packed JS imports, fresh declarations, strict editor roundtrip and SSR, renderer/blog and SQL exports PASS. No publishing.');
}finally{rmSync(temp,{recursive:true,force:true});}
