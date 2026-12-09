(() => {
  'use strict';

  // Reading progress bar on article pages
  const progressBar = document.getElementById('magReadProgress');
  const articleEl = document.querySelector('.gaming-article');
  if (progressBar && articleEl) {
    const updateProgress = () => {
      const rect = articleEl.getBoundingClientRect();
      const total = Math.max(1, articleEl.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top));
      progressBar.style.transform = `scaleX(${passed / total})`;
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
  }

  // Active TOC highlight on article pages
  const tocLinks = Array.from(document.querySelectorAll('.article-toc a[href^="#"]'));
  if (tocLinks.length) {
    const targets = tocLinks
      .map((a) => ({ link: a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
      .filter((item) => item.el);
    if (targets.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            tocLinks.forEach((l) => l.classList.remove('is-active'));
            const match = targets.find((t) => t.el === entry.target);
            if (match) match.link.classList.add('is-active');
          });
        },
        { rootMargin: '-18% 0px -70% 0px' }
      );
      targets.forEach((t) => io.observe(t.el));
    }
  }

  // Magazine homepage instant search & category filter
  const searchInput = document.getElementById('magSearchInput');
  const clearBtn = document.getElementById('magSearchClear');
  const filterBtns = Array.from(document.querySelectorAll('[data-mag-filter]'));
  const cards = Array.from(document.querySelectorAll('.mag-searchable-card[data-mag-slug]'));
  const emptyState = document.getElementById('magEmptyState');
  const resetBtn = document.getElementById('magResetFilters');
  const countEl = document.getElementById('magResultsCount');

  if (!cards.length) return;

  let activeFilter = 'all';
  let query = '';
  const total = cards.length;

  const norm = (s) =>
    (s || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const apply = () => {
    const q = norm(query);
    let shown = 0;
    cards.forEach((card) => {
      const cats = (card.dataset.magCategories || '').split(',');
      const catOk = activeFilter === 'all' || cats.includes(activeFilter);
      const textOk = !q || norm(card.dataset.magSearch || card.textContent).includes(q);
      const visible = catOk && textOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    });
    if (emptyState) emptyState.hidden = shown > 0;
    if (clearBtn) clearBtn.hidden = !query;
    if (countEl) {
      const tpl = countEl.dataset.template || '{shown} / {total}';
      countEl.textContent = tpl.replace('{shown}', String(shown)).replace('{total}', String(total));
    }
    filterBtns.forEach((btn) => {
      const active = btn.dataset.magFilter === activeFilter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      query = searchInput.value;
      apply();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        query = '';
        apply();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      query = '';
      apply();
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.magFilter || 'all';
      apply();
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      activeFilter = 'all';
      query = '';
      if (searchInput) searchInput.value = '';
      apply();
    });
  }

  apply();
})();
