/** Host-neutral editor discovery contracts. No database, HTTP, or Lexical runtime imports. */
export type ReferenceKind='document'|'note'|'task'|'asset'|'thread'|'revision'|'external';
export type DiscoveryOptions={
 mode?:'keyword'|'vector'|'hybrid'|'recommend';
 context?:Pick<Reference,'namespace'|'kind'|'id'>;
};
export type DiscoveryMatch={score?:number;reason?:string;method?:DiscoveryOptions['mode']};
/** Optional metadata returned on resolve for a portable asset. */
export type ReferenceAsset={
 id:string;src:string;mimeType:string;sha256?:string;byteLength?:number;alt?:string;caption?:string;
 credit?:{title:string;author:string;source:string;license:string;licenseUrl:string};
};
export type Reference=DiscoveryMatch&{asset?:ReferenceAsset;namespace:string;id:string;kind:ReferenceKind;title:string;description?:string;url?:string};
export type SearchPage<T>={items:T[];nextCursor:string|null};
export type ReferenceQuery=DiscoveryOptions&{text:string;kinds?:ReferenceKind[];limit?:number;cursor?:string};
export interface ReferenceProvider{
 search(query:ReferenceQuery,signal?:AbortSignal):Promise<SearchPage<Reference>>;
 resolve(reference:{namespace:string;kind:ReferenceKind;id:string},signal?:AbortSignal):Promise<Reference|null>;
 backlinks(reference:{namespace:string;kind:ReferenceKind;id:string},query?:{limit?:number;cursor?:string},signal?:AbortSignal):Promise<SearchPage<Reference>>;
}
export type AssetSummary=DiscoveryMatch&{id:string;title:string;mediaType:string;size?:number;currentRevision?:string;kind?:string;caption?:string;alt?:string};
export type AssetRevision={id:string;assetId:string;createdAt?:string;checksum?:string};
export type AssetLocator={assetId:string;revisionId?:string};
export type ResolvedAsset={assetId:string;revisionId:string;mediaType:string;url:string;expiresAt?:string};
export type AssetQuery=DiscoveryOptions&{text:string;mediaTypes?:string[];kinds?:string[];limit?:number;cursor?:string};
/** Bound to one authorized workspace. Discovery requires no upload or file access. */
export interface AssetCatalog{
 search(query:AssetQuery,signal?:AbortSignal):Promise<SearchPage<AssetSummary>>;
}
export interface AssetProvider extends AssetCatalog{
 revisions(assetId:string,query?:{limit?:number;cursor?:string},signal?:AbortSignal):Promise<SearchPage<AssetRevision>>;
 resolve(locator:AssetLocator,signal?:AbortSignal):Promise<ResolvedAsset|null>;
}
export type EditorCapabilities={references?:ReferenceProvider;assets?:AssetProvider;catalog?:AssetCatalog};

export {ReferenceSelection} from './referenceSelection.js';

export {mountReferencePicker,type ReferencePickerOptions} from './referencePicker.js';

export {
 IMAGE_UPLOAD_EXTENSIONS,
 IMAGE_UPLOAD_LIMIT,
 validateImageUpload,
 type AssetStore,
 type StoredImageAsset,
 type UploadImageType,
} from './imageUpload.js';

export {defaultAssetCaption,parseAssetPage} from './assetCatalog.js';
export {referenceScore,parseReferenceTrigger} from './referenceSearch.js';
