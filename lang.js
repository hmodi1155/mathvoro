(() => {
  'use strict';
  // MathVoro Google Analytics 4
  if (!window.__mathvoroAnalyticsLoaded) {
    window.__mathvoroAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-RD1XVSEEF1');
    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=G-RD1XVSEEF1';
    document.head.appendChild(gaScript);
  }

  const langs = ['en', 'es', 'fr', 'de', 'pt', 'tr', 'hi', 'id', 'ja'];
  const select = document.getElementById('languageSelect');
  if (!select) return;

  const current = document.documentElement.lang;
  if (current && (current === 'ar' || langs.includes(current))) select.value = current;

  select.addEventListener('change', () => {
    const next = select.value;
    if (next !== 'ar' && !langs.includes(next)) return;
    const parts = location.pathname.split('/').filter(Boolean);
    const repoIndex = parts.indexOf('mathvoro');
    const base = repoIndex >= 0 ? parts.slice(0, repoIndex + 1) : [];
    const page = repoIndex >= 0 ? parts.slice(repoIndex + 1) : parts.slice();
    if (langs.includes(page[0])) page.shift();
    const isDirectory = location.pathname.endsWith('/') || page.length === 0;
    const url = new URL(location.href);
    const destination = [...base, ...(next === 'ar' ? [] : [next]), ...page];
    url.pathname = '/' + destination.join('/') + (isDirectory ? '/' : '');
    location.assign(url.href);
  });
})();
