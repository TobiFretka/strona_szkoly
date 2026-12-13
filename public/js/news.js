/* Public news archive rendered from the shared local prototype store. */
(function initializeNewsArchive() {
  'use strict';

  const store = window.ZSTNewsStore;
  const search = document.querySelector('[data-news-search]');
  const filters = document.getElementById('news-category-filters');
  const status = document.getElementById('news-results-status');
  const featuredSection = document.getElementById('news-featured-section');
  const featuredContainer = document.getElementById('news-featured-container');
  const listSection = document.getElementById('news-list-section');
  const list = document.getElementById('news-list');
  const emptyState = document.getElementById('news-empty-state');
  const clearButton = document.getElementById('news-clear-filters');
  if (!store || !filters || !status || !featuredContainer || !list) return;

  let activeCategory = 'all';
  let records = [];
  let itemElements = [];

  const normalizeText = (value) => String(value || '').toLocaleLowerCase('pl-PL')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Data do uzupełnienia';
    return new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  };
  const createText = (tagName, className, value) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value || '';
    return element;
  };
  const getImageSource = (record) => {
    const source = record.coverImageUrl || record.coverImage?.url || '';
    return /^(\/media\/|assets\/|\.\.\/|\.\/|data:image\/(?:png|jpeg|webp|avif);base64,)/i.test(source) ? source : '';
  };
  const createMedia = (record, featured) => {
    const media = document.createElement('a');
    media.className = featured ? 'news-featured__media' : 'news-card__media';
    media.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    media.setAttribute('aria-label', `Otwórz artykuł: ${record.title}`);
    const source = getImageSource(record);
    if (source) {
      const image = document.createElement('img');
      image.src = source;
      image.alt = record.imageAlt || (record.isDemo ? 'Zdjęcie demonstracyjne — nie przedstawia ZST.' : `Zdjęcie do artykułu: ${record.title}`);
      image.loading = featured ? 'eager' : 'lazy';
      media.append(image);
    } else {
      media.append(createText('span', 'home-news-image-placeholder', 'Brak zdjęcia'));
    }
    if (record.isDemo) media.append(createText('span', featured ? 'news-featured__image-label' : 'news-card__image-label', 'Zdjęcie demonstracyjne'));
    return media;
  };
  const createMeta = (record) => {
    const meta = document.createElement('div');
    meta.className = 'news-card__meta';
    const category = store.categories[record.category] || { label: 'Aktualność', accent: 'green' };
    const categoryElement = createText('span', 'news-card__category', category.label);
    categoryElement.dataset.accent = category.accent;
    meta.append(categoryElement, createText('span', '', formatDate(record.publishedAt)));
    return meta;
  };
  const createArticleCard = (record, featured) => {
    const article = document.createElement('article');
    article.className = featured ? 'news-featured' : 'news-card';
    article.dataset.newsItem = '';
    article.dataset.newsId = record.id;
    article.dataset.newsCategory = record.category;
    article.dataset.newsSlug = record.slug;
    article.dataset.newsSearchText = normalizeText([record.title, record.excerpt, record.generatedExcerpt, record.category, ...(record.content || []).map((module) => `${module.heading} ${module.body}`)].join(' '));
    article.append(createMedia(record, featured));
    const body = document.createElement('div');
    body.className = featured ? 'news-featured__body' : 'news-card__body';
    body.append(createMeta(record));
    if (record.isDemo) body.append(createText('span', 'news-demo-badge', 'Przykład demonstracyjny'));
    const title = createText(featured ? 'h2' : 'h3', featured ? 'news-featured__title' : 'news-card__title', record.title);
    const titleLink = document.createElement('a');
    titleLink.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    titleLink.textContent = record.title;
    title.replaceChildren(titleLink);
    body.append(title, createText('p', featured ? 'news-featured__excerpt' : 'news-card__excerpt', record.excerpt || record.generatedExcerpt || 'Przeczytaj pełną aktualność.'));
    const readMore = createText('a', featured ? 'news-featured__link' : 'news-card__link', featured ? 'Czytaj artykuł →' : 'Czytaj więcej →');
    readMore.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    body.append(readMore);
    article.append(body);
    return article;
  };

  const renderRecords = () => {
    records = store.getPublished();
    const featured = records.find((record) => record.featured) || records[0] || null;
    const remaining = featured ? records.filter((record) => record.id !== featured.id) : [];
    featuredContainer.replaceChildren();
    list.replaceChildren();
    if (featured) featuredContainer.append(createArticleCard(featured, true));
    remaining.forEach((record) => list.append(createArticleCard(record, false)));
    itemElements = [
      ...Array.from(featuredContainer.querySelectorAll('[data-news-item]')),
      ...Array.from(list.querySelectorAll('[data-news-item]'))
    ];

    const counts = { all: records.length };
    records.forEach((record) => { counts[record.category] = (counts[record.category] || 0) + 1; });
    filters.querySelectorAll('[data-filter-count]').forEach((counter) => {
      counter.textContent = String(counts[counter.dataset.filterCount] || 0);
    });
    applyFilters();
  };

  const applyFilters = () => {
    const query = normalizeText(search?.value.trim() || '');
    let visibleCount = 0;
    itemElements.forEach((item) => {
      const categoryMatches = activeCategory === 'all' || item.dataset.newsCategory === activeCategory;
      const searchMatches = !query || normalizeText(`${item.dataset.newsSearchText} ${item.textContent}`).includes(query);
      const isVisible = categoryMatches && searchMatches;
      item.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });
    const hasFeatured = Boolean(featuredContainer.querySelector('[data-news-item]:not([hidden])'));
    const hasList = Boolean(list.querySelector('[data-news-item]:not([hidden])'));
    if (featuredSection) featuredSection.hidden = !hasFeatured;
    if (listSection) listSection.hidden = !hasList;
    if (emptyState) emptyState.hidden = visibleCount > 0;
    status.textContent = visibleCount === 1 ? 'Wyświetlono 1 wpis' : `Wyświetlono ${visibleCount} wpisów`;
  };

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-news-filter]');
    if (!button) return;
    activeCategory = button.dataset.newsFilter;
    filters.querySelectorAll('[data-news-filter]').forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle('filter-chip--active', isActive);
      filterButton.setAttribute('aria-pressed', String(isActive));
    });
    applyFilters();
  });
  search?.addEventListener('input', applyFilters);
  clearButton?.addEventListener('click', () => {
    activeCategory = 'all';
    if (search) search.value = '';
    filters.querySelectorAll('[data-news-filter]').forEach((button) => {
      const isActive = button.dataset.newsFilter === 'all';
      button.classList.toggle('filter-chip--active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    applyFilters();
    search?.focus();
  });
  window.addEventListener('storage', (event) => { if (event.key === store.storageKey) renderRecords(); });
  window.addEventListener('zst:news-updated', renderRecords);
  renderRecords();
})();
