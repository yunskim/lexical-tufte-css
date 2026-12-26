import type {ToolbarIconName} from './toolbar.js';

export type InlineAction='bold'|'italic'|'code'|'superscript';

/** One registry shared by the prototype toolbar and contextual toolbar. */
export const INLINE_ACTIONS:ReadonlyArray<{id:InlineAction;label:string;icon:ToolbarIconName}>=[
 {id:'bold',label:'굵게',icon:'bold'},
 {id:'italic',label:'기울임',icon:'italic'},
 {id:'code',label:'코드',icon:'code'},
 {id:'superscript',label:'위 첨자',icon:'superscript'}
];

export const EDITOR_SHORTCUTS:Readonly<Record<string,string>>={
 굵게:'Ctrl/Cmd+B',기울임:'Ctrl/Cmd+I',
 '실행 취소':'Ctrl/Cmd+Z','다시 실행':'Ctrl/Cmd+Shift+Z'
};
