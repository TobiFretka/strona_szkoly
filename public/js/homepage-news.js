/* Render the featured article and two newest distinct articles on the homepage. */
(function initializeHomepageNews() {
  'use strict';

  const store = window.ZSTNewsStore;
  const featuredContainer = document.getElementById('home-featured-news');
  const latestContainer = document.getElementById('home-latest-news');
  const emptyState = document.getElementById('home-news-empty');
  if (!store || !featuredContainer || !latestContainer) return;

  const categoryLabels = store.categories;
  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Data do uzupełnienia';
    return new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  };

  const safeImageSource = (record) => {
    const source = record.coverImageUrl || record.coverImage?.url || '';
    if (/^(assets\/|\.\.\/|\.\/|data:image\/(?:png|jpeg|webp|avif);base64,)/i.test(source)) return source;
    return '';
  };

  const createText = (tagName, className, value) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value || '';
    return element;
  };

  const createImageMedia = (record, className, labelClassName) => {
    const link = document.createElement('a');
    link.className = className;
    link.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    link.setAttribute('aria-label', `Otwórz artykuł: ${record.title}`);
    const source = safeImageSource(record);
    if (source) {
      const image = document.createElement('img');
      image.src = source;
      image.alt = record.imageAlt || (record.isDemo ? 'Zdjęcie demonstracyjne — nie przedstawia ZST.' : `Zdjęcie do artykułu: ${record.title}`);
      image.loading = 'lazy';
      link.append(image);
    } else {
      const placeholder = createText('span', 'home-news-image-placeholder', 'Brak zdjęcia');
      link.append(placeholder);
    }
    if (record.isDemo) link.append(createText('span', labelClassName, 'Zdjęcie demonstracyjne'));
    return link;
  };

  const createMeta = (record) => {
    const meta = document.createElement('div');
    meta.className = 'news-card__meta';
    const category = categoryLabels[record.category] || { label: 'Aktualność', accent: 'green' };
    const categoryElement = createText('span', 'news-card__category', category.label);
    categoryElement.dataset.accent = category.accent;
    meta.append(categoryElement, createText('span', '', formatDate(record.publishedAt)));
    if (record.isDemo) meta.append(createText('span', 'news-demo-badge', 'Przykład'));
    return meta;
  };

  const createFeaturedCard = (record) => {
    const article = document.createElement('article');
    article.className = 'news-featured home-news-featured';
    article.dataset.newsId = record.id;
    article.append(createImageMedia(record, 'news-featured__media', 'news-featured__image-label'));

    const body = document.createElement('div');
    body.className = 'news-featured__body';
    body.append(createMeta(record));
    body.append(createText('h3', 'news-featured__title', record.title));
    body.append(createText('p', 'news-featured__excerpt', record.excerpt || record.generatedExcerpt || 'Przeczytaj pełną aktualność.'));
    const link = createText('a', 'news-featured__link', 'Czytaj artykuł →');
    link.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    body.append(link);
    article.append(body);
    return article;
  };

  const createLatestCard = (record) => {
    const article = document.createElement('article');
    article.className = 'news-card';
    article.dataset.newsId = record.id;
    article.append(createImageMedia(record, 'news-card__media', 'news-card__image-label'));
    const body = document.createElement('div');
    body.className = 'news-card__body';
    body.append(createMeta(record));
    const title = document.createElement('h3');
    title.className = 'news-card__title';
    const titleLink = createText('a', '', record.title);
    titleLink.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    title.append(titleLink);
    body.append(title, createText('p', 'news-card__excerpt', record.excerpt || record.generatedExcerpt || 'Przeczytaj pełną aktualność.'));
    const readMore = createText('a', 'news-card__link', 'Czytaj więcej →');
    readMore.href = `news-article.html?slug=${encodeURIComponent(record.slug)}`;
    body.append(readMore);
    article.append(body);
    return article;
  };

  const render = () => {
    const articles = store.getPublished();
    if (!articles.length) {
      featuredContainer.replaceChildren();
      latestContainer.replaceChildren();
      if (emptyState) emptyState.hidden = false;
      return;
    }

    const featured = articles.find((record) => record.featured) || articles[0];
    const latest = articles.filter((record) => record.id !== featured.id).slice(0, 2);
    featuredContainer.replaceChildren(createFeaturedCard(featured));
    latestContainer.replaceChildren(...latest.map(createLatestCard));
    if (emptyState) emptyState.hidden = true;
  };

  render();
  window.addEventListener('storage', (event) => {
    if (event.key === store.storageKey) render();
  });
  window.addEventListener('zst:news-updated', render);
})();
