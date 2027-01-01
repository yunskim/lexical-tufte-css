import {$isLinkNode} from '@lexical/link';
import type {JsonNode,TufteDocument} from '@lexical-tufte/document';
import {
  $createCaptionNode,CaptionNode,FigureNode,ImageQuiltNode,InlineImageNode,SectionNode,
} from '@lexical-tufte/lexical';
import {
  $createLineBreakNode,$getRoot,$isElementNode,$isTextNode,$nodesOfType,
  type EditorState,type LexicalNode,
} from 'lexical';

// Track the editor-only nodes by identity. A blank caption or line break
// already present in an imported document belongs to the author.
export class FigureCaptionSlots {
  private readonly added=new Set<string>();

  $add(figure:FigureNode){
    const caption=$createCaptionNode();
    figure.append(caption);
    this.added.add(caption.getKey());
    return caption;
  }

  $beforeCredit(caption:CaptionNode){
    const separator=$createLineBreakNode();
    caption.splice(0,0,[separator]);
    this.added.add(separator.getKey());
  }

  $prepare(isCredit:(url:string)=>boolean){
    for(const figure of $nodesOfType(FigureNode)){
      const children=figure.getChildren();
      if(!children.some(n=>(n instanceof InlineImageNode||n instanceof ImageQuiltNode)&&n.getImageProperties().assetId))continue;
      const caption=children.find(n=>n instanceof CaptionNode);
      if(!caption){this.$add(figure);continue;}
      const parts=caption.getChildren();
      const [author,source,separator,license]=parts.slice(-4);
      if(parts.length>=4&&$isTextNode(author)&&$isLinkNode(source)&&
        separator.getTextContent()===' · '&&$isLinkNode(license)&&isCredit(source.getURL())){
        if(parts.length===4)this.$beforeCredit(caption);
        else if(parts.length>5&&parts.at(-5)?.getType()==='linebreak')this.added.add(parts.at(-5)!.getKey());
      }
    }
  }

  // The document snapshot excludes the title and subtitle. Within each
  // section Lexical and the serialized tree have the same child order.
  clean(state:EditorState,doc:TufteDocument){
    if(!this.added.size)return doc;
    const visit=(live:LexicalNode,node:JsonNode)=>{
      if(!$isElementNode(live)||!('children' in node))return;
      if(live instanceof FigureNode&&node.type==='tufte-figure'){
        const index=live.getChildren().findIndex(n=>n instanceof CaptionNode);
        const caption=node.children[index];
        if(caption?.type!=='tufte-caption')return;
        const slot=live.getChildAtIndex(index);
        if(!(slot instanceof CaptionNode))return;
        const first=slot.getFirstChild();
        if(first&&this.added.has(first.getKey())&&caption.children[0]?.type==='linebreak')caption.children.shift();
        if(!caption.children.length&&this.added.has(slot.getKey()))node.children.splice(index,1);
        return;
      }
      if(live instanceof SectionNode||node.type==='tufte-fullwidth'){
        live.getChildren().forEach((child,i)=>visit(child,node.children[i]));
      }
    };
    state.read(()=>{
      $getRoot().getChildren().filter(n=>n instanceof SectionNode)
        .forEach((section,i)=>visit(section,doc.lexicalState.root.children[i]));
    });
    return doc;
  }
}
