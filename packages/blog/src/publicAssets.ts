import type {JsonNode, TufteDocument} from '@lexical-tufte/document';

/** The publication manifest includes both the catalog and directly linked media. */
export function publicationAssetSources(document: TufteDocument): string[] {
 const sources=new Set(document.assets.map(asset=>asset.src));
 function visit(node:JsonNode){
  if(node.type==='tufte-inline-image'||node.type==='tufte-imagequilt')sources.add(node.src);
  if(node.type==='tufte-video'){sources.add(node.src);if(node.poster)sources.add(node.poster);}
  if(node.type==='link'&&/^\/assets\/[a-f0-9]{64}\.(png|jpg|gif|webp|pdf|webm|mp4)$/.test(node.url))sources.add(node.url);
  if('children' in node)node.children.forEach(visit);
 }
 visit(document.lexicalState.root);
 return [...sources].sort();
}
