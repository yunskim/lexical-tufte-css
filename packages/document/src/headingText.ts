import type {HeadingCodeRange} from './types.js';

/** Split validated heading text without changing its plain-text value. */
export function headingTextRuns(text:string,ranges:readonly HeadingCodeRange[]=[]):{text:string;code:boolean}[]{
 const runs:{text:string;code:boolean}[]=[];
 let cursor=0;
 for(const {start,end} of ranges){
  if(cursor<start)runs.push({text:text.slice(cursor,start),code:false});
  runs.push({text:text.slice(start,end),code:true});
  cursor=end;
 }
 if(cursor<text.length)runs.push({text:text.slice(cursor),code:false});
 return runs;
}
