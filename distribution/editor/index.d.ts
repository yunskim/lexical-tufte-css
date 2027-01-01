import type {CSSProperties,ForwardRefExoticComponent,RefAttributes} from 'react';
import type {TufteDocument,AssetRef} from './types/document.js';
import type {ReferenceProvider} from './types/ports/index.js';
export type {TufteDocument,AssetRef,ReferenceProvider};
export type {Reference,ReferenceQuery,ReferenceKind} from './types/ports/index.js';
export function createDocument(options?:{id?:string;title?:string;locale?:string}):TufteDocument;
export interface EditorHandle {
  insertAsset(asset:AssetRef,alt:string,options?:{
    caption?:string;
    quilt?:{width:number;height:number};
    credit?:{title:string;author:string;source:string;license:string;licenseUrl:string};
  }):void;
}
export interface EditorProps {
  value:TufteDocument;
  onChange?:(document:TufteDocument)=>void;
  onError?:(error:Error)=>void;
  onReady?:()=>void;
  references?:ReferenceProvider;
  readOnly?:boolean;
  title?:string;
  className?:string;
  style?:CSSProperties;
}
export const TufteEditor:ForwardRefExoticComponent<EditorProps & RefAttributes<EditorHandle>>;
