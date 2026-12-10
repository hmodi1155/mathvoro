(() => {
  'use strict';
  const themeSource = document.currentScript && document.currentScript.src;
  if (themeSource && !document.querySelector('script[data-mv-theme]')) {
    const themeLoader = document.createElement('script');
    themeLoader.src = new URL('theme.js', themeSource).href;
    themeLoader.dataset.mvTheme = '1';
    document.head.appendChild(themeLoader);
  }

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

  const codes = ['en', 'es'];
  const pathFor = { en: '', es: 'es' };
  const select = document.getElementById('languageSelect');
  if (!select) return;
  const segments = location.pathname.split('/').filter(Boolean);
  const first = segments[0] || '';
  const currentCode = first === 'es' ? 'es' : 'en';
  select.value = currentCode;
  select.addEventListener('change', () => {
    const next = select.value;
    if (!codes.includes(next)) return;
    const parts = location.pathname.split('/').filter(Boolean);
    const repoIndex = parts.indexOf('mathvoro');
    const base = repoIndex >= 0 ? parts.slice(0, repoIndex + 1) : [];
    let page = repoIndex >= 0 ? parts.slice(repoIndex + 1) : parts.slice();
    if (page[0] === 'es' || page[0] === 'en') page.shift();
    const isDirectory = location.pathname.endsWith('/') || page.length === 0;
    const url = new URL(location.href);
    const folder = pathFor[next] || '';
    const joined = [...base, ...(folder ? [folder] : []), ...page].join('/');
    url.pathname = '/' + joined + (isDirectory && joined ? '/' : '');
    location.assign(url.href);
  });
})();
