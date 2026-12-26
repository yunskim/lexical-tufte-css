/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import './index.css';

import * as React from 'react';
import {createRoot} from 'react-dom/client';

import App from './App';
import setupEnv from './setupEnv';

if (setupEnv.emptyEditor) {
  // Vite needs a reference to retain the setupEnv side effects.
}

function showErrorOverlay(reason: unknown): void {
  const Overlay = customElements.get('vite-error-overlay');
  if (!Overlay) {
    return;
  }
  const error = reason instanceof Error ? reason : new Error(String(reason));
  const overlay = new Overlay({message: error.message, stack: error.stack ?? ''});
  document.body?.appendChild(overlay);
}

window.addEventListener('error', event => {
  // The browser reports deferred ResizeObserver delivery without a thrown error.
  if (!event.error && event.message === 'ResizeObserver loop completed with undelivered notifications.') {
    return;
  }
  showErrorOverlay(event.error ?? event.message);
});
window.addEventListener('unhandledrejection', event => showErrorOverlay(event.reason));

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
