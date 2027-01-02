export async function blogFields(page){
  const embedded=await page.locator('html[data-writer]').count();
  const scope=embedded?page.frameLocator('.blog-writer'):page;
  const title=embedded?scope.locator('.tufte-document-title'):page.getByLabel('Post title',{exact:true});
  return {
    scope,
    body:embedded?scope.locator('.tufte-document section p').first():page.getByRole('textbox',{name:'Post body'}),
    titleValue:()=>embedded?title.innerText():title.inputValue(),
    async setTitle(text){
      if(!embedded)return title.fill(text);
      await title.click();
      await title.evaluate(el=>{
        const selection=el.ownerDocument.getSelection();
        selection.selectAllChildren(el);
      });
      await page.keyboard.insertText(text);
    },
  };
}

export async function insertLibraryImage(page,name,buffer,alt){
  if(await page.getByText('Add image',{exact:true}).count())throw Error('Duplicate upload in Page details');
  if(!await page.getByRole('button',{name:'Assets',exact:true}).isVisible())await page.getByRole('button',{name:'Menu',exact:true}).click();
  await page.getByRole('button',{name:'Assets',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Assets'});
  const button=name=>dialog.getByRole('button',{name,exact:true});
  await dialog.getByLabel(/Upload assets/).setInputFiles({name,mimeType:'image/png',buffer});
  await dialog.getByText(/1 of 1 processed/).waitFor();
  await button(name).click();
  await dialog.getByLabel('Alternative text').fill(alt);
  await button('Save details').click();
  await dialog.getByText(/Asset details saved/).waitFor();
  await button('Insert into draft').click();
  await dialog.waitFor({state:'hidden'});
}
