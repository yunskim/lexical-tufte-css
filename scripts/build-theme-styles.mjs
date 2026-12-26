import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';

import {
  upstreamAssetManifest, upstreamAssetRoot, verifyUpstreamAsset,
} from './upstream-visual-assets.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('packages/theme/dist/', root);
const upstream = readFileSync(new URL('tufte.css', upstreamAssetRoot), 'utf8');
const publication = readFileSync(new URL('packages/render/styles.css', root), 'utf8');
const inventory = JSON.parse(readFileSync(new URL('fixtures/tufte/inventory.json', root), 'utf8'));
assert.equal(createHash('sha256').update(upstream).digest('hex'), inventory.sha256,
  'Review the pinned CSS and scope transformation together before rebuilding.');
const host = '.tufte-embedded';
const article = host + ' > .tufte-article';
const mediaWidth = /@media\s*\(\s*((?:min|max)-width\s*:\s*\d+px)\s*\)/g;
const containerWidths = css => css.replace(mediaWidth, '@container tufte-embedded ($1)');
const embeddedUnits = value => value.replace(/(-?\d*\.?\d+)rem\b/g,
  (_, amount) => 'calc(var(--tufte-embedded-unit, 15px) * ' + amount + ')');

// This transformation is for the verified fixture above. Its rules contain
// no selectors with nested comma lists or declaration blocks within strings.
function scopeUpstream(css, prefix = '') {
  let result = '';
  let position = 0;
  for (;;) {
    const opening = css.indexOf('{', position);
    if (opening < 0) {
      assert.equal(css.slice(position).trim(), '');
      return result;
    }
    const selector = css.slice(position, opening).trim();
    let end = opening + 1, depth = 1;
    while (end < css.length && depth) {
      const token = css[end++];
      if (token === '{') depth++;
      if (token === '}') depth--;
    }
    assert.equal(depth, 0, 'Unclosed pinned CSS group: ' + selector);
    const body = css.slice(opening + 1, end - 1);
    position = end;
    if (selector.startsWith('@media ')) {
      result += prefix + containerWidths(selector) + ' {\n' + scopeUpstream(body, prefix + '  ') + prefix + '}\n';
    } else if (selector === '@font-face' || selector === 'html') {
      continue;
    } else {
      assert.ok(!selector.startsWith('@'), 'Unreviewed pinned at-rule ' + selector);
      assert.ok(!selector.includes('(') || selector.split(',').every(item => item.split('(').length === item.split(')').length));
      const scoped = selector.split(',').map(item => {
        const rule = item.trim();
        return rule === 'body' || rule === 'article' ? article : article + ' ' + rule;
      }).join(', ');
      result += prefix + scoped + ' {' + embeddedUnits(body) + '}\n';
    }
  }
}

const stripped = upstream.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@charset[^;]+;/g, '');
const faces = [...upstream.matchAll(/@font-face\s*\{[^}]*\}/g)].map(([face]) => {
  const woff = face.match(/url\("[^"]+\.woff"\) format\("woff"\)/);
  assert.ok(woff, 'Pinned ET Book face must have a verified WOFF source.');
  return face.replace(/\s*src:[^;]+;/g, '').replace(
    /(font-family:[^;]+;)/, '$1\n    src: ' + woff[0] + ';');
});
assert.equal(faces.length, upstreamAssetManifest.fonts.length);
const fontSource = new URL('packages/render/fonts/', root);
const koreanManifest = JSON.parse(readFileSync(new URL('manifest.json', fontSource), 'utf8'));
const koreanCSS = readFileSync(new URL('fonts.css', fontSource), 'utf8');
const koreanFaces = [...koreanCSS.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(match => match[1]);
assert.equal(koreanFaces.length, 8);
assert.deepEqual(koreanManifest.families.map(record => record.family), ['Lexical Tufte Han Serif', 'Lexical Tufte Han Sans']);
for (const family of koreanManifest.families) {
  const coverage = new Set();
  for (const chunk of family.chunks) {
    assert.match(chunk.file, /^(?:sans|serif)-(?:hangul|hangul-extra|hanja|punctuation)\.woff2$/);
    const data = readFileSync(new URL(chunk.file, fontSource));
    assert.equal(data.length, chunk.bytes);
    assert.equal(createHash('sha256').update(data).digest('hex'), chunk.sha256);
    const matching = koreanFaces.filter(face => face.includes('url("./' + chunk.file + '")'));
    assert.equal(matching.length, 1);
    assert.ok(matching[0].includes('font-family: "' + family.family + '"'));
    assert.match(matching[0], /font-display:\s*swap/);
    const unicode = matching[0].match(/unicode-range:\s*([^;]+);/);
    assert.ok(unicode);
    let count = 0;
    for (const interval of unicode[1].split(',')) {
      const endpoints = interval.trim().match(/^U\+([A-F0-9]+)(?:-([A-F0-9]+))?$/i);
      assert.ok(endpoints);
      const first = parseInt(endpoints[1], 16), last = parseInt(endpoints[2] ?? endpoints[1], 16);
      assert.ok(first > 127 && last >= first && last <= 0x10ffff);
      for (let point = first; point <= last; point++) {
        assert.ok(!coverage.has(point), 'Overlapping subset at U+' + point.toString(16));
        coverage.add(point);
        count++;
      }
    }
    assert.equal(count, chunk.glyphs, chunk.file);
  }
  for (let point = 0xac00; point <= 0xd7a3; point++) assert.ok(coverage.has(point));
}
const barePublication = publication.replace('@import url("./fonts/fonts.css");', '');

mkdirSync(output, {recursive: true});
writeFileSync(new URL('upstream.css', output), upstream);
writeFileSync(new URL('publication.css', output), publication);
const bookFontCSS = faces.join('\n\n') + '\n';
writeFileSync(new URL('et-book.css', output), bookFontCSS);
writeFileSync(new URL('editor-et-book.css', output), bookFontCSS
  .replaceAll('"et-book"', '"ET Book"')
  .replaceAll('"et-book-roman-old-style"', '"ET Book Old Style"'));
writeFileSync(new URL('full-page.css', output), '@import url("./upstream.css");\n@import url("./publication.css");\n' +
  readFileSync(new URL('packages/theme/blog.css', root), 'utf8'));
writeFileSync(new URL('embedded.css', output),
  '@import url("./et-book.css");\n@import url("./fonts/fonts.css");\n\n' +
  host + ' { container: tufte-embedded / inline-size; }\n' +
  article + ' { box-sizing: content-box; font-size: var(--tufte-embedded-unit, 15px); }\n' +
  scopeUpstream(stripped) + '\n' +
  embeddedUnits(containerWidths(barePublication.replaceAll('.tufte-article', article))));
cpSync(fontSource, new URL('fonts/', output), {recursive: true});
cpSync(new URL('packages/theme/editor.css', root), new URL('editor.css', output));
for (const font of upstreamAssetManifest.fonts) {
  try {
    const bytes = readFileSync(new URL(font.path, upstreamAssetRoot));
    verifyUpstreamAsset(font, bytes);
    const destination = new URL(font.path, output);
    mkdirSync(new URL('./', destination), {recursive: true});
    writeFileSync(destination, bytes);
  } catch (error) {
    if (error?.code !== 'ENOENT' || process.argv.includes('--require-et-book')) throw error;
    // The offline workspace build can proceed before the pinned fixtures are synced.
  }
}
