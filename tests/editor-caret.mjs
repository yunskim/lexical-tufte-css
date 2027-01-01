// Place the caret at a fixture boundary without relying on OS navigation keys.
export async function placeCaret(locator,{atEnd=false}={}){
 await locator.evaluate((element,end)=>{
  const editor=element.closest('[contenteditable=true]');
  if(!editor)throw Error('Expected an editable fixture element');
  editor.focus();
  const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
  let text=walker.nextNode();
  if(!text)throw Error('Expected text in the fixture element');
  if(end){
   for(let next=walker.nextNode();next;next=walker.nextNode())text=next;
  }
  window.getSelection().collapse(text,end?text.length:0);
 },atEnd);
}

// Allow the browser's selectionchange and Lexical's pending reconciliation to finish.
export async function settleCaret(page){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}
