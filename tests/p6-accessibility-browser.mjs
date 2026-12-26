import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {renderArticle} from '../packages/render/dist/index.js';

const require = createRequire(import.meta.url);
const origin = process.env.TUFTE_PLAYGROUND_URL ?? 'http://127.0.0.1:5173/';
const editorURL = new URL(origin);
editorURL.searchParams.set('showTreeView', 'false');
const evidence = process.env.TUFTE_A11Y_EVIDENCE;
if (evidence) await mkdir(evidence, {recursive: true});
const fixture = JSON.parse(await readFile(new URL('../fixtures/tufte/server-document.json', import.meta.url), 'utf8'));
const published = renderArticle(fixture);
assert.equal(published.ok, true);
const css = (await Promise.all(['../fixtures/tufte/upstream/tufte.css', '../packages/render/styles.css'].map(
  path => readFile(new URL(path, import.meta.url), 'utf8'),
))).join('\n');
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {});

function contrastColorPair([foreground, background]) {
  const values = [foreground, background].map(color => {
    assert.match(color, /^rgb\(\d+, \d+, \d+\)$/, 'Expected an opaque computed color');
    const linear = color.match(/\d+/g).map(channel => Number(channel) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  });
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

try {
  const page = await browser.newPage({viewport: {width: 375, height: 850}});
  const capture = async name => {
    if (evidence) await page.screenshot({path: join(evidence, name + '.png')});
  };
  const captureTabOrder = async (target, maximumTabs) => {
    for (let tab = 0; tab < maximumTabs; tab++) {
      await page.keyboard.press('Tab');
      if (await target.evaluate(node => node === document.activeElement)) return;
    }
    assert.fail('Control was unreachable in the tab order');
  };
  const scan = async (label, context) => {
    await page.addScriptTag({path: require.resolve('axe-core/axe.min.js')});
    const result = await page.evaluate(context => window.axe.run(context ?? document, {
      runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']},
    }), context);
    const failures = result.violations.map(rule => ({
      id: rule.id, targets: rule.nodes.map(node => node.target),
    }));
    const manualReview = [];
    for (const rule of result.incomplete) {
      if (rule.id !== 'color-contrast') {
        manualReview.push({id: rule.id, count: rule.nodes.length});
        continue;
      }
      const groups = await page.evaluate(targets => {
        const groups = new Map();
        for (const target of targets) {
          const element = target.length === 1 ? document.querySelector(target[0]) : null;
          if (!element) throw Error('Contrast target needs individual review: ' + target.join(' '));
          const foreground = getComputedStyle(element).color;
          let background;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.backgroundImage !== 'none' || style.opacity !== '1' ||
                style.mixBlendMode !== 'normal' || style.filter !== 'none') {
              throw Error('Contrast compositing needs individual review: ' + target[0]);
            }
            if (!background && style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
              background = style.backgroundColor;
            }
          }
          const key = [foreground, background].join('/');
          const group = groups.get(key) ?? {foreground, background, count: 0, example: target[0]};
          group.count++;
          groups.set(key, group);
        }
        return Array.from(groups.values());
      }, rule.nodes.map(node => node.target));
      for (const group of groups) {
        const contrast = contrastColorPair([group.foreground, group.background]);
        assert.ok(contrast >= 4.5, label + ' ' + group.example + ' contrast ' + contrast.toFixed(2));
        group.contrast = contrast.toFixed(2);
      }
      manualReview.push({id: rule.id, count: rule.nodes.length, groups});
    }
    console.log(JSON.stringify({label, violations: failures, manualReview}));
    return failures;
  };
  await page.goto(editorURL.href);
  const toolbar = page.getByRole('toolbar', {name: 'Editor toolbar'});
  await toolbar.waitFor();
  const dropdown = page.locator('.dropdown:has(> .tufte-menu-group)');
  const menu = toolbar.locator('button:enabled:visible[tabindex="0"]');
  await menu.waitFor();
  assert.equal(await menu.count(), 1);
  const findings = [];
  await captureTabOrder(menu, 40);
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme: scheme});
    findings.push(...await scan('Playground editing ' + scheme));
    const inlineCode = page.locator('.tufte-document .PlaygroundEditorTheme__textCode').first();
    const colors = await inlineCode.evaluate(node => {
      const style = getComputedStyle(node);
      return [style.color, style.backgroundColor];
    });
    const contrast = contrastColorPair(colors);
    console.log(JSON.stringify({scheme, inlineCodeContrast: contrast.toFixed(2)}));
    assert.ok(contrast >= 4.5, 'Inline code text contrast in ' + scheme);
    const labels = await toolbar.locator('.dropdown-button-text').allTextContents();
    assert.deepEqual(labels.slice(1), ['Insert', 'More']);
    for (const name of labels) {
      const trigger = toolbar.getByRole('button', {name, exact: true});
      const label = trigger.locator('.dropdown-button-text');
      assert.equal(await label.isVisible(), true, name + ' must have a visible label');
      assert.equal(await label.textContent(), name);
      await trigger.focus();
      const chevron = await trigger.locator('i.chevron-down').evaluate(node => {
        const style = getComputedStyle(node);
        const toolbar = node.closest('[role="toolbar"]');
        return {filter: style.filter, colors: [style.backgroundColor, getComputedStyle(toolbar).backgroundColor]};
      });
      assert.equal(chevron.filter, 'none', scheme + ' chevron must use the theme color directly');
      assert.ok(contrastColorPair(chevron.colors) >= 3, scheme + ' chevron contrast');
      await page.keyboard.press('Enter');
      await dropdown.waitFor();
      findings.push(...await scan(name + ' menu ' + scheme, '.dropdown:has(> .tufte-menu-group)'));
      if (name === 'Insert') {
        for (const preview of ['subtitle', 'h2', 'h3']) {
          const metrics = await dropdown.locator('[data-tufte-preview="' + preview + '"]').evaluate(node => {
            const style = getComputedStyle(node);
            return {font: parseFloat(style.fontSize), line: parseFloat(style.lineHeight)};
          });
          assert.ok(metrics.line >= metrics.font, preview + ' preview must have room to wrap');
        }
      }
      const items = dropdown.locator('button:enabled');
      assert.equal(await items.first().evaluate(node => node === document.activeElement), true);
      await capture(scheme + '-' + name.toLowerCase().replaceAll(/[^a-z]+/g, '-'));
      await page.keyboard.press('ArrowDown');
      assert.equal(await items.nth(1).evaluate(node => node === document.activeElement), true);
      await page.keyboard.press('ArrowUp');
      assert.equal(await items.first().evaluate(node => node === document.activeElement), true);
      await page.keyboard.press('Escape');
      await dropdown.waitFor({state: 'hidden'});
      assert.equal(await trigger.evaluate(node => node === document.activeElement), true);
    }
  }

  const publicPath = new URL('/p6-a11y-public', origin).href;
  await page.route(new URL('/fixture.svg', origin).href, route => route.fulfill({
    path: new URL('../fixtures/tufte/upstream/img/rhino.png', import.meta.url).pathname,
    contentType: 'image/png',
  }));
  await page.route(publicPath, route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Accessible publication</title><style>' +
      css + '</style><main>' + published.html + '</main></html>',
  }));
  await page.goto(publicPath);
  const toggle = page.getByRole('checkbox', {name: 'Toggle sidenote'}).first();
  const note = page.locator('span.sidenote').first();
  await captureTabOrder(toggle, 10);
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme: scheme});
    await toggle.focus();
    assert.equal(await toggle.evaluate(node => node === document.activeElement), true);
    assert.equal(await toggle.evaluate(node => getComputedStyle(node.labels[0]).outlineStyle), 'solid');
    await page.keyboard.press('Space');
    assert.equal(await note.isVisible(), true);
    const contrast = contrastColorPair(await note.evaluate(node => [
      getComputedStyle(node).color, getComputedStyle(document.body).backgroundColor,
    ]));
    assert.ok(contrast >= 4.5, 'Expanded note text contrast in ' + scheme);
    console.log(JSON.stringify({scheme, noteTextContrast: contrast.toFixed(2)}));
    findings.push(...await scan('Publication expanded note ' + scheme));
    await capture(scheme + '-publication-note');
    await page.keyboard.press('Space');
    assert.equal(await note.isVisible(), false);
    assert.equal(await toggle.evaluate(node => node === document.activeElement), true);
    await page.keyboard.press('Tab');
    assert.equal(await toggle.evaluate(node => node === document.activeElement), false);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await toggle.evaluate(node => node === document.activeElement), true);
  }
  assert.deepEqual(findings, []);
} finally {
  await browser.close();
}
