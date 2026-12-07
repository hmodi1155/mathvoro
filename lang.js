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
  const codes = ['ar','en','es','fr','pt-BR','de','hi','ja','tr','id','ko','zh-CN'];
  const pathFor = {'ar':'','pt-BR':'pt'};
  const codeFor = Object.fromEntries(Object.entries(pathFor).map(([code,path])=>[path,code]));
  const pathCode = code => pathFor[code] ?? code;
  const select = document.getElementById('languageSelect');
  if (!select) return;
  const segments = location.pathname.split('/').filter(Boolean);
  const first = segments[0] || '';
  const currentCode = codeFor[first] || first;
  if (codes.includes(currentCode)) select.value = currentCode;
  select.addEventListener('change', () => {
    const next = select.value;
    if (!codes.includes(next)) return;
    const parts = location.pathname.split('/').filter(Boolean);
    const repoIndex = parts.indexOf('mathvoro');
    const base = repoIndex >= 0 ? parts.slice(0, repoIndex + 1) : [];
    let page = repoIndex >= 0 ? parts.slice(repoIndex + 1) : parts.slice();
    const existing = page[0] || '';
    if (codes.includes(codeFor[existing] || existing)) page.shift();
    const isDirectory = location.pathname.endsWith('/') || page.length === 0;
    const url = new URL(location.href);
    const folder = pathCode(next);
    url.pathname = '/' + [...base, ...(folder ? [folder] : []), ...page].join('/') + (isDirectory ? '/' : '');
    location.assign(url.href);
  });
})();
