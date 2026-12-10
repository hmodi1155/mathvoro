(() => {
  'use strict';

  const header = document.querySelector('.site-header');
  const menuBtn = document.getElementById('mvMenuToggle');
  const mobileNav = document.getElementById('mvMobileNav');

  // Sticky header elevation on scroll
  const syncScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  syncScroll();
  window.addEventListener('scroll', syncScroll, { passive: true });

  // Mobile navigation drawer
  if (menuBtn && mobileNav) {
    const setOpen = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      mobileNav.hidden = !open;
      mobileNav.classList.toggle('is-open', open);
    };
    menuBtn.addEventListener('click', () => {
      setOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        menuBtn.focus();
      }
    });
  }

  // Unified All Games Grid: instant search + category tabs (all, math, logic-strategy, arcade-adventure)
  const headerSearch = document.getElementById('mvHeaderSearch');
  const discoverSearch = document.getElementById('mvDiscoverSearch');
  const clearBtns = Array.from(document.querySelectorAll('[data-mv-clear-search]'));
  const filterBtns = Array.from(document.querySelectorAll('[data-mv-filter]'));
  const resetEmptyBtn = document.getElementById('mvResetSearch');
  const emptyState = document.getElementById('mvEmptyResults');
  const countEl = document.getElementById('mvResultsCount');
  const gameItems = Array.from(document.querySelectorAll('#allGamesGrid .mv-game-item[data-game-slug]'));

  if (!gameItems.length) return;

  let activeCategory = 'all';
  let query = '';
  const totalCount = gameItems.length;

  const normalize = (str) =>
    (str || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const applyFilters = () => {
    const q = normalize(query);
    let visibleTotal = 0;

    gameItems.forEach((item) => {
      const itemCat = item.dataset.category || 'math';
      const catMatch = activeCategory === 'all' || itemCat === activeCategory;
      const haystack = normalize(item.dataset.searchText || item.textContent);
      const textMatch = !q || haystack.includes(q);
      const show = catMatch && textMatch;
      item.hidden = !show;
      if (show) visibleTotal += 1;
    });

    if (emptyState) emptyState.hidden = visibleTotal > 0;
    if (countEl) {
      const tpl = countEl.dataset.template || '{shown} / {total}';
      countEl.textContent = tpl
        .replace('{shown}', String(visibleTotal))
        .replace('{total}', String(totalCount));
    }

    filterBtns.forEach((btn) => {
      const isCurrent = btn.dataset.mvFilter === activeCategory;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', String(isCurrent));
    });

    clearBtns.forEach((btn) => {
      btn.hidden = !query;
    });
  };

  const syncInputs = (value, source) => {
    query = value;
    if (headerSearch && source !== headerSearch) headerSearch.value = value;
    if (discoverSearch && source !== discoverSearch) discoverSearch.value = value;
    applyFilters();
  };

  const wireSearchInput = (input, scrollOnEnter) => {
    if (!input) return;
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape' && input.value) {
        syncInputs('', null);
      } else if (e.key === 'Enter' && scrollOnEnter) {
        e.preventDefault();
        const target = document.getElementById('games');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    input.addEventListener('input', () => {
      syncInputs(input.value, input);
    });
  };

  wireSearchInput(headerSearch, true);
  wireSearchInput(discoverSearch, false);

  clearBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      syncInputs('', null);
      if (discoverSearch) discoverSearch.focus();
    });
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.mvFilter || 'all';
      applyFilters();
    });
  });

  if (resetEmptyBtn) {
    resetEmptyBtn.addEventListener('click', () => {
      activeCategory = 'all';
      syncInputs('', null);
    });
  }

  applyFilters();
})();
