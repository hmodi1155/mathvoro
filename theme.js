(() => {
  'use strict';
  const KEY = 'mathvoro-theme';
  const labels = {
    ar: { light: 'تفعيل الوضع النهاري', dark: 'تفعيل الوضع الليلي' },
    en: { light: 'Switch to light mode', dark: 'Switch to dark mode' },
    es: { light: 'Activar modo claro', dark: 'Activar modo oscuro' },
    fr: { light: 'Activer le mode clair', dark: 'Activer le mode sombre' },
    de: { light: 'Hellen Modus aktivieren', dark: 'Dunkelmodus aktivieren' },
    'pt-BR': { light: 'Ativar modo claro', dark: 'Ativar modo escuro' },
    tr: { light: 'Açık modu aç', dark: 'Koyu modu aç' },
    hi: { light: 'लाइट मोड चालू करें', dark: 'डार्क मोड चालू करें' },
    id: { light: 'Aktifkan mode terang', dark: 'Aktifkan mode gelap' },
    ja: { light: 'ライトモードに切り替え', dark: 'ダークモードに切り替え' },
    ko: { light: '라이트 모드로 전환', dark: '다크 모드로 전환' },
    'zh-CN': { light: '切换到浅色模式', dark: '切换到深色模式' }
  };
  let theme = 'light';
  try {
    const saved = localStorage.getItem(KEY);
    theme = saved === 'light' || saved === 'dark' ? saved :
      (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  } catch (_) {}
  const apply = () => {
    document.documentElement.setAttribute('data-theme', theme);
    const button = document.getElementById('mathvoroThemeToggle');
    if (!button) return;
    const locale = document.documentElement.lang || 'en';
    const copy = labels[locale] || labels.en;
    button.textContent = theme === 'dark' ? '☀️' : '🌙';
    button.setAttribute('aria-label', theme === 'dark' ? copy.light : copy.dark);
    button.title = theme === 'dark' ? copy.light : copy.dark;
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  };
  apply();
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('theme.css?v=1', document.currentScript ? document.currentScript.src : location.href).href;
  document.head.appendChild(style);
  const mount = () => {
    if (document.getElementById('mathvoroThemeToggle')) return;
    const header = document.querySelector('.site-header, .game-site-header, header');
    if (!header) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'mathvoroThemeToggle';
    button.className = 'theme-toggle';
    button.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, theme); } catch (_) {}
      apply();
    });
    const language = header.querySelector('.language-select, #languageSelect, select.lang-btn');
    if (language && language.parentElement === header) language.insertAdjacentElement('afterend', button);
    else header.appendChild(button);
    apply();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  window.addEventListener('storage', event => {
    if (event.key === KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
      theme = event.newValue;
      apply();
    }
  });
})();