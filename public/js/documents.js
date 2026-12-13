/* Public document library: search, category filters and file/link opening. */
(function initializeDocumentsPage() {
  'use strict';

  const store = window.ZSTDocumentStore;
  const search = document.getElementById('document-search');
  const filters = document.getElementById('document-category-filters');
  const list = document.getElementById('document-list');
  const emptyState = document.getElementById('document-empty-state');
  const status = document.getElementById('document-results-status');
  const clearButton = document.getElementById('document-clear-filters');
  if (!store || !search || !filters || !list || !status) return;

  let records = [];
  const requestedCategory = new URLSearchParams(window.location.search).get('category');
  let activeCategory = requestedCategory && Object.prototype.hasOwnProperty.call(store.categories, requestedCategory) ? requestedCategory : 'all';
  let renderToken = 0;
  let activeObjectUrls = [];

  filters.querySelectorAll('[data-category-filter]').forEach((button) => {
    const active = button.dataset.categoryFilter === activeCategory;
    button.classList.toggle('filter-chip--active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const normalize = (value) => String(value || '').toLocaleLowerCase('pl-PL').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const formatSize = (bytes) => {
    if (!Number.isFinite(Number(bytes)) || Number(bytes) < 0) return '';
    if (Number(bytes) < 1024) return `${bytes} B`;
    if (Number(bytes) < 1024 * 1024) return `${(Number(bytes) / 1024).toFixed(0)} KB`;
    return `${(Number(bytes) / (1024 * 1024)).toFixed(1)} MB`;
  };
  const getExtension = (name, type) => {
    const extension = String(name || '').split('.').pop();
    if (extension && extension !== name && /^[a-z0-9]{1,5}$/i.test(extension)) return extension.toUpperCase();
    if (String(type || '').includes('pdf')) return 'PDF';
    if (String(type || '').includes('word')) return 'DOC';
    return 'FILE';
  };
  const createText = (tagName, className, value) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value || '';
    return element;
  };

  async function createRow(record, renderObjectUrls) {
    const row = document.createElement('article');
    row.className = 'document-row';
    row.dataset.documentItem = '';
    row.dataset.documentId = record.id;
    row.dataset.category = record.category;
    row.dataset.search = normalize(`${record.title} ${record.description} ${store.categories[record.category] || ''} ${record.fileName || ''}`);

    const iconText = record.sourceType === 'link' ? 'LINK' : record.sourceType === 'placeholder' ? 'FILE' : getExtension(record.fileName, record.fileType);
    const icon = document.createElement('span');
    icon.className = `file-icon${record.sourceType === 'link' ? ' file-icon--link' : ''}`;
    icon.setAttribute('aria-hidden', 'true');
    icon.append(createText('span', '', iconText));

    const main = document.createElement('div');
    main.className = 'document-row__main';
    const meta = document.createElement('div');
    meta.className = 'document-row__meta';
    meta.append(createText('span', 'document-category', store.categories[record.category] || 'Pozostałe'));
    if (record.isDemo) meta.append(createText('span', 'document-demo-label', 'Przykład'));
    if (record.sourceType === 'link') meta.append(createText('span', 'document-source-label', 'Link zewnętrzny'));
    main.append(meta, createText('h3', 'document-row__title', record.title), createText('p', 'document-row__description', record.description || 'Brak dodatkowego opisu.'));

    const details = document.createElement('div');
    details.className = 'document-row__details';
    if (record.sourceType === 'file') {
      details.append(createText('span', iconText), createText('span', formatSize(record.fileSize)));
    } else if (record.sourceType === 'link') {
      details.append(createText('span', 'document-row__link-kind', 'ODNOŚNIK'), createText('span', 'document-row__link-host', (() => { try { return new URL(record.externalUrl).hostname; } catch { return ''; } })()));
    } else {
      details.append(createText('span', 'document-row__link-kind', 'PRZYKŁAD'), createText('span', '', '—'));
    }

    let action;
    if (record.sourceType === 'link' && /^https?:\/\//i.test(String(record.externalUrl || ''))) {
      action = createText('a', 'button button--secondary button--small', 'Otwórz link ↗');
      action.href = record.externalUrl;
      action.target = '_blank';
      action.rel = 'noopener noreferrer';
    } else if (record.sourceType === 'file' && record.fileUrl) {
      action = createText('a', 'button button--secondary button--small', 'Pobierz plik ↓');
      action.href = record.fileUrl;
      action.download = record.fileName || 'dokument';
    } else if (record.sourceType === 'file' && record.fileId) {
      try {
        const storedFile = await store.getFile(record.fileId);
        if (storedFile?.blob) {
          const url = URL.createObjectURL(storedFile.blob);
          renderObjectUrls.push(url);
          action = createText('a', 'button button--secondary button--small', 'Pobierz plik ↓');
          action.href = url;
          action.download = storedFile.name || record.fileName || 'dokument';
        }
      } catch (error) {
        console.warn('Document file could not be loaded.', error);
      }
      if (!action) {
        action = createText('button', 'button button--secondary button--small', 'Plik niedostępny');
        action.type = 'button';
        action.disabled = true;
      }
    } else {
      action = createText('button', 'button button--secondary button--small', 'Do uzupełnienia');
      action.type = 'button';
      action.disabled = true;
    }

    row.append(icon, main, details, action);
    return row;
  }

  async function render() {
    const token = ++renderToken;
    const renderObjectUrls = [];
    records = store.readAll().filter((record) => record.visible !== false);
    const query = normalize(search.value.trim());
    const filtered = records.filter((record) => {
      const categoryMatches = activeCategory === 'all' || record.category === activeCategory;
      const searchMatches = !query || normalize(`${record.title} ${record.description} ${record.fileName || ''} ${record.externalUrl || ''} ${store.categories[record.category] || ''}`).includes(query);
      return categoryMatches && searchMatches;
    });
    const rows = await Promise.all(filtered.map((record) => createRow(record, renderObjectUrls)));
    if (token !== renderToken) {
      renderObjectUrls.forEach((url) => URL.revokeObjectURL(url));
      return;
    }
    activeObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    activeObjectUrls = renderObjectUrls;
    list.replaceChildren(...rows);
    if (emptyState) emptyState.hidden = filtered.length > 0;
    status.textContent = `Wyświetlono ${filtered.length} z ${records.length} dokumentów`;
    filters.querySelectorAll('[data-filter-count]').forEach((counter) => {
      const count = counter.dataset.filterCount === 'all' ? records.length : records.filter((record) => record.category === counter.dataset.filterCount).length;
      counter.textContent = String(count);
    });
  }

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category-filter]');
    if (!button) return;
    activeCategory = button.dataset.categoryFilter;
    filters.querySelectorAll('[data-category-filter]').forEach((item) => {
      const active = item === button;
      item.classList.toggle('filter-chip--active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    render();
  });
  search.addEventListener('input', render);
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      search.focus();
    }
  });
  clearButton?.addEventListener('click', () => {
    search.value = '';
    activeCategory = 'all';
    filters.querySelectorAll('[data-category-filter]').forEach((button) => {
      const active = button.dataset.categoryFilter === 'all';
      button.classList.toggle('filter-chip--active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    render();
    search.focus();
  });
  window.addEventListener('storage', (event) => { if (event.key === store.storageKey) render(); });
  window.addEventListener('zst:documents-updated', render);
  window.addEventListener('beforeunload', () => activeObjectUrls.forEach((url) => URL.revokeObjectURL(url)));
  render();
})();
