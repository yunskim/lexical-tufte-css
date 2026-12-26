import {defineConfig} from 'vite';
import {browserModuleBoundary} from '../../scripts/browser-module-boundary.mjs';

export default defineConfig({plugins:[browserModuleBoundary()]});
