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

  // Game discovery: instant search + category filtering
  const headerSearch = document.getElementById('mvHeaderSearch');
  const discoverSearch = document.getElementById('mvDiscoverSearch');
  const clearBtns = Array.from(document.querySelectorAll('[data-mv-clear-search]'));
  const filterBtns = Array.from(document.querySelectorAll('[data-mv-filter]'));
  const viewAllBtn = document.getElementById('mvViewAllBtn');
  const resetEmptyBtn = document.getElementById('mvResetSearch');
  const emptyState = document.getElementById('mvEmptyResults');
  const countEl = document.getElementById('mvResultsCount');
  const categorySections = Array.from(document.querySelectorAll('.mv-category-block[data-category]'));
  const gameItems = Array.from(document.querySelectorAll('.mv-category-block .mv-game-item[data-game-slug]'));

  // On the homepage, show category menus first and reveal games only after selection.
  if (document.body.dataset.page === 'home') {
    categorySections.forEach((section) => {
      const heading = section.querySelector('.mv-category-head');
      const gameList = section.querySelector('.mv-game-grid-v2');
      if (!heading || !gameList) return;
      heading.setAttribute('role', 'button');
      heading.setAttribute('tabindex', '0');
      heading.setAttribute('aria-expanded', 'false');
      gameList.hidden = true;

      const toggleCategory = () => {
        const willOpen = !section.classList.contains('is-expanded');
        categorySections.forEach((other) => {
          other.classList.remove('is-expanded');
          const otherHeading = other.querySelector('.mv-category-head');
          const otherList = other.querySelector('.mv-game-grid-v2');
          if (otherHeading) otherHeading.setAttribute('aria-expanded', 'false');
          if (otherList) otherList.hidden = true;
        });
        if (willOpen) {
          section.classList.add('is-expanded');
          heading.setAttribute('aria-expanded', 'true');
          gameList.hidden = false;
        }
      };

      heading.addEventListener('click', toggleCategory);
      heading.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleCategory();
        }
      });
    });
  }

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

    categorySections.forEach((section) => {
      const sectionCat = section.dataset.category;
      const items = Array.from(section.querySelectorAll('.mv-game-item[data-game-slug]'));
      let visibleInSection = 0;

      items.forEach((item) => {
        const catMatch = activeCategory === 'all' || sectionCat === activeCategory;
        const haystack = normalize(item.dataset.searchText || item.textContent);
        const textMatch = !q || haystack.includes(q);
        const show = catMatch && textMatch;
        item.hidden = !show;
        if (show) {
          visibleInSection += 1;
          visibleTotal += 1;
        }
      });

      const sectionCount = section.querySelector('[data-mv-cat-count]');
      if (sectionCount) sectionCount.textContent = String(visibleInSection);
      section.hidden = visibleInSection === 0;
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
        const target = document.getElementById('discover') || document.getElementById('games');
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

  const resetAll = () => {
    activeCategory = 'all';
    syncInputs('', null);
  };

  if (viewAllBtn) viewAllBtn.addEventListener('click', resetAll);
  if (resetEmptyBtn) resetEmptyBtn.addEventListener('click', resetAll);

  // Support category anchor links (#math-games, #other-games) when filtered
  document.querySelectorAll('a[href="#math-games"], a[href="#other-games"], a[href="#games"]').forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href');
      if (href === '#math-games' && activeCategory === 'other') {
        activeCategory = 'all';
        applyFilters();
      } else if (href === '#other-games' && activeCategory === 'math') {
        activeCategory = 'all';
        applyFilters();
      }
    });
  });

  applyFilters();
})();
