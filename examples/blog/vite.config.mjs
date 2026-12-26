import {defineConfig} from 'vite';
import {browserModuleBoundary} from '../../scripts/browser-module-boundary.mjs';

export default defineConfig({
  base: '/admin/',
  plugins: [browserModuleBoundary()],
  resolve: {dedupe: ['react', 'react-dom']},
});
