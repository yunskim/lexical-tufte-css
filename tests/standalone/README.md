# Test the standalone package

From a built workspace, run `bash scripts/build-blog-writer.sh` and then `node distribution/build-editor.mjs /path/to/new/package`. Run `npm pack` inside that output directory. Use a clean app directory outside the workspace for the remaining steps.

1. Copy index.html, main.jsx and check.tsx here into the app. Run `npm init -y` and install react, react-dom, @types/react, typescript, vite and the generated tgz.
2. Run `npx lexical-tufte-editor public`, then `npx tsc --noEmit --strict --jsx react-jsx --module esnext --moduleResolution bundler --target es2022 check.tsx`.
3. Run `npx vite build` and `npx vite preview --port 5342 --strictPort`.
4. From the repository run `APP_URL=http://localhost:5342/ node tests/standalone/browser.mjs`. Repeat with ENGINE=webkit. Set TUFTE_PLAYWRIGHT_MODULE when using another installed Playwright runtime.

The malformed input case intentionally raises a version error before restoring the document. Fast typing exercises asynchronous React updates. Verify both widths and ensure that a linked margin credit survives reload.
