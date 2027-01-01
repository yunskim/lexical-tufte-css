/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import babel from '@rollup/plugin-babel';
import react from '@vitejs/plugin-react';
import {readFileSync} from 'node:fs';
import {resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {defineConfig, searchForWorkspaceRoot, type PluginOption, type UserConfig} from 'vite';

import transformErrorMessages from '../../scripts/error-codes/transform-error-messages.mjs';
import viteModuleResolution from '../../scripts/vite/viteModuleResolution.ts';
import viteMonorepoResolutionPlugin from '../../scripts/vite/lexicalMonorepoPlugin.ts';
import viteCopyEsm from './viteCopyEsm.ts';
import {viteTufteAssetStore} from './viteTufteAssetStore.ts';
import viteCopyExcalidrawAssets from './viteCopyExcalidrawAssets.ts';

// react() returns Plugin[]; widening it to PluginOption[] here lets the plugins
// array below infer as PluginOption[] (every other entry is a Plugin, which is
// a PluginOption) without annotating the whole array. That matters because
// comparing the inferred plugin union against vite's recursively-defined
// PluginOption type overflows with "Excessive stack depth" on newer vite type
// definitions; widening the one array-valued entry keeps the check shallow.
const reactPlugins: PluginOption[] = react();
const sourceDir = process.env.TUFTE_PLAYGROUND_SOURCE_DIR;
const tufteRoot = sourceDir
  ? pathToFileURL(resolve(sourceDir) + sep)
  : new URL('../../../lexical-tufte-css/', import.meta.url);
const tufte = (path: string) => fileURLToPath(new URL(path, tufteRoot));

// https://vitejs.dev/config/
export default defineConfig(
  ({mode}): UserConfig => ({
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: [
        {find: /^@lexical-tufte\/editor-react\/styles\.css$/, replacement: tufte('packages/editor-react/src/styles.css')},
        {find: /^@lexical-tufte\/editor-react$/, replacement: tufte('packages/editor-react/src/index.ts')},
        {find: /^@lexical-tufte\/lexical$/, replacement: tufte('packages/lexical/src/index.ts')},
        {find: /^@lexical-tufte\/document$/, replacement: tufte('packages/document/src/index.ts')},
        {find: /^@lexical-tufte\/document\/html-document$/, replacement: tufte('packages/document/src/htmlTufteDocument.ts')},
        {find: /^@lexical-tufte\/document\/html-media-fragment$/, replacement: tufte('packages/document/src/htmlMediaFragment.ts')},
        {find: /^tufte-korean-font-css(?=\?|$)/, replacement: tufte('packages/render/fonts/fonts.css')},
        {find: /^tufte-publication-css(?=\?|$)/, replacement: tufte('packages/render/styles.css')},
        {find: /^tufte-upstream-css(?=\?|$)/, replacement: tufte('fixtures/tufte/upstream/tufte.css')},
        {find: /^@lexical-tufte\/render$/, replacement: tufte('packages/render/src/index.ts')},
        {find: /^@lexical-tufte\/editor-ports$/, replacement: tufte('packages/editor-ports/src/index.ts')},
      ],
    },
    server: {
      fs: {
        allow: [searchForWorkspaceRoot(process.cwd()), fileURLToPath(tufteRoot)],
      },
    },
    build: {
      outDir: 'build',
      rollupOptions: {
        input: {
          main: new URL('./index.html', import.meta.url).pathname,
          split: new URL('./split/index.html', import.meta.url).pathname,
        },
      },
      target: 'es2022',
      ...(mode === 'production'
        ? {
            minify: 'terser',
            terserOptions: {
              compress: {
                toplevel: true,
              },
              keep_classnames: true,
            },
          }
        : {minify: false}),
    },
    plugins: [
      {name:'public-playground-example',enforce:'pre',
       load(id){
         if(process.env.TUFTE_BLOG_WRITER==='1'&&id.endsWith('/plugins/tufte-sample.json')){
           const source=JSON.parse(readFileSync(tufte('fixtures/tufte/upstream/assets-manifest.json'),'utf8'));
           const base='https://raw.githubusercontent.com/'+source.sourceRepository+'/'+source.pinnedCommit+'/img/';
           return readFileSync(id,'utf8').replaceAll('/tufte-sample/img/',base);
         }
       }},
      ...(process.env.TUFTE_BLOG_WRITER==='1'
        ? [{name:'blog-writer-source',config:()=>({
            define:{__DEV__:false,'process.env.IS_PREACT':'false','process.env.LEXICAL_VERSION':JSON.stringify('0.52.0')},
            resolve:{alias:viteModuleResolution('source',false)},
          })},...viteMonorepoResolutionPlugin().slice(1)]
        : viteMonorepoResolutionPlugin()),
      viteTufteAssetStore(tufte('playground/.cache/uploads-v1')),
      babel({
        babelHelpers: 'bundled',
        babelrc: false,
        configFile: false,
        exclude: '**/node_modules/**',
        extensions: ['jsx', 'js', 'ts', 'tsx', 'mjs'],
        plugins: [
          '@babel/plugin-transform-flow-strip-types',
          ...(mode !== 'production'
            ? [
                [
                  transformErrorMessages,
                  {
                    noMinify: true,
                  },
                ],
              ]
            : []),
        ],
        presets: [['@babel/preset-react', {runtime: 'automatic'}]],
      }),
      ...reactPlugins,
      ...viteCopyExcalidrawAssets(),
      viteCopyEsm(),
    ],
  }),
);
