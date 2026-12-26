import type {SVGProps} from 'react';

export type ToolbarIconName = 'outline'|'search'|'focus'|'keyboard'|'newthought'|'bold'|'italic'|'code'|'quote'|'epigraph'|'sidenote'|'marginnote'|'rule'|'undo'|'redo'|'list'|'numbered'|'definition'|'attribution'|'figure'|'underline'|'strike'|'highlight'|'heading'|'paragraph'|'section'|'table'|'link'|'video'|'superscript'|'subscript'|'edit'|'trash'|'split'|'merge'|'up'|'down'|'indent'|'outdent';

const paths: Record<ToolbarIconName,string> = {
 outline:'M8 6h13M8 12h10M8 18h13M3 6h.1M3 12h.1M3 18h.1',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 12h8',
 keyboard:'M2 5h20v14H2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M7 15h10',
 newthought:'M2 19 7 5l5 14M4 14h6M14 19l3.5-9 3.5 9m-5.7-3.5h4.4',
 bold:'M7 4h6a4 4 0 0 1 0 8H7zm0 8h7a4 4 0 0 1 0 8H7z',
 italic:'M10 4h10M4 20h10M14 4 10 20',
 code:'m8 8-4 4 4 4m8-8 4 4-4 4m-3-12-2 16',
 quote:'M4 11h7v8H4v-8zm0 0V9a5 5 0 0 1 5-5m4 7h7v8h-7v-8zm0 0V9a5 5 0 0 1 5-5',
 epigraph:'M4 5h16M4 10h11M4 15h16M4 20h11',
 sidenote:'M2 6h10M2 12h10M2 18h10M16 6l3-2v9m-3 0h6',
 marginnote:'M2 6h10M2 12h10M2 18h10M15 10h7m-3.5-3.5v7',
 rule:'M3 12h18',
 undo:'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12',
 redo:'m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 numbered:'M8 6h13M8 12h13M8 18h13M3 5h1v4M3 13h2l-2 3h2',
 definition:'M4 5h16M4 10h10M7 15h13M7 20h10',
 attribution:'M5 5h14M5 10h14M10 16h9M10 20h9',
 figure:'M3 4h18v16H3zM7 15l4-4 3 3 2-2 4 4M8 8h.01',
 underline:'M6 4v7a6 6 0 0 0 12 0V4M4 21h16',
 strike:'M4 12h16M7 7a5 5 0 0 1 10 0M7 17a5 5 0 0 0 10 0',
 highlight:'M5 17 15 7l4 4-10 10H5z',
 heading:'M5 5v14M19 5v14M5 12h14',
 paragraph:'M12 5H8a4 4 0 0 0 0 8h4m0-8v14m5-14v14M12 5h8',
 section:'M4 5h16v14H4zM4 10h16',
 table:'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14m6-14v14',
 link:'M10 14l4-4m-6 6-2 2a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m4 0a3 3 0 0 1 0-4l4-4a3 3 0 0 1 4 4l-2 2',
 video:'M3 5h18v14H3zM10 9l5 3-5 3z',
 superscript:'m4 12 6 7m0-7-6 7M14 7a3 3 0 1 1 5 2l-5 4h6',
 subscript:'m4 6 6 7m0-7-6 7m10 2a3 3 0 1 1 5 2l-5 4h6',
 edit:'m4 20 4-1L20 7l-3-3L5 16zM14 7l3 3',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 split:'M4 5h16M4 19h16M4 12h3m4 0h2m4 0h3',
 merge:'M4 5h16M4 19h16M12 8v8M9 13l3 3 3-3',
 up:'M12 20V4m-6 6 6-6 6 6',
 down:'M12 4v16m-6-6 6 6 6-6',
 indent:'M4 5h16m-9 5h9m-9 4h9M4 19h16m-16-9 3 2-3 2',
 outdent:'M4 5h16m-9 5h9m-9 4h9M4 19h16m-13-9-3 2 3 2'
};

export function ToolbarIcon({name,...props}:{name:ToolbarIconName}&SVGProps<SVGSVGElement>){
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}><path d={paths[name]}/></svg>;
}
