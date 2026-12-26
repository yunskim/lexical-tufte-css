import type {JsonNode, TufteDocument} from '@lexical-tufte/document';

/** The publication manifest includes both the catalog and directly linked images. */
export function publicationAssetSources(document: TufteDocument): string[] {
 const sources=new Set(document.assets.map(asset=>asset.src));
 function visit(node:JsonNode){
  if(node.type==='tufte-inline-image'||node.type==='tufte-imagequilt')sources.add(node.src);
  if('children' in node)node.children.forEach(visit);
 }
 visit(document.lexicalState.root);
 return [...sources].sort();
}
