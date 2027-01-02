// A read-only page switcher. Links stay native for history and opening in another tab.
export function mountReaderPosts(nav,{current,load,href,beforeNavigate}){
 const trigger=document.createElement('button');
 trigger.type='button';
 trigger.className='reader-posts-trigger';
 trigger.textContent='Posts';
 trigger.setAttribute('aria-haspopup','dialog');
 const dialog=document.createElement('dialog');
 dialog.className='reader-posts';
 dialog.setAttribute('aria-labelledby','reader-posts-heading');
 dialog.innerHTML='<header><h2 id="reader-posts-heading">Posts</h2><button type="button" autofocus>Close</button></header><div role="status"></div><ul></ul>';
 const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('ul');
 let request;
 function cancel(){request?.abort();request=null;}
 async function refresh(){
  cancel();
  const controller=new AbortController();
  request=controller;
  list.replaceChildren();
  status.textContent='목록을 불러오는 중…';
  try{
   const posts=await load(controller.signal);
   if(controller.signal.aborted)return;
   const rows=posts.map(post=>{
    const row=document.createElement('li');
    const active=post.id===current;
    const item=document.createElement(active?'button':'a');
    item.textContent=post.title||'제목 없음';
    if(active){
     item.type='button';
     item.setAttribute('aria-current','page');
     item.addEventListener('click',()=>dialog.close());
    }else{
     item.href=href(post.id);
     item.addEventListener('click',e=>{
      if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
       dialog.close();
       beforeNavigate?.();
      }
     });
    }
    row.append(item);
    return row;
   });
   status.textContent=rows.length?'':'등록된 페이지가 없습니다.';
   list.replaceChildren(...rows);
   list.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  }catch{
   if(controller.signal.aborted)return;
   const retry=document.createElement('button');
   retry.type='button';retry.textContent='다시 시도';
   retry.onclick=()=>{dialog.querySelector('header button').focus();refresh();};
   status.replaceChildren('목록을 불러오지 못했습니다. ',retry);
  }
 }
 trigger.onclick=()=>{dialog.showModal();refresh();};
 dialog.querySelector('header button').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  cancel();trigger.focus({preventScroll:true});
 });
 nav.prepend(trigger);
 document.body.append(dialog);
 return ()=>{cancel();dialog.remove();trigger.remove();};
}
