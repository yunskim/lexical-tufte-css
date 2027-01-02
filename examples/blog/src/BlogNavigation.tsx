import {useRef,useState,type KeyboardEvent,type ReactNode} from 'react';

type NavigationProps={
 order: readonly {id:string;title:string}[];
 id:string;
 status:string;
 saved:boolean;
 busy:boolean;
 locked:boolean;
 open:()=>void;
 find:()=>void;
 choose:(id:string)=>void;
 reload:()=>void;
 read?:ReactNode;
 children:ReactNode;
 labels?:[string,string];
 reloadLabel?:string;
};

export function BlogNavigation({order,id,status,saved,busy,locked,open,find,choose,reload,
 read,children,labels=['Previous post','Next post'],reloadLabel='Reload'}:NavigationProps){
 const current=order.findIndex(post=>post.id===id);
 const [expanded,setExpanded]=useState(false);
 const toggle=useRef<HTMLButtonElement>(null);
 function menuKey(e:KeyboardEvent<HTMLElement>){
  if(!expanded||e.defaultPrevented||(e.target as Element).closest('dialog')||!toggle.current?.offsetWidth)return;
  if(e.key==='Escape'){
   e.preventDefault();
   setExpanded(false);
   toggle.current.focus();
  }
  if(e.key==='Tab'&&e.shiftKey&&e.target===toggle.current)setExpanded(false);
 }
 return (
  <header className="edit-nav" onKeyDown={menuKey} onClickCapture={e=>{
   const button=(e.target as Element).closest('button');
   if(button&&!button.closest('dialog'))button.focus({preventScroll:true});
  }}>
   <button className="edit-posts" disabled={busy} aria-haspopup="dialog" onClick={()=>{setExpanded(false);open();}}>Posts</button>
   <div className="edit-neighbors">
    {labels.map((label,i)=>{
     const post=current<0?null:order[current+(i?1:-1)];
     const title=post?label+' · '+(post.title):label;
     return <button key={label} title={title} aria-label={title} disabled={locked||!post}
      onClick={()=>post&&choose(post.id)}><svg aria-hidden="true" viewBox="0 0 20 20"><path d={i?'M7 5l5 5-5 5':'M13 5l-5 5 5 5'}/></svg></button>;
    })}
   </div>
   <span role="status" className="post-state" data-saved={saved}>{status}</span>
   <button aria-label="Search" title="Search" disabled={locked} aria-haspopup="dialog" onClick={()=>{setExpanded(false);find();}}>
    <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
   </button>
   <button title={reloadLabel} aria-label={reloadLabel} disabled={locked} onClick={reload}>
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 4v6h-6M20 10a8 8 0 1 0-.6 6"/></svg>
   </button>
   <button ref={toggle} className="menu-toggle" type="button" aria-label="Menu" title="Menu" aria-controls="blog-actions"
    aria-expanded={expanded} onClick={()=>setExpanded(open=>!open)}>
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h.1M12 12h.1M20 12h.1" strokeWidth="3.5" strokeLinecap="round"/></svg>
   </button>
   <div id="blog-actions" className="actions" hidden={!expanded}>
    {children}
   </div>

   <nav onFocus={()=>setExpanded(false)} className="post-mode" aria-label="Post mode">
    {read}<span aria-current="page">Edit</span>
   </nav>
  </header>
 );
}
