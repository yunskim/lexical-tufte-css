import assert from 'node:assert/strict';
import {test} from 'node:test';
import {browserModuleBoundary} from '../scripts/browser-module-boundary.mjs';

function browserChunk(id) {
  const plugin = browserModuleBoundary();
  return plugin.generateBundle.call({error(message) { throw Error(message); }}, {}, {
    'browser.js': {type: 'chunk', fileName: 'browser.js', modules: {[id]: {}}, imports: [], dynamicImports: []},
  });
}

test('Browser build permits the recovery client and rejects filesystem and server dependencies', () => {
  assert.doesNotThrow(() => browserChunk('/workspace/packages/blog/dist/recoveryClient.js'));
  for (const id of ['node:fs/promises', '__vite-browser-external:fs', '/workspace/packages/adapter-fs/dist/storage.js',
    '/workspace/examples/blog/server.mjs', 'C:\\project\\packages\\blog\\dist\\sqlitePublicationAdapter.js']) {
    assert.throws(() => browserChunk(id), /Server-only dependency in browser chunk/);
  }
});
