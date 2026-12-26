import {RichTextPlugin} from '@lexical/react/LexicalRichTextPlugin';
import {ContentEditable} from '@lexical/react/LexicalContentEditable';
import {HistoryPlugin} from '@lexical/react/LexicalHistoryPlugin';
import {LexicalErrorBoundary} from '@lexical/react/LexicalErrorBoundary';
import {TablePlugin} from '@lexical/react/LexicalTablePlugin';
import {SelectionToolbar} from './SelectionToolbar.js';
import {BlockContextMenu} from './BlockContextMenu.js';
import {TufteNoteInteractionPlugin,TufteNoteStructurePlugin} from './TufteNoteInteractionPlugin.js';
import {TufteNoteImageEditorPlugin} from './TufteNoteImageEditorPlugin.js';
import {TufteDocumentCommandsPlugin} from './TufteDocumentCommandsPlugin.js';
import {TufteDocumentAssetCommandsPlugin} from './TufteDocumentAssetCommandsPlugin.js';
import type {AssetRef} from '@lexical-tufte/document';

/** All editable React plugins share the same nearest LexicalComposer. */
export interface TufteEditingSurfaceProps {
 className?:string;
 ariaLabel:string;
 ariaDescribedBy?:string;
 readonly?:boolean;
 onNotice?:(message:string)=>void;
 onNoteImageEditorOpenChange?:(open:boolean)=>void;
 documentAssets?:readonly AssetRef[];
}

export function TufteEditingSurface({
 className='editor',ariaLabel,ariaDescribedBy,readonly=false,onNotice,onNoteImageEditorOpenChange,documentAssets=[]
}:TufteEditingSurfaceProps){
 return <>
  <RichTextPlugin
   contentEditable={<ContentEditable className={className} aria-label={ariaLabel} aria-describedby={ariaDescribedBy} aria-readonly={readonly}/>}
   ErrorBoundary={LexicalErrorBoundary}
  />
  <HistoryPlugin/>
  <TablePlugin/>
  <TufteDocumentCommandsPlugin readonly={readonly} onNotice={onNotice}/>
  <TufteNoteStructurePlugin onNotice={onNotice}/>
  <TufteDocumentAssetCommandsPlugin assets={documentAssets} onNotice={onNotice}/>
  <TufteNoteImageEditorPlugin readonly={readonly} onNotice={onNotice} onOpenChange={onNoteImageEditorOpenChange}/>
  {!readonly&&<TufteNoteInteractionPlugin onNotice={onNotice} getDocumentAssets={()=>documentAssets}/>}
  {!readonly&&<SelectionToolbar/>}
  {!readonly&&<BlockContextMenu/>}
 </>;
}
