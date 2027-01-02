import {validVideo,videoAttributes,videoDetails,type VideoBlock} from '@lexical-tufte/document';
import {$applyNodeReplacement,DecoratorNode,type NodeKey,type DOMExportOutput} from 'lexical';

export class VideoNode extends DecoratorNode<null>{
 __video:VideoBlock;
 static getType():string{return 'tufte-video';}
 static clone(n:VideoNode):VideoNode{return new VideoNode(n.__video,n.__key);}
 constructor(value:VideoBlock,key?:NodeKey){
  super(key);
  if(!validVideo(value))throw Error('Invalid managed video');
  this.__video={...value};
 }
 decorate():null{return null;}
 isInline():false{return false;}
 getTextContent():string{return this.getLatest().__video.title;}
 createDOM():HTMLElement{
  const v=this.__video,box=document.createElement('figure'),player=document.createElement('video');
  box.className='tufte-video blog-media';box.contentEditable='false';
  for(const [key,value] of Object.entries(videoAttributes(v)))player.setAttribute(key,value);
  const caption=document.createElement('figcaption'),title=document.createElement('span');
  title.textContent=v.title;caption.append(title);
  if(v.caption){const line=document.createElement('span');line.textContent=v.caption;caption.append(line);}
  const details=document.createElement('small');
  details.textContent=videoDetails(v);
  player.onloadedmetadata=()=>{
   if(Number.isFinite(player.duration))details.textContent=videoDetails({...v,duration:player.duration,width:player.videoWidth,height:player.videoHeight});
  };
  const link=document.createElement('a');
  link.href=v.src;link.textContent=v.linkLabel;link.target='_blank';link.rel='noopener noreferrer';
  caption.append(details,link);box.append(player,caption);return box;
 }
 updateDOM(prev:VideoNode):boolean{return prev.__video!==this.__video;}
 exportDOM():DOMExportOutput{return {element:this.getLatest().createDOM()};}
 exportJSON():VideoBlock{return {...this.getLatest().__video};}
 static importJSON(v:VideoBlock):VideoNode{return $createVideoNode(v);}
}
export function $createVideoNode(value:VideoBlock):VideoNode{return $applyNodeReplacement(new VideoNode(value));}
