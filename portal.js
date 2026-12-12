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

  // Header dropdown toggles (keyboard + touch friendly)
  const dropdowns = Array.from(document.querySelectorAll('.gp-dd'));
  const closeDropdowns = (except) => {
    dropdowns.forEach((dd) => {
      if (dd === except) return;
      dd.classList.remove('is-open');
      const btn = dd.querySelector('.gp-dd-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  };

  dropdowns.forEach((dd) => {
    const btn = dd.querySelector('.gp-dd-btn');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !dd.classList.contains('is-open');
      closeDropdowns(willOpen ? dd : null);
      dd.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.gp-dd')) closeDropdowns(null);
  });

  // Mobile navigation drawer
  const setDrawerOpen = (open) => {
    if (!menuBtn || !mobileNav) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    mobileNav.hidden = !open;
    mobileNav.classList.toggle('is-open', open);
  };

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      setDrawerOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) setDrawerOpen(false);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDropdowns(null);
      if (menuBtn && menuBtn.getAttribute('aria-expanded') === 'true') {
        setDrawerOpen(false);
        menuBtn.focus();
      }
    }
  });

  // Catalog, category tiles, dynamic Most Popular & New rows, search & filters
  const headerSearch = document.getElementById('mvHeaderSearch');
  const discoverSearch = document.getElementById('mvDiscoverSearch');
  const clearBtns = Array.from(document.querySelectorAll('[data-mv-clear-search]'));
  const filterButtons = Array.from(document.querySelectorAll('[data-mv-filter]'));
  const filterLinks = Array.from(document.querySelectorAll('[data-mv-filter-link]'));
  const resetEmptyBtn = document.getElementById('mvResetSearch');
  const emptyState = document.getElementById('mvEmptyResults');
  const countEl = document.getElementById('mvResultsCount');
  const catalogSection = document.getElementById('games');
  const catalogGrid = document.getElementById('allGamesGrid');
  const popularSection = document.getElementById('popular');
  const popularGrid = document.getElementById('gpPopularGrid');
  const newSection = document.getElementById('newGames');
  const newGrid = document.getElementById('gpNewGrid');

  const gameItems = catalogGrid
    ? Array.from(catalogGrid.querySelectorAll(':scope > li[data-game-slug]'))
    : [];

  if (!gameItems.length) return;

  const CATEGORY_KEYS = ['all', 'puzzle', 'racing', 'action', 'sports', 'arcade', 'strategy', 'new'];

  const newestItems = gameItems
    .filter((item) => (item.dataset.categories || '').split(/\s+/).includes('new'))
    .sort((a, b) => (Number(a.dataset.newRank) || 999) - (Number(b.dataset.newRank) || 999))
    .slice(0, 5);
  const newestSet = new Set(newestItems);
  gameItems.forEach((item) => { if (!newestSet.has(item)) item.querySelector('.gp-badge-new')?.remove(); });

  const getCats = (item) =>
    (item.dataset.categories || '')
      .split(/\s+/)
      .map((s) => s.trim().toLowerCase())
      .filter((key) => key !== 'new' || newestSet.has(item));

  // Count games per category and auto-hide empty categories (e.g. Racing, Sports)
  const counts = { all: gameItems.length };
  CATEGORY_KEYS.forEach((key) => {
    if (key === 'all') return;
    counts[key] = gameItems.filter((item) => getCats(item).includes(key)).length;
  });

  CATEGORY_KEYS.forEach((key) => {
    const count = counts[key] || 0;
    document.querySelectorAll(`[data-cat-count="${key}"]`).forEach((el) => {
      el.textContent = String(count);
    });
    if (key !== 'all') {
      document.querySelectorAll(`[data-mv-filter="${key}"], [data-mv-filter-link="${key}"]`).forEach((el) => {
        el.hidden = count === 0;
      });
    }
  });

  // Populate Most Popular Games (top 10 by data-popular)
  if (popularSection && popularGrid) {
    const popularItems = gameItems
      .filter((item) => Number(item.dataset.popular) > 0)
      .sort((a, b) => Number(a.dataset.popular) - Number(b.dataset.popular))
      .slice(0, 10);

    if (popularItems.length) {
      popularGrid.innerHTML = '';
      popularItems.forEach((src) => {
        const clone = src.cloneNode(true);
        clone.hidden = false;
        clone.querySelectorAll('img[loading="lazy"]').forEach((img) => {
          img.removeAttribute('loading');
        });
        popularGrid.appendChild(clone);
      });
      popularSection.hidden = false;
    }
  }

  // Populate New Games (top 5 by data-new-rank within 'new')
  if (newSection && newGrid) {
    const newItems = newestItems;

    if (newItems.length) {
      newGrid.innerHTML = '';
      newItems.forEach((src) => {
        const clone = src.cloneNode(true);
        clone.hidden = false;
        newGrid.appendChild(clone);
      });
      newSection.hidden = false;
    }
  }

  let activeCategory = 'all';
  let query = '';
  const totalCount = gameItems.length;

  const normalize = (str) =>
    (str || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const updateUrlCategory = (cat) => {
    try {
      const url = new URL(location.href);
      if (cat === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', cat);
      }
      const searchStr = url.searchParams.toString();
      const nextUrl = url.pathname + (searchStr ? '?' + searchStr : '') + '#games';
      history.replaceState(null, '', nextUrl);
    } catch (_) {}
  };

  const applyFilters = () => {
    const q = normalize(query);
    let visibleTotal = 0;

    gameItems.forEach((item) => {
      const cats = getCats(item);
      const catMatch = activeCategory === 'all' || cats.includes(activeCategory);
      const haystack = normalize((item.dataset.searchText || '') + ' ' + item.textContent);
      const textMatch = !q || haystack.includes(q);
      const show = catMatch && textMatch;
      item.hidden = !show;
      if (show) visibleTotal += 1;
    });

    if (emptyState) {
      emptyState.hidden = visibleTotal > 0;
      const message = emptyState.querySelector('p');
      if (message) message.textContent = `Prueba otra búsqueda o cambia de categoría para ver los ${totalCount} juegos disponibles.`;
    }
    if (countEl) {
      const tpl = countEl.dataset.template || '{shown} / {total}';
      countEl.textContent = tpl
        .replace('{shown}', String(visibleTotal))
        .replace('{total}', String(totalCount));
    }

    filterButtons.forEach((btn) => {
      const isCurrent = btn.dataset.mvFilter === activeCategory;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', String(isCurrent));
    });

    clearBtns.forEach((btn) => {
      btn.hidden = !query;
    });
  };

  const selectCategory = (cat, shouldScroll, updateUrl) => {
    const valid = CATEGORY_KEYS.includes(cat) && (cat === 'all' || counts[cat] > 0);
    activeCategory = valid ? cat : 'all';
    applyFilters();
    if (updateUrl) updateUrlCategory(activeCategory);
    if (shouldScroll && catalogSection) {
      catalogSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
        if (catalogSection) catalogSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.mvFilter || 'all';
      const insideCatalog = catalogSection && catalogSection.contains(btn);
      selectCategory(cat, !insideCatalog, true);
    });
  });

  filterLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const cat = link.dataset.mvFilterLink || 'all';
      closeDropdowns(null);
      setDrawerOpen(false);
      selectCategory(cat, true, true);
    });
  });

  if (resetEmptyBtn) {
    resetEmptyBtn.addEventListener('click', () => {
      activeCategory = 'all';
      syncInputs('', null);
      updateUrlCategory('all');
    });
  }

  // Restore ?category= from URL if present & non-empty
  try {
    const initialCat = new URLSearchParams(location.search).get('category') || 'all';
    selectCategory(initialCat, false, false);
  } catch (_) {
    applyFilters();
  }
})();
