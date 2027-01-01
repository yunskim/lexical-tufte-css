// Only the project's hosted demos report page views. Never read editor state.
(() => {
  const pages = new Map([
    ['/lexical-tufte-css/', 'Playground'],
    ['/lexical-tufte-css/tour/', 'Blog tour'],
  ]);
  const url = location.pathname.replace(/index\.html$/, '');
  if (location.origin !== 'https://yunskim.github.io' || !pages.has(url) ||
      top !== window || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;

  const preference = new URLSearchParams(location.search).get('analytics');
  try {
    const key = 'lexical-tufte.analyticsOff';
    if (preference === 'off') localStorage.setItem(key, '1');
    if (preference === 'on') localStorage.removeItem(key);
    if (localStorage.getItem(key)) return;
  } catch { /* Storage is optional. */ }
  if (preference === 'off') return;

  function count() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', count);
    const payload = {
      website: '8a9bc8b6-7ea0-458e-a954-40a0b7d50758',
      hostname: location.hostname, url, title: pages.get(url),
    };
    if (/^https?:\/\//.test(document.referrer)) {
      const ref = new URL(document.referrer);
      if (ref.origin !== location.origin) payload.referrer = ref.origin + '/';
    }
    fetch('https://tw-oracle.tailee70d7.ts.net:10000/api/send', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({type: 'event', payload}),
    }).catch(() => {});
  }
  document.addEventListener('visibilitychange', count);
  count();
})();
