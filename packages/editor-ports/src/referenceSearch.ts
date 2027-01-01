const compact=(s:string)=>s.normalize('NFC').toLowerCase().replace(/[\s\p{P}]+/gu,'');
const initials=(s:string)=>s.replace(/[가-힣]/g,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]!);

/** Lower scores rank first. Infinity means no match. */
export function referenceScore(query:string,title:string,keywords=''):number{
 const q=compact(query);
 if(!q)return 0;
 const name=compact(title);
 if(name===q)return 0;
 if(name.startsWith(q))return 1;
 if(name.includes(q))return 2;
 if(initials(name).includes(q))return 3;
 const all=name+' '+compact(keywords);
 if(query.trim().split(/\s+/).every(term=>all.includes(compact(term))))return 4;
 for(const value of [name,initials(name)]){
  let offset=0;
  for(const char of q){
   offset=value.indexOf(char,offset)+1;
   if(!offset)break;
  }
  if(offset)return 5;
 }
 return Infinity;
}

const scopes={page:'document',asset:'asset',task:'task',thread:'thread'} as const;

/** Parse only the current text run before the caret. Keep spaces in the replacement range. */
export function parseReferenceTrigger(before:string){
 const start=before.lastIndexOf('[[');
 if(start<0||before[start-1]==='\\'||before.length-start>202)return null;
 const raw=before.slice(start+2);
 if(/[\[\]\r\n\t]/.test(raw))return null;
 const prefix=/^\s*(page|asset|task|thread)\s*:/i.exec(raw);
 const kind=prefix?scopes[prefix[1].toLowerCase() as keyof typeof scopes]:undefined;
 const text=raw.slice(prefix?.[0].length??0).normalize('NFC').trim().replace(/\s+/gu,' ');
 return {start,text,kind};
}
