import {createRequire} from 'node:module';

const require = createRequire(
  new URL('./.cache/sources/lexical-0.52.0/package.json', import.meta.url),
);
const playwright = require('playwright');

export const engine = process.env.TUFTE_PLAYGROUND_BROWSER ?? 'webkit';

export function launchPlaygroundBrowser() {
  if (!['webkit', 'chromium', 'firefox'].includes(engine))
    throw new Error('Unknown Playground browser: ' + engine);
  return playwright[engine].launch({
    executablePath: process.env.TUFTE_BROWSER_EXECUTABLE,
    timeout: 15000,
    headless: process.env.TUFTE_BROWSER_HEADED !== '1',
  });
}
