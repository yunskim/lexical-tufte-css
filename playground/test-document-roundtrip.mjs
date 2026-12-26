import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

import {launchPlaygroundBrowser} from './browser-test-runtime.mjs';

const browser = await launchPlaygroundBrowser();
const url = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';

try {
  const page = await browser.newPage({
    acceptDownloads: true,
    viewport: {width: 1440, height: 900},
  });
  page.setDefaultTimeout(8000);
  page.on('dialog', dialog => dialog.accept());
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.stack ?? error.message));
  page.on('console', message => {
    if (message.type() === 'error' && message.text().includes('Cannot update a component')) {
      pageErrors.push(message.text());
    }
  });
  // Check the generated embed without depending on YouTube playback or network availability.
  await page.route('https://www.youtube-nocookie.com/**', route =>
    route.fulfill({body: ''}),
  );
  await page.goto(url);
  const actions = page.locator('.tufte-playground-actions');
  const status = actions.getByRole('status');
  const editable = page.locator('.editor [contenteditable="true"]').first();
  await actions.getByRole('button', {name: 'Open Tufte Sample'}).click();
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', {
    message: 'ResizeObserver loop completed with undelivered notifications.',
  })));
  assert.equal(await page.locator('vite-error-overlay').count(), 0);

  async function changeText(locator, text) {
    await locator.evaluate(node => {
      node.closest('[contenteditable]').focus();
      window.getSelection().selectAllChildren(node);
    });
    await page.keyboard.insertText(text);
    assert.equal(await locator.textContent(), text);
  }

  async function choose(label, menu = 'Insert') {
    const paragraph = editable.locator(':scope > section > p').first();
    await paragraph.click();
    await page.keyboard.press('End');
    await page.getByRole('toolbar', {name: 'Editor toolbar'}).getByRole('button', {name: menu, exact: true}).click();
    await page.locator('.tufte-menu-group').getByText(label, {exact: true}).click();
  }

  async function download(label) {
    const [file] = await Promise.all([
      page.waitForEvent('download', {timeout: 8000}).catch(async () => {
        throw new Error(label + ' · ' + (await status.innerText()));
      }),
      actions.getByRole('button', {name: label, exact: true}).click(),
    ]);
    return readFile(await file.path(), 'utf8');
  }

  async function open(source) {
    const [picker] = await Promise.all([
      page.waitForEvent('filechooser'),
      actions.getByRole('button', {name: 'Open JSON'}).click(),
    ]);
    await picker.setFiles({
      name: 'roundtrip.json',
      mimeType: 'application/json',
      buffer: Buffer.from(source),
    });
  }

  const editorTitle = editable.locator(':scope > h1');
  const editorSubtitle = editable.locator(':scope > .tufte-document-subtitle');
  const sectionHeading = editable.locator('h2#getting-started');
  await changeText(editorTitle, '왕복 <title> 검증');
  await changeText(editorSubtitle, '왕복 <subtitle> 검증');

  async function applyInlineCode(heading, token) {
    await heading.evaluate((node, text) => {
      node.closest('[contenteditable]').focus();
      const walker = node.ownerDocument.createTreeWalker(
        node,
        NodeFilter.SHOW_TEXT,
      );
      let target = walker.nextNode();
      while (target && !target.textContent.includes(text))
        target = walker.nextNode();
      if (!target) throw new Error('Code text was not found');
      const range = node.ownerDocument.createRange();
      const start = target.textContent.indexOf(text);
      range.setStart(target, start);
      range.setEnd(target, start + text.length);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    }, token);
    await page
      .getByRole('button', {name: 'Insert', exact: true})
      .click();
    await page.getByRole('group', {name: 'Links and Code', exact: true})
      .getByRole('button', {name: 'Inline Code', exact: true}).click();
    assert.equal(await heading.locator('code').textContent(), token);
  }

  await applyInlineCode(editorTitle, '<title>');
  await applyInlineCode(editorSubtitle, '<subtitle>');

  async function editAnchor(heading, id, verifyDuplicate = false) {
    await heading.click();
    await page.getByRole('button', {name: 'More', exact: true}).click();
    await page
      .getByRole('button', {name: 'Edit Heading Anchor', exact: true})
      .click();
    const dialog = page.getByRole('dialog', {name: 'Edit Heading Anchor'});
    const field = dialog.getByLabel('Anchor ID');
    const apply = dialog.getByRole('button', {name: 'Apply'});
    if (verifyDuplicate) {
      await field.fill('not a valid anchor');
      assert.ok(await apply.isDisabled());
      await field.fill('getting-started');
      await apply.click();
      await dialog
        .getByRole('alert')
        .getByText(/already used/)
        .waitFor();
    }
    await field.fill(id);
    await apply.click();
    await dialog.waitFor({state: 'hidden'});
  }

  await editAnchor(editorTitle, 'roundtrip-title', true);
  assert.equal(await editorTitle.getAttribute('id'), 'roundtrip-title');
  await editAnchor(sectionHeading, 'roundtrip-section');
  await editable.locator('h2#roundtrip-section').waitFor();

  // The menu previews use the same heading hierarchy as the editing canvas.
  await editable.locator(':scope > section > p').first().click();
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  for (const [label, heading] of [
    ['Document Title', editorTitle],
    ['Subtitle', editorSubtitle],
    ['Section Heading (H2)', editable.locator('h2#roundtrip-section')],
    ['Subheading (H3)', editable.locator('h3').first()],
  ]) {
    const preview = page
      .getByRole('button', {name: label, exact: true})
      .locator('.text');
    const size = element => getComputedStyle(element).fontSize;
    assert.equal(
      await preview.evaluate(size),
      await heading.evaluate(size),
      label,
    );
  }
  assert.notEqual(
    await page
      .getByRole('button', {name: 'Section', exact: true})
      .locator('.text')
      .evaluate(node => getComputedStyle(node).fontSize),
    await editorTitle.evaluate(node => getComputedStyle(node).fontSize),
  );
  await page.keyboard.press('Escape');

  const subheading = editable.getByRole('heading', {
    name: 'Sections and Headings',
    exact: true,
  });
  await editAnchor(subheading, '');
  assert.equal(await subheading.getAttribute('id'), null);

  await choose('Sidenote');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page.getByRole('button', {name: 'Note Image', exact: true}).click();
  await page.getByLabel('Image URL').fill('/tufte-sample/img/rhino.png');
  await page.getByLabel('Alt text').fill('Sidenote image');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();

  await editable
    .getByRole('img', {name: 'Sidenote image', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Edit Note Image', exact: true})
    .click();
  const imageDialog = page.getByRole('dialog', {name: '노트 이미지 선택'});
  await imageDialog
    .getByLabel('대체 텍스트', {exact: true})
    .fill('Sidenote image with edited alt');
  await imageDialog.getByLabel('너비 (px)').fill('160');
  await imageDialog.getByLabel('높이 (px)').fill('120');
  await imageDialog.getByRole('button', {name: '이미지 변경 저장'}).click();
  const originalNote = editable
    .locator('[data-kind="sidenote"]')
    .filter({
      has: page.locator('img[alt="Sidenote image with edited alt"]'),
    })
    .first();
  const originalId = await originalNote.getAttribute('data-note-id');
  await originalNote.evaluate(async note => {
    note.closest('[contenteditable]').focus();
    const range = document.createRange();
    range.setStartBefore(note);
    range.setEndAfter(note);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    await new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const trustedClipboard = process.env.TUFTE_TRUSTED_CLIPBOARD === '1';
  let clipboard;
  if (trustedClipboard) {
    await page.keyboard.press('ControlOrMeta+c');
  } else {
    clipboard = await editable.evaluate(element => {
      const data = new DataTransfer();
      element.dispatchEvent(
        new ClipboardEvent('copy', {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        }),
      );
      return data.getData('application/x-lexical-editor');
    });
    assert.ok(clipboard.includes(originalId), clipboard);
  }
  const pasteTarget = editable
    .locator(':scope > section')
    .nth(1)
    .locator(':scope > p')
    .first();
  await pasteTarget.evaluate(async node => {
    node.closest('[contenteditable]').focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    await new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  if (trustedClipboard) {
    await page.keyboard.press('ControlOrMeta+v');
  } else {
    await editable.evaluate((element, content) => {
      const data = new DataTransfer();
      data.setData('application/x-lexical-editor', content);
      element.dispatchEvent(
        new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        }),
      );
    }, clipboard);
  }
  const copiedNote = pasteTarget.locator('[data-kind="sidenote"]').filter({
    has: page.locator('img[alt="Sidenote image with edited alt"]'),
  });
  await copiedNote.waitFor();
  const copyId = await copiedNote.getAttribute('data-note-id');
  assert.notEqual(copyId, originalId);
  const precedingText = await copiedNote.evaluate(
    note => note.previousSibling.textContent,
  );
  await copiedNote
    .getByRole('img', {name: 'Sidenote image with edited alt'})
    .click({button: 'right'});
  await page.getByRole('menuitem', {name: 'Editing', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Sidenote', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Move Note Up', exact: true}).click();
  assert.match(
    await copiedNote.evaluate(note => note.nextSibling.textContent),
    new RegExp(precedingText.split(' ')[0]),
  );
  assert.equal(await copiedNote.getAttribute('data-note-id'), copyId);

  await choose('Definition List');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Term and Definition', exact: true})
    .click();

  await choose('Bulleted List');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page.getByRole('button', {name: 'List Item', exact: true}).click();

  await choose('Epigraph');
  const epigraph = editable.locator('.epigraph').first();
  await page.keyboard.insertText('First epigraph quote ');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Quote in Epigraph', exact: true})
    .click();
  await page.keyboard.insertText('Second epigraph quote ');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Quote Attribution', exact: true})
    .click();
  await page.keyboard.insertText('Epigraph source ');
  await epigraph
    .getByText(/Second epigraph quote/)
    .first()
    .click({button: 'right'});
  await page.getByRole('menuitem', {name: 'Editing', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Quotations', exact: true}).click();
  await page
    .getByRole('menuitem', {name: 'Move Quote Up', exact: true})
    .click();
  assert.match(
    await epigraph.locator(':scope > blockquote').first().textContent(),
    /^Second epigraph quote/,
  );

  await choose('Block Quote');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Quote Attribution', exact: true})
    .click();
  const addedAttribution = editable
    .locator(':scope > section > blockquote footer cite')
    .first();
  await addedAttribution.waitFor();
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Quote Source URL', exact: true})
    .click();
  await page
    .getByLabel('Source URL (optional)')
    .fill('https://example.org/source');
  await page.getByRole('button', {name: 'Apply', exact: true}).click();

  const directQuote = editable.locator(
    'blockquote[cite="https://example.org/source"]',
  );
  async function quoteCaret(offset) {
    await directQuote.evaluate((quote, index) => {
      quote.closest('[contenteditable]').focus();
      const text = quote.firstChild.firstChild ?? quote.firstChild;
      const range = document.createRange();
      range.setStart(text, index);
      range.collapse(true);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    }, offset);
  }
  await quoteCaret(1);
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page.locator('.tufte-menu-group').getByRole('button', {name: 'Sidenote', exact: true}).click();
  await directQuote.locator(':scope > [data-kind="sidenote"]').waitFor();

  const quoteTextPoint = await directQuote.evaluate(quote => {
    const text = [...quote.childNodes]
      .map(node => node.firstChild ?? node)
      .find(
        node => node.nodeType === Node.TEXT_NODE && node.textContent === '용문',
      );
    if (!text) throw new Error('The direct quote text was not preserved');
    const range = document.createRange();
    range.setStart(text, 1);
    range.setEnd(text, 2);
    const rect = range.getBoundingClientRect();
    return {x: rect.left + 1, y: rect.top + rect.height / 2};
  });
  await page.mouse.click(quoteTextPoint.x, quoteTextPoint.y, {button: 'right'});
  await page
    .getByRole('menuitem', {name: 'Document Elements', exact: true})
    .click();
  await page.getByRole('menuitem', {name: 'Margin Note', exact: true}).click();
  await directQuote.locator(':scope > [data-kind="marginnote"]').waitFor();

  await choose('Figure');
  await page.getByLabel('Image URL').fill('/tufte-sample/img/rhino.png');
  await page.getByLabel('Alt text').fill('왕복 검증 그림');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();
  const figure = editable.locator('figure').filter({
    has: page.locator('img[alt="왕복 검증 그림"]'),
  });
  await figure.getByRole('img', {name: '왕복 검증 그림', exact: true}).click();
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page.getByRole('button', {name: 'Figure Caption', exact: true}).click();
  await page.keyboard.insertText('그림 캡션');
  assert.equal(await figure.locator('figcaption').textContent(), '그림 캡션');
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Figure Margin Note', exact: true})
    .click();
  await page
    .getByLabel('Note text')
    .fill('Figure note inserted from the menu.');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();
  await figure.getByRole('img', {name: '왕복 검증 그림', exact: true}).click();
  await page
    .getByRole('button', {name: 'Insert', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Edit Figure Image', exact: true})
    .click();
  const editFigure = page.getByRole('dialog', {name: 'Edit Figure Image'});
  await editFigure
    .getByLabel('Image URL')
    .fill('/tufte-sample/img/exports-imports.png');
  await editFigure.getByLabel('Alt text').fill('Updated figure description');
  await editFigure.getByRole('button', {name: 'Apply', exact: true}).click();
  await editable
    .getByRole('img', {name: 'Updated figure description', exact: true})
    .waitFor();

  await choose('ImageQuilt');
  await page
    .getByLabel('Image URL')
    .fill('/tufte-sample/img/imagequilt-animal-sounds.png');
  await page.getByLabel('Alt text').fill('Roundtrip ImageQuilt');
  await page.getByLabel('Width (px)', {exact: true}).fill('360');
  await page.getByLabel('Height (px)', {exact: true}).fill('240');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();
  await choose('Table with Headers');
  await page.getByLabel('Rows').fill('2');
  await page.getByLabel('Columns').fill('2');
  await page.getByRole('combobox', {name: /Layout/}).selectOption('fullwidth');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();
  await editable.locator('[data-layout="fullwidth"] table th').first().click();
  await page
    .getByRole('button', {name: 'More', exact: true})
    .click();
  await page
    .getByRole('button', {name: 'Horizontal Scroll', exact: true})
    .click();
  await editable.locator('[data-layout="scroll"] table').waitFor();
  await choose('Code Block');
  await page.keyboard.insertText('const roundtrip = 42;');
  await page
    .getByRole('button', {name: 'More', exact: true})
    .click();
  await page.getByRole('button', {name: 'Full Width', exact: true}).click();
  await choose('Video Embed');
  await page
    .getByLabel('YouTube or Vimeo embed URL')
    .fill('https://youtu.be/dQw4w9WgXcQ');
  await page.getByLabel('Video title (optional)').fill('왕복 검증 동영상');
  await page.getByRole('combobox', {name: /Embed wrapper/}).selectOption('div');
  await page.getByRole('combobox', {name: /Aspect ratio/}).selectOption('4:3');
  await page.getByRole('dialog').getByRole('button', {name: 'Insert', exact: true}).click();

  const copiedImage = copiedNote.getByRole('img', {name: 'Sidenote image with edited alt'});
  await copiedImage.click();
  await page.getByRole('button', {name: 'Insert', exact: true}).click();
  await page.getByRole('button', {name: 'Convert to Margin Note', exact: true}).click();
  const convertedNote = pasteTarget.locator(`[data-note-id="${copyId}"][data-kind="marginnote"]`);
  await convertedNote.getByRole('img', {name: 'Sidenote image with edited alt'}).waitFor();
  await page.getByRole('button', {name: 'More', exact: true}).click();
  await page.locator('.tufte-menu-group').getByRole('button', {name: 'Undo', exact: true}).click();
  await copiedImage.waitFor();
  await page.getByRole('button', {name: 'More', exact: true}).click();
  await page.locator('.tufte-menu-group').getByRole('button', {name: 'Redo', exact: true}).click();
  await convertedNote.waitFor();

  await convertedNote.getByRole('img', {name: 'Sidenote image with edited alt'}).click({button: 'right'});
  await page.getByRole('menuitem', {name: 'Editing', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Margin Note', exact: true}).click();
  await page.getByRole('menuitem', {name: 'Convert to Sidenote', exact: true}).click();
  await copiedImage.waitFor();
  await page.getByRole('button', {name: 'More', exact: true}).click();
  await page.locator('.tufte-menu-group').getByRole('button', {name: 'Undo', exact: true}).click();
  await convertedNote.waitFor();

  const saved = await download('Save JSON');
  const document = JSON.parse(saved);
  assert.equal(document.title, '왕복 <title> 검증');
  assert.deepEqual(document.titleCode, [{start: 3, end: 10}]);
  assert.equal(document.subtitle, '왕복 <subtitle> 검증');
  assert.deepEqual(document.subtitleCode, [{start: 3, end: 13}]);
  assert.equal(document.titleId, 'roundtrip-title');

  const before = await download('Export HTML');
  await page.reload();
  await open(saved);
  await actions
    .getByText('JSON document opened.', {exact: true})
    .waitFor({timeout: 8000})
    .catch(async () => {
      throw new Error('Open JSON · ' + (await status.innerText()));
    });
  assert.deepEqual(JSON.parse(await download('Save JSON')), document);
  const after = await download('Export HTML');
  assert.equal(after, before);
  const nodes = await page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return {
      title: doc.querySelector('article > h1#roundtrip-title')?.textContent,
      titleCode: doc.querySelector('article > h1#roundtrip-title > code')
        ?.textContent,
      subtitleCode: doc.querySelector('article > p.subtitle > code')
        ?.textContent,
      sectionHeading: doc.querySelector(
        'article section > h2#roundtrip-section',
      )?.textContent,
      subtitle: doc.querySelector('article > p.subtitle')?.textContent,
      notes: [...doc.querySelectorAll('label.margin-toggle')].map(label => {
        const toggle = label.control;
        const anchor = label.closest('.newthought') ?? label;
        const kind = label.classList.contains('sidenote-number')
          ? 'sidenote'
          : 'marginnote';
        return {
          id: label.htmlFor,
          kind,
          paired:
            !!toggle &&
            anchor.nextElementSibling === toggle &&
            toggle.nextElementSibling?.classList.contains(kind),
        };
      }),
      image: doc
        .querySelector('img[alt="Updated figure description"]')
        ?.closest('figure')
        ?.querySelector('figcaption')?.textContent,
      imageQuilt: doc
        .querySelector(
          'img.imagequilt[alt="Roundtrip ImageQuilt"][width="360"][height="240"]',
        )
        ?.getAttribute('src'),
      sidenoteImage: !!doc.querySelector(
        '.sidenote img[alt="Sidenote image with edited alt"][width="160"][height="120"]',
      ),
      convertedNoteImage: !!doc.querySelector('.marginnote img[alt="Sidenote image with edited alt"][width="160"][height="120"]'),
      figureNote: doc
        .querySelector('img[alt="Updated figure description"]')
        ?.parentElement?.querySelector('.marginnote')?.textContent,
      figureSrc: doc
        .querySelector('img[alt="Updated figure description"]')
        ?.getAttribute('src'),
      definitionTerms: doc.querySelectorAll('dl > dt').length,
      listItems: doc.querySelectorAll('ul > li').length,
      quoteSource: doc
        .querySelector('blockquote[cite="https://example.org/source"]')
        ?.getAttribute('cite'),
      quoteNotes: [
        ...doc.querySelectorAll(
          'blockquote[cite="https://example.org/source"] > label.margin-toggle',
        ),
      ].map(label => ({
        kind: label.nextElementSibling?.nextElementSibling?.className,
        linked: label.control === label.nextElementSibling,
      })),
      quoteFooterLast: !!doc.querySelector(
        'blockquote[cite="https://example.org/source"] > footer:last-child',
      ),
      rows: doc.querySelectorAll('.table-wrapper > table tr').length,
      headers: doc.querySelectorAll('.table-wrapper > table > thead th').length,
      attribution: [...doc.querySelectorAll('blockquote footer cite')].some(
        node => node.textContent === '출처',
      ),
      code: [...doc.querySelectorAll('pre.fullwidth code')].some(
        node => node.textContent === 'const roundtrip = 42;',
      ),
      epigraphs: doc.querySelectorAll('.epigraph').length,
      quote: !!doc.querySelector('blockquote footer'),
      videoLayout: !!doc.querySelector(
        'div.tufte-embed[data-tufte-ratio="1.3333333333333333"]',
      ),
      video: doc
        .querySelector('iframe[title="왕복 검증 동영상"]')
        ?.getAttribute('src'),
    };
  }, after);
  assert.equal(nodes.title, document.title);
  assert.equal(nodes.subtitle, document.subtitle);
  assert.equal(nodes.titleCode, '<title>');
  assert.equal(nodes.subtitleCode, '<subtitle>');
  assert.equal(nodes.sectionHeading, 'Getting Started');
  const sample = JSON.parse(
    await readFile(
      new URL(
        './overlay/packages/lexical-playground/src/plugins/tufte-sample.json',
        import.meta.url,
      ),
      'utf8',
    ),
  );
  function collect(node, type) {
    return [
      ...(node.type === type ? [node] : []),
      ...(node.children ?? []).flatMap(child => collect(child, type)),
    ];
  }
  const sampleRoot = sample.lexicalState.root;
  const root = document.lexicalState.root;
  assert.equal(
    collect(root, 'tufte-sidenote').length,
    collect(sampleRoot, 'tufte-sidenote').length + 2,
  );
  assert.equal(
    nodes.notes.length,
    collect(root, 'tufte-sidenote').length +
      collect(root, 'tufte-marginnote').length,
  );
  assert.ok(nodes.notes.every(note => note.paired));
  assert.equal(
    nodes.epigraphs,
    collect(sampleRoot, 'tufte-epigraph').length + 1,
  );
  assert.equal(
    new Set(nodes.notes.map(note => note.id)).size,
    nodes.notes.length,
  );
  assert.equal(nodes.image, '그림 캡션');
  assert.equal(
    nodes.imageQuilt,
    '/tufte-sample/img/imagequilt-animal-sounds.png',
  );
  assert.ok(nodes.sidenoteImage && nodes.convertedNoteImage);
  assert.ok(collect(root, 'tufte-marginnote').some(note => note.noteId === copyId));
  assert.equal(nodes.figureNote, 'Figure note inserted from the menu.');
  assert.equal(nodes.figureSrc, '/tufte-sample/img/exports-imports.png');
  assert.equal(nodes.definitionTerms, 2);
  assert.equal(nodes.listItems, 2);
  assert.equal(nodes.quoteSource, 'https://example.org/source');
  assert.deepEqual(nodes.quoteNotes, [
    {kind: 'sidenote', linked: true},
    {kind: 'marginnote', linked: true},
  ]);
  assert.ok(nodes.quoteFooterLast);
  assert.equal(nodes.rows, 2);
  assert.equal(nodes.headers, 2);
  assert.ok(nodes.attribution);
  assert.ok(nodes.code && nodes.quote && nodes.videoLayout);
  assert.equal(
    nodes.video,
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );

  const readingPage = await browser.newPage();
  try {
    await readingPage.route('**/*', route => route.abort());
    await readingPage.setContent(after, {waitUntil: 'domcontentloaded'});
    const epigraphOutput = readingPage
      .locator('.epigraph')
      .filter({hasText: 'Second epigraph quote'});
    const snapshot = await epigraphOutput.ariaSnapshot();
    const second = snapshot.indexOf('Second epigraph quote');
    const source = snapshot.indexOf('Epigraph source');
    const first = snapshot.indexOf('First epigraph quote');
    assert.ok(second >= 0 && second < source && source < first, snapshot);

    const styles = await Promise.all([
      '../fixtures/tufte/upstream/tufte.css',
      '../packages/render/styles.css',
    ].map(path => readFile(new URL(path, import.meta.url), 'utf8')));
    const css = '<style>'+styles.join('\n')+'</style>';
    for (const width of [375, 760, 761, 1440]) {
      await readingPage.setViewportSize({width, height: 900});
      await readingPage.setContent(css + after, {waitUntil: 'domcontentloaded'});
      const toggle = readingPage.locator(`input[id$="-${copyId}"]`);
      const payload = toggle.locator('xpath=following-sibling::*[1]');
      assert.equal(await payload.getAttribute('class'), 'marginnote');
      assert.equal(await payload.isVisible(), width > 760);
      if (width <= 760) {
        await toggle.focus();
        await readingPage.keyboard.press('Space');
        assert.equal(await toggle.isChecked(), true);
        assert.equal(await payload.isVisible(), true);
        await readingPage.keyboard.press('Space');
        assert.equal(await payload.isVisible(), false);
      }
    }
  } finally {
    await readingPage.close();
  }

  const invalid = structuredClone(document);
  invalid.lexicalState.root.children[0].children[0].type =
    'unsupported-roundtrip-node';
  await open(JSON.stringify(invalid));
  await actions.getByText(/Unknown node type/).waitFor();
  assert.deepEqual(JSON.parse(await download('Save JSON')), document);
  const invalidCode = {...document, titleCode: [{start: 3, end: 10000}]};
  await open(JSON.stringify(invalidCode));
  await actions.getByText(/Expected ordered, separated code ranges/).waitFor();
  assert.equal(await editorTitle.locator('code').textContent(), '<title>');
  const unsupportedTable = structuredClone(document);
  collect(unsupportedTable.lexicalState.root, 'table')[0].frozenColumnCount = 1;
  await open(JSON.stringify(unsupportedTable));
  await actions.getByText(/Publication blocked.*Frozen columns/).waitFor();
  assert.deepEqual(JSON.parse(await download('Save JSON')), unsupportedTable);
  let blockedDownload = false;
  page.once('download', () => {
    blockedDownload = true;
  });
  await actions.getByRole('button', {name: 'Export HTML'}).click();
  await actions.getByText(/Frozen columns are deferred/).waitFor();
  assert.equal(blockedDownload, false);
  assert.deepEqual(pageErrors, []);
  console.log(
    'Playground roundtrip passed: toolbar edits, canonical JSON reload, identical publication HTML, and invalid import preservation.',
  );
} finally {
  await browser.close();
}
