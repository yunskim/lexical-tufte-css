import assert from 'node:assert/strict';
const {chromium, webkit} = await import(process.env.TUFTE_PLAYWRIGHT_MODULE ?? 'playwright');

const url = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? {executablePath: process.env.CHROMIUM_PATH} : {executablePath: process.env.WEBKIT_PATH});
  try {
    for (const width of [320, 375, 1280]) {
      const page = await browser.newPage({viewport: {width, height: width === 320 ? 568 : 850}, hasTouch: width < 768});
      page.setDefaultTimeout(8000);
      await page.goto(url);
      const toolbar = page.getByRole('toolbar', {name: 'Editor toolbar'});
      const dropdown = page.locator('.dropdown:has(> .tufte-menu-group)');
      await toolbar.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const labels = await toolbar.locator('.dropdown-button-text').allTextContents();
      assert.deepEqual(labels.slice(1), ['Insert', 'More']);
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme});
        for (const name of labels) {
          const trigger = toolbar.getByRole('button', {name, exact: true});
          if (width < 768) await trigger.tap();
          else await trigger.press('Enter');
          await dropdown.waitFor();
          await page.mouse.move(0, 0);
          const errors = await dropdown.evaluate(menu => {
            const problems = [];
            const {left, right, top, bottom} = menu.getBoundingClientRect();
            if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight || menu.scrollWidth > menu.clientWidth)
              problems.push({left,right,top,bottom,overflow: menu.scrollWidth - menu.clientWidth});
            for (const item of menu.querySelectorAll('button.item')) {
              const label = item.querySelector('.text');
              if (item.scrollWidth > item.clientWidth || item.offsetHeight < 44 ||
                  (!item.matches(':focus-visible,:hover,.dropdown-item-active') &&
                  getComputedStyle(item).backgroundColor !== getComputedStyle(menu).backgroundColor) ||
                  (label && parseFloat(getComputedStyle(label).fontSize) > parseFloat(getComputedStyle(menu).fontSize) * 1.2))
                problems.push(item.innerText);
            }
            return problems;
          });
          console.log(engine.name(), width, colorScheme, name, JSON.stringify(errors));
          if (process.env.TUFTE_MENU_EVIDENCE)
            await dropdown.screenshot({path: process.env.TUFTE_MENU_EVIDENCE + '/' + engine.name() + width + colorScheme + name + '.png'});
          assert.deepEqual(errors, []);
          await page.keyboard.press('ArrowDown');
          await page.keyboard.press('Escape');
          await dropdown.waitFor({state:'hidden'});
          assert.ok(await trigger.evaluate(el => el === document.activeElement));
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
