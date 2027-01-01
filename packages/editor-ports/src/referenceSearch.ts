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
