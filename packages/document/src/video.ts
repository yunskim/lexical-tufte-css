import type {VideoBlock} from './types.js';
import {isRecord} from './schema.js';

export const isManagedVideo=(src:unknown):src is string=>
 typeof src==='string'&&/^\/assets\/[a-f0-9]{64}\.(mp4|webm)$/.test(src);
export function validVideo(v:unknown):v is VideoBlock{
 if(!isRecord(v)||v.type!=='tufte-video'||v.version!==1||!isManagedVideo(v.src))return false;
 const label=(s:unknown)=>typeof s==='string'&&s.trim().length>0&&s.length<=1000&&!/[\r\n\0]/.test(s);
 return label(v.title)&&label(v.linkLabel)&&
  (v.caption===undefined||label(v.caption))&&
  (v.poster===undefined||typeof v.poster==='string'&&/^\/assets\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(v.poster))&&
  (v.duration===undefined||typeof v.duration==='number'&&Number.isFinite(v.duration)&&v.duration>0&&v.duration<=86400)&&
  (v.width===undefined&&v.height===undefined||[v.width,v.height].every(n=>typeof n==='number'&&Number.isInteger(n)&&n>0&&n<=16384));
}
export function videoDetails(v:VideoBlock):string{
 const t=Math.round(v.duration||0);
 return [v.duration?Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'',v.width?v.width+' × '+v.height:'',v.src.split('.').pop()!.toUpperCase()].filter(Boolean).join(' · ');
}
export function videoAttributes(v:VideoBlock):Record<string,string>{
 return {src:v.src,controls:'',playsinline:'',preload:'metadata','aria-label':v.title,
  ...(v.poster?{poster:v.poster}:{}),...(v.width?{width:String(v.width),height:String(v.height)}:{}),
  ...(v.duration?{'data-duration':String(v.duration)}:{})};
}
