export interface EditorPlugin {
 id:string;
 label:string;
 bookSelection?:boolean;
 setup?:(tools:Readonly<Record<string,unknown>>)=>void|(()=>void);
 items?:readonly {
  id:string;label:string;disabled?:boolean;selection?:boolean;context?:boolean;
  run:(range:unknown,text:string)=>void;
 }[];
 prompt?:{label:string;submit:string;run:(instruction:string,range:unknown,text:string)=>void};
}
export interface AIRequest {id:string;instruction:string;range:unknown;text:string}
export function createAIPlugin(options:{
 onRequest:(request:AIRequest)=>void;
 actions?:readonly {id:string;label:string;instruction:string}[];
 label?:string;ask?:string;send?:string;
}):EditorPlugin;
