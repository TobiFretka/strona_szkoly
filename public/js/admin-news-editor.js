/* News editor. In server mode uploaded media is transferred through a standard form POST. */
(() => {
  const form = document.querySelector('#news-editor-form');
  if (!form) return;

  const elements = {
    title: document.querySelector('#news-title'),
    category: document.querySelector('#news-category'),
    featured: document.querySelector('#news-featured-toggle'),
    excerpt: document.querySelector('#news-excerpt'),
    excerptCounter: document.querySelector('#news-excerpt-counter'),
    generatedExcerpt: document.querySelector('#news-generated-excerpt-text'),
    modules: document.querySelector('#news-editor-modules'),
    moduleTemplate: document.querySelector('#news-module-template'),
    addModule: document.querySelector('#news-add-module'),
    coverInput: document.querySelector('#news-cover-input'),
    coverPreview: document.querySelector('#news-cover-preview'),
    coverPreviewImage: document.querySelector('#news-cover-preview-image'),
    coverFileName: document.querySelector('#news-cover-file-name'),
    coverFileSize: document.querySelector('#news-cover-file-size'),
    coverRemove: document.querySelector('#news-cover-remove'),
    galleryInput: document.querySelector('#news-gallery-input'),
    galleryPreview: document.querySelector('#news-gallery-preview'),
    galleryClear: document.querySelector('#news-gallery-clear'),
    attachmentsInput: document.querySelector('#news-attachments-input'),
    attachmentsList: document.querySelector('#news-attachments-list'),
    attachmentsClear: document.querySelector('#news-attachments-clear'),
    miniImage: document.querySelector('#news-mini-card-image'),
    miniCategory: document.querySelector('#news-mini-category'),
    miniTitle: document.querySelector('#news-mini-title'),
    miniExcerpt: document.querySelector('#news-mini-excerpt'),
    miniDate: document.querySelector('#news-mini-date'),
    status: document.querySelector('#news-editor-status'),
    saveDraft: document.querySelector('#news-save-draft'),
    previewButton: document.querySelector('#news-preview-button'),
    publishButton: document.querySelector('#news-publish-button'),
    dateLabel: document.querySelector('#news-publish-date-label'),
    previewDialog: document.querySelector('#news-preview-dialog'),
    previewContent: document.querySelector('#news-preview-content'),
    previewClose: document.querySelector('#news-preview-close'),
    previewCloseBottom: document.querySelector('#news-preview-close-bottom'),
    recordList: document.querySelector('#news-record-list'),
    recordSearch: document.querySelector('#news-record-search'),
    recordFilter: document.querySelector('#news-record-filter'),
    recordCount: document.querySelector('#news-record-count'),
    recordEmpty: document.querySelector('#news-record-empty'),
    newArticle: document.querySelector('#news-new-article'),
    deleteArticle: document.querySelector('#news-delete-button'),
    cancelEdit: document.querySelector('#news-cancel-edit'),
    pageTitle: document.querySelector('#news-page-title'),
    breadcrumbTitle: document.querySelector('#news-breadcrumb-title'),
    formMode: document.querySelector('#news-form-mode'),
    formIcon: document.querySelector('#news-form-icon'),
    formPanels: Array.from(form.querySelectorAll('[data-news-form-panel]'))
  };

  const draftStorageKey = 'zst-news-editor-draft-v1';
  const categoryLabels = {
    event: { label: 'Wydarzenia', accent: 'yellow' },
    notice: { label: 'Komunikaty', accent: 'red' },
    project: { label: 'Projekty', accent: 'green' },
    life: { label: 'Życie szkoły', accent: 'gray' }
  };

  // Define ID generation before creating the first article ID.
  // The function must exist before it is called during script initialization.
  const makeId = (prefix) => {
    if (window.crypto?.randomUUID) return `${prefix}-${window.crypto.randomUUID()}`;
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  };

  let coverObjectUrl = null;
  let galleryObjectUrls = [];
  let createdAt = null;
  let publishedAt = null;
  let articleId = makeId('news');
  let editingRecord = null;
  let existingCoverImageUrl = null;
  let existingCoverImageMetadata = null;
  let existingGallery = [];
  let existingAttachments = [];
  let clearExistingGallery = false;
  let clearExistingAttachments = false;
  let removeExistingCover = false;

  const formatFileSize = (bytes) => {
    if (!Number.isFinite(bytes) || bytes < 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Data publikacji: automatyczna';
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return 'Data publikacji: automatyczna';
    return new Intl.DateTimeFormat('pl-PL', {
      day: 'numeric', month: 'long', year: 'numeric'
    }).format(date);
  };

  const getModules = () => Array.from(elements.modules.querySelectorAll('[data-news-module]'));

  const readModules = () => getModules().map((module) => ({
    id: module.dataset.moduleId || makeId('block'),
    heading: module.querySelector('[data-module-field="heading"]').value.trim(),
    body: module.querySelector('[data-module-field="body"]').value.trim()
  }));

  const truncateAtWord = (text, maxLength = 50) => {
    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) return normalized;
    const initial = normalized.slice(0, maxLength + 1);
    const boundary = initial.lastIndexOf(' ');
    const excerpt = (boundary >= Math.floor(maxLength * 0.55) ? initial.slice(0, boundary) : initial.slice(0, maxLength)).trim();
    return `${excerpt}…`;
  };

  const getEffectiveExcerpt = () => {
    const manualExcerpt = elements.excerpt.value.trim();
    if (manualExcerpt) return manualExcerpt;
    const firstContent = readModules().find((module) => module.body)?.body || '';
    return truncateAtWord(firstContent, 50);
  };

  const updateModuleControls = () => {
    const modules = getModules();
    modules.forEach((module, index) => {
      module.dataset.moduleId ||= makeId('block');
      module.querySelector('[data-module-number]').textContent = `Moduł ${index + 1}`;
      module.querySelector('[data-module-action="up"]').disabled = index === 0;
      module.querySelector('[data-module-action="down"]').disabled = index === modules.length - 1;
      module.querySelector('[data-module-action="remove"]').disabled = modules.length === 1;
    });
  };

  const addModule = (values = {}, shouldFocus = true) => {
    const fragment = elements.moduleTemplate.content.cloneNode(true);
    const module = fragment.querySelector('[data-news-module]');
    const moduleId = makeId('block');
    const index = getModules().length + 1;
    const heading = module.querySelector('[data-module-field="heading"]');
    const body = module.querySelector('[data-module-field="body"]');
    const headingId = `news-module-heading-${index}-${moduleId.slice(-6)}`;
    const bodyId = `news-module-body-${index}-${moduleId.slice(-6)}`;

    module.dataset.moduleId = values.id || moduleId;
    heading.id = headingId;
    body.id = bodyId;
    module.querySelector('[data-module-heading-label]').htmlFor = headingId;
    module.querySelector('[data-module-body-label]').htmlFor = bodyId;
    heading.value = values.heading || '';
    body.value = values.body || '';

    elements.modules.append(fragment);
    updateModuleControls();
    updateLivePreview();
    if (shouldFocus) heading.focus();
  };

  const updateExcerptPreview = () => {
    const automatic = getEffectiveExcerpt();
    elements.generatedExcerpt.textContent = automatic || 'Dodaj treść modułu, aby wygenerować opis.';
    elements.excerptCounter.textContent = `${elements.excerpt.value.length} / 280`;
  };

  const updateLivePreview = () => {
    const title = elements.title.value.trim() || 'Tytuł artykułu';
    const category = categoryLabels[elements.category.value];
    const excerpt = getEffectiveExcerpt() || 'Tutaj pojawi się opis artykułu.';
    elements.miniTitle.textContent = title;
    elements.miniExcerpt.textContent = excerpt;
    elements.miniCategory.textContent = category?.label || 'Kategoria';
    elements.miniCategory.dataset.accent = category?.accent || 'green';
    elements.miniDate.textContent = publishedAt ? `Opublikowano: ${formatDate(publishedAt)}` : 'Data publikacji: automatyczna';
    updateExcerptPreview();
  };

  const setStatus = (message, kind = 'neutral') => {
    elements.status.textContent = message;
    elements.status.dataset.status = kind;
  };


  const isPublished = (record) => record.status === 'published' || record.status === 'published-demo';

  const formatListDate = (record) => {
    const value = isPublished(record) ? record.publishedAt : record.updatedAt || record.createdAt;
    if (!value) return 'Brak daty';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Brak daty' : new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
  };

  const setEditorMode = (mode) => {
    const isEditing = mode === 'edit';
    form.dataset.mode = isEditing ? 'edit' : 'add';
    elements.pageTitle.textContent = isEditing ? 'Edytuj artykuł' : 'Nowy artykuł';
    elements.breadcrumbTitle.textContent = isEditing ? 'Edycja artykułu' : 'Nowy artykuł';
    elements.formMode.textContent = isEditing ? 'EDYCJA WPISU · 01 PODSTAWY' : 'NOWY WPIS · 01 PODSTAWY';
    elements.formIcon.textContent = isEditing ? '✎' : '＋';
    elements.formIcon.classList.toggle('admin-panel__icon--edit', isEditing);
    elements.formIcon.classList.toggle('admin-panel__icon--add', !isEditing);
    elements.formPanels.forEach((panel) => {
      panel.classList.toggle('admin-panel--mode-edit', isEditing);
      panel.classList.toggle('admin-panel--mode-add', !isEditing);
    });
    elements.saveDraft.textContent = isEditing && isPublished(editingRecord || {}) ? 'Zapisz zmiany' : 'Zapisz szkic';
    elements.publishButton.innerHTML = isEditing && isPublished(editingRecord || {})
      ? 'Zapisz i opublikuj zmiany <span aria-hidden="true">→</span>'
      : 'Opublikuj <span aria-hidden="true">→</span>' ;
    elements.deleteArticle.hidden = !isEditing;
    elements.cancelEdit.hidden = !isEditing;
  };

  const createListElement = (tagName, className, value) => {
    const node = document.createElement(tagName);
    if (className) node.className = className;
    node.textContent = value || '';
    return node;
  };

  const renderArticleList = () => {
    if (!window.ZSTNewsStore || !elements.recordList) return;
    const allRecords = window.ZSTNewsStore.readAll();
    const query = elements.recordSearch.value.trim().toLocaleLowerCase('pl-PL');
    const filter = elements.recordFilter.value;
    const filtered = allRecords
      .filter((record) => {
        const statusMatch = filter === 'all' || (filter === 'published' ? isPublished(record) : record.status === 'draft');
        const searchable = `${record.title || ''} ${record.excerpt || ''} ${record.generatedExcerpt || ''} ${categoryLabels[record.category]?.label || ''}`.toLocaleLowerCase('pl-PL');
        return statusMatch && searchable.includes(query);
      })
      .sort((a, b) => new Date(b.updatedAt || b.publishedAt || b.createdAt || 0) - new Date(a.updatedAt || a.publishedAt || a.createdAt || 0));

    elements.recordList.replaceChildren();
    filtered.forEach((record) => {
      const row = document.createElement('article');
      row.className = 'admin-record-row';
      row.dataset.newsRecordId = record.id;
      row.dataset.selected = String(editingRecord?.id === record.id);

      const main = document.createElement('div');
      main.className = 'admin-record-row__main';
      main.append(createListElement('strong', 'admin-record-row__title', record.title || 'Bez tytułu'));
      const meta = document.createElement('div');
      meta.className = 'admin-record-row__meta';
      meta.append(createListElement('span', '', categoryLabels[record.category]?.label || 'Bez kategorii'));
      meta.append(createListElement('span', '', formatListDate(record)));
      const statusBadge = createListElement('span', `admin-record-row__badge${record.status === 'draft' ? ' admin-record-row__badge--draft' : ''}`, record.status === 'draft' ? 'Szkic' : 'Opublikowany');
      meta.append(statusBadge);
      if (record.featured && isPublished(record)) meta.append(createListElement('span', 'admin-record-row__badge', 'Wyróżniony'));
      if (record.isDemo) meta.append(createListElement('span', 'admin-record-row__badge admin-record-row__badge--demo', 'Przykład'));
      main.append(meta);

      const actions = document.createElement('div');
      actions.className = 'admin-record-row__actions';
      const editButton = createListElement('button', 'button button--secondary button--small', '✎ Edytuj');
      editButton.type = 'button';
      editButton.dataset.newsAction = 'edit';
      editButton.setAttribute('aria-label', `Edytuj artykuł: ${record.title}`);
      actions.append(editButton);

      if (isPublished(record) && !record.featured) {
        const featureButton = createListElement('button', 'button button--secondary button--small', 'Wyróżnij');
        featureButton.type = 'button';
        featureButton.dataset.newsAction = 'feature';
        featureButton.setAttribute('aria-label', `Wyróżnij artykuł: ${record.title}`);
        actions.append(featureButton);
      }

      const deleteButton = createListElement('button', 'button button--danger-outline button--small', 'Usuń');
      deleteButton.type = 'button';
      deleteButton.dataset.newsAction = 'delete';
      deleteButton.setAttribute('aria-label', `Usuń artykuł: ${record.title}`);
      actions.append(deleteButton);
      row.append(main, actions);
      elements.recordList.append(row);
    });

    elements.recordCount.textContent = `Wpisy: ${filtered.length} / ${allRecords.length}`;
    elements.recordEmpty.hidden = filtered.length > 0;
  };

  const resolveEditorImageUrl = (value) => {
    if (!value) return '';
    if (/^(data:|https?:\/\/|\/)/i.test(value)) return value;
    return `../${value.replace(/^\.\//, '')}`;
  };

  const clearTemporaryFiles = () => {
    if (coverObjectUrl) URL.revokeObjectURL(coverObjectUrl);
    coverObjectUrl = null;
    galleryObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    galleryObjectUrls = [];
  };

  const resetForm = ({ preserveMessage = false } = {}) => {
    clearTemporaryFiles();
    form.reset();
    elements.modules.replaceChildren();
    addModule({}, false);
    articleId = makeId('news');
    createdAt = null;
    publishedAt = null;
    editingRecord = null;
    existingCoverImageUrl = null;
    existingCoverImageMetadata = null;
    existingGallery = [];
    existingAttachments = [];
    clearExistingGallery = false;
    clearExistingAttachments = false;
    removeExistingCover = false;
    elements.coverPreview.hidden = true;
    elements.coverPreviewImage.removeAttribute('src');
    elements.coverFileName.textContent = 'Wybrane zdjęcie';
    elements.coverFileSize.textContent = '';
    elements.miniImage.replaceChildren(createTextElement('span', '', 'Zdjęcie główne'));
    elements.galleryPreview.replaceChildren();
    elements.attachmentsList.replaceChildren();
    elements.galleryClear.disabled = true;
    elements.attachmentsClear.disabled = true;
    elements.dateLabel.textContent = 'Ustalana przy publikacji';
    setEditorMode('add');
    updateModuleControls();
    updateLivePreview();
    if (!preserveMessage) setStatus('Wypełnij wymagane pola, aby przygotować artykuł.', 'neutral');
    renderArticleList();
  };

  const editArticle = (record) => {
    clearTemporaryFiles();
    form.reset();
    editingRecord = JSON.parse(JSON.stringify(record));
    articleId = record.id;
    createdAt = record.createdAt || null;
    publishedAt = record.publishedAt || null;
    existingCoverImageUrl = record.coverImageUrl || null;
    existingCoverImageMetadata = record.coverImage || null;
    existingGallery = Array.isArray(record.gallery) ? record.gallery.slice() : [];
    existingAttachments = Array.isArray(record.attachments) ? record.attachments.slice() : [];
    clearExistingGallery = false;
    clearExistingAttachments = false;
    removeExistingCover = false;

    elements.title.value = record.title || '';
    elements.category.value = record.category || '';
    elements.featured.checked = Boolean(record.featured);
    elements.excerpt.value = record.excerpt || '';
    elements.coverInput.value = '';
    elements.galleryInput.value = '';
    elements.attachmentsInput.value = '';

    elements.modules.replaceChildren();
    (Array.isArray(record.content) ? record.content : []).forEach((module) => addModule(module, false));
    if (!getModules().length) addModule({}, false);

    const imageSource = resolveEditorImageUrl(existingCoverImageUrl);
    if (imageSource) {
      elements.coverPreviewImage.src = imageSource;
      elements.coverFileName.textContent = existingCoverImageMetadata?.name || 'Zapisane zdjęcie główne';
      elements.coverFileSize.textContent = existingCoverImageMetadata?.size ? formatFileSize(existingCoverImageMetadata.size) : 'Obecny obraz';
      elements.coverPreview.hidden = false;
      const image = document.createElement('img');
      image.src = imageSource;
      image.alt = '';
      elements.miniImage.replaceChildren(image);
    } else {
      elements.coverPreview.hidden = true;
      elements.miniImage.replaceChildren(createTextElement('span', '', 'Zdjęcie główne'));
    }

    elements.galleryPreview.replaceChildren();
    elements.attachmentsList.replaceChildren();
    existingGallery.forEach((file) => {
      const item = document.createElement('div');
      item.className = 'admin-saved-file-note';
      const source = file.src || file.imageUrl || '';
      if (source && /^(\/media\/|assets\/|\.\.\/|\.\/)/i.test(source)) {
        const image = document.createElement('img');
        image.src = source;
        image.alt = file.alt || file.name || 'Zdjęcie galerii';
        image.loading = 'lazy';
        item.append(image);
      }
      const name = document.createElement('span');
      name.textContent = `Zapisane zdjęcie: ${file.name || 'plik graficzny'}`;
      item.append(name);
      elements.galleryPreview.append(item);
    });
    existingAttachments.forEach((file) => {
      const item = document.createElement('li');
      const source = file.dataUrl || file.fileUrl || file.url || '';
      if (source && /^(\/media\/|assets\/|downloads\/|\.\.\/|\.\/|https?:\/\/)/i.test(source)) {
        const link = document.createElement('a');
        link.href = source;
        link.textContent = file.name || 'Załącznik';
        if (/^\/media\//i.test(source)) link.download = file.name || 'zalacznik';
        item.append(link);
      } else {
        item.textContent = `${file.name || 'Załącznik'} · brak pliku (zachowano tylko metadane ze starszej wersji)`;
      }
      elements.attachmentsList.append(item);
    });
    elements.galleryClear.disabled = existingGallery.length === 0;
    elements.attachmentsClear.disabled = existingAttachments.length === 0;
    elements.dateLabel.textContent = isPublished(record) ? formatDate(record.publishedAt) : 'Szkic — data ustalana przy publikacji';
    setEditorMode('edit');
    updateModuleControls();
    updateLivePreview();
    setStatus(`Edytujesz: ${record.title}. Zapis zachowa identyfikator i datę pierwotnej publikacji.`, 'neutral');
    renderArticleList();
    elements.title.focus({ preventScroll: true });
    document.querySelector('#news-editor-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const saveArticleRecord = (record) => {
    const records = window.ZSTNewsStore.readAll();
    if (record.featured && isPublished(record)) records.forEach((item) => { item.featured = false; });
    const index = records.findIndex((item) => item.id === record.id);
    if (index >= 0) records[index] = record;
    else records.unshift(record);
    window.ZSTNewsStore.saveAll(records);
    return record;
  };

  const migrateLegacyDraft = () => {
    try {
      const saved = localStorage.getItem(draftStorageKey);
      if (!saved) return;
      const draft = JSON.parse(saved);
      if (!draft || typeof draft !== 'object' || !draft.id) return;
      const records = window.ZSTNewsStore.readAll();
      if (!records.some((item) => item.id === draft.id)) {
        records.unshift({ ...draft, status: 'draft', featured: false, coverImageUrl: draft.coverImageUrl || null });
        window.ZSTNewsStore.saveAll(records);
      }
      localStorage.removeItem(draftStorageKey);
    } catch (error) {
      console.warn('Previous local article draft could not be migrated.', error);
    }
  };

  const createFileMetadata = (file) => ({
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size
  });

  const getRecord = (status = 'draft') => {
    const now = new Date().toISOString();
    if (!createdAt) createdAt = now;
    const selectedCover = elements.coverInput.files[0] || null;
    const preservePublishedDate = status === 'published' && (publishedAt || editingRecord?.publishedAt);

    return {
      id: articleId,
      title: elements.title.value.trim(),
      slug: elements.title.value.trim().toLocaleLowerCase('pl-PL')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      category: elements.category.value,
      featured: Boolean(elements.featured?.checked),
      coverImage: selectedCover ? createFileMetadata(selectedCover) : (removeExistingCover ? null : existingCoverImageMetadata),
      coverImageUrl: selectedCover ? null : (removeExistingCover ? null : existingCoverImageUrl),
      imageAlt: editingRecord?.imageAlt || '',
      excerpt: elements.excerpt.value.trim() || null,
      generatedExcerpt: getEffectiveExcerpt(),
      content: readModules(),
      gallery: clearExistingGallery ? [] : [...existingGallery],
      attachments: clearExistingAttachments ? [] : [...existingAttachments],
      status,
      createdAt,
      publishedAt: preservePublishedDate || null,
      updatedAt: now,
      isDemo: false
    };
  };

  const validateArticle = () => {
    if (!elements.title.value.trim()) {
      elements.title.setCustomValidity('Wpisz tytuł artykułu.');
      elements.title.reportValidity();
      elements.title.setCustomValidity('');
      elements.title.focus();
      return false;
    }
    if (!elements.category.value) {
      elements.category.reportValidity();
      elements.category.focus();
      return false;
    }
    const modules = getModules();
    if (!modules.length) {
      setStatus('Dodaj przynajmniej jeden moduł treści.', 'error');
      elements.addModule.focus();
      return false;
    }
    for (const module of modules) {
      const heading = module.querySelector('[data-module-field="heading"]');
      const body = module.querySelector('[data-module-field="body"]');
      if (!heading.value.trim() || !body.value.trim()) {
        (heading.value.trim() ? body : heading).reportValidity();
        (heading.value.trim() ? body : heading).focus();
        return false;
      }
    }
    return true;
  };

  const createTextElement = (tagName, className, text) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    return element;
  };

  const appendBodyText = (container, bodyText) => {
    const paragraphs = String(bodyText || '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
    if (!paragraphs.length) return;
    paragraphs.forEach((paragraph) => {
      container.append(createTextElement('p', '', paragraph));
    });
  };

  const buildArticlePreview = () => {
    const record = getRecord(publishedAt ? 'published-demo' : 'draft');
    const preview = document.createElement('article');
    preview.className = 'admin-preview-article';

    const meta = createTextElement('div', 'admin-preview-article__meta', `${categoryLabels[record.category]?.label || 'Kategoria'} · ${publishedAt ? formatDate(publishedAt) : 'Podgląd — bez daty publikacji'}`);
    const title = createTextElement('h1', '', record.title);
    const excerpt = createTextElement('p', 'admin-preview-article__excerpt', record.excerpt || record.generatedExcerpt);
    preview.append(meta, title, excerpt);

    const coverFile = elements.coverInput.files[0];
    const coverSource = coverFile && coverObjectUrl
      ? coverObjectUrl
      : (!removeExistingCover ? resolveEditorImageUrl(existingCoverImageUrl) : '');
    if (coverSource) {
      const figure = document.createElement('figure');
      figure.className = 'admin-preview-article__cover';
      const image = document.createElement('img');
      image.src = coverSource;
      image.alt = `Podgląd zdjęcia głównego${coverFile ? `: ${coverFile.name}` : ''}`;
      figure.append(image);
      preview.append(figure);
    }

    const body = document.createElement('div');
    body.className = 'admin-preview-article__body';
    record.content.forEach((module) => {
      body.append(createTextElement('h2', '', module.heading));
      appendBodyText(body, module.body);
    });
    preview.append(body);

    const galleryFiles = Array.from(elements.galleryInput.files).filter((file) => file.type.startsWith('image/'));
    if (galleryFiles.length) {
      const gallery = document.createElement('div');
      gallery.className = 'admin-preview-article__gallery';
      galleryFiles.forEach((file, index) => {
        const image = document.createElement('img');
        image.src = galleryObjectUrls[index];
        image.alt = `Zdjęcie ${index + 1} w galerii: ${file.name}`;
        gallery.append(image);
      });
      preview.append(gallery);
    }

    const attachments = Array.from(elements.attachmentsInput.files);
    if (attachments.length) {
      const attachmentSection = document.createElement('section');
      attachmentSection.className = 'admin-preview-article__attachments';
      attachmentSection.append(createTextElement('h2', '', 'Pliki do pobrania'));
      const list = document.createElement('ul');
      attachments.forEach((file) => list.append(createTextElement('li', '', `${file.name} · ${formatFileSize(file.size)}`)));
      attachmentSection.append(list);
      preview.append(attachmentSection);
    }
    return preview;
  };

  const openPreview = () => {
    if (!validateArticle()) return;
    elements.previewContent.replaceChildren(buildArticlePreview());
    if (typeof elements.previewDialog.showModal === 'function') {
      elements.previewDialog.showModal();
    } else {
      setStatus('Twoja przeglądarka nie obsługuje okna podglądu.', 'error');
    }
  };

  const closePreview = () => {
    if (elements.previewDialog.open) elements.previewDialog.close();
  };

  const saveDraft = async () => {
    if (!validateArticle()) return;
    elements.saveDraft.disabled = true;
    setStatus('Zapisywanie artykułu…', 'neutral');
    try {
      const keepPublished = Boolean(editingRecord && isPublished(editingRecord));
      const record = getRecord(keepPublished ? 'published' : 'draft');
      if (elements.coverInput.files[0]) {
        record.coverImageUrl = await createPersistentCoverDataUrl(elements.coverInput.files[0]);
      }
      await persistSelectedNewsFiles(record);
      saveArticleRecord(record);
      editingRecord = JSON.parse(JSON.stringify(record));
      existingCoverImageUrl = record.coverImageUrl || null;
      existingCoverImageMetadata = record.coverImage || null;
      existingGallery = Array.isArray(record.gallery) ? record.gallery.slice() : [];
      existingAttachments = Array.isArray(record.attachments) ? record.attachments.slice() : [];
      clearExistingGallery = false;
      clearExistingAttachments = false;
      removeExistingCover = false;
      publishedAt = record.publishedAt || null;
      setEditorMode('edit');
      renderArticleList();
      setStatus(keepPublished
        ? 'Zmiany w opublikowanym artykule zostały zapisane.'
        : 'Szkic został zapisany i jest dostępny na liście artykułów.', 'success');
    } catch (error) {
      console.error('Article draft could not be saved.', error);
      setStatus(error.message || 'Nie udało się zapisać artykułu na serwerze.', 'error');
    } finally {
      elements.saveDraft.disabled = false;
    }
  };

  const updateCover = () => {
    const file = elements.coverInput.files[0];
    if (coverObjectUrl) URL.revokeObjectURL(coverObjectUrl);
    coverObjectUrl = null;
    if (!file) {
      if (existingCoverImageUrl && !removeExistingCover) {
        const source = resolveEditorImageUrl(existingCoverImageUrl);
        elements.coverPreviewImage.src = source;
        elements.coverFileName.textContent = existingCoverImageMetadata?.name || 'Zapisane zdjęcie główne';
        elements.coverFileSize.textContent = existingCoverImageMetadata?.size ? formatFileSize(existingCoverImageMetadata.size) : 'Obecny obraz';
        elements.coverPreview.hidden = false;
        const image = document.createElement('img');
        image.src = source;
        image.alt = '';
        elements.miniImage.replaceChildren(image);
      } else {
        elements.coverPreview.hidden = true;
        elements.miniImage.replaceChildren(createTextElement('span', '', 'Zdjęcie główne'));
      }
      updateLivePreview();
      return;
    }
    if (!file.type.startsWith('image/')) {
      elements.coverInput.value = '';
      elements.coverPreview.hidden = true;
      elements.miniImage.replaceChildren(createTextElement('span', '', 'Zdjęcie główne'));
      updateLivePreview();
      setStatus('Wybrany plik nie jest rozpoznawany jako obraz.', 'error');
      return;
    }
    removeExistingCover = false;
    coverObjectUrl = URL.createObjectURL(file);
    elements.coverPreviewImage.src = coverObjectUrl;
    elements.coverFileName.textContent = file.name;
    elements.coverFileSize.textContent = formatFileSize(file.size);
    elements.coverPreview.hidden = false;
    const miniImage = document.createElement('img');
    miniImage.src = coverObjectUrl;
    miniImage.alt = '';
    elements.miniImage.replaceChildren(miniImage);
    updateLivePreview();
  };

  const updateGallery = () => {
    galleryObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    galleryObjectUrls = [];
    elements.galleryPreview.replaceChildren();
    Array.from(elements.galleryInput.files).filter((file) => file.type.startsWith('image/')).forEach((file) => {
      const url = URL.createObjectURL(file);
      galleryObjectUrls.push(url);
      const item = document.createElement('div');
      item.className = 'admin-gallery-item';
      const image = document.createElement('img');
      image.src = url;
      image.alt = `Podgląd: ${file.name}`;
      const name = createTextElement('span', '', file.name);
      item.append(image, name);
      elements.galleryPreview.append(item);
    });
    elements.galleryClear.disabled = !Array.from(elements.galleryInput.files).some((file) => file.type.startsWith('image/'));
  };

  const updateAttachments = () => {
    elements.attachmentsList.replaceChildren();
    Array.from(elements.attachmentsInput.files).forEach((file) => {
      const item = document.createElement('li');
      const extension = file.name.includes('.') ? file.name.split('.').pop().slice(0, 4).toUpperCase() : 'FILE';
      item.append(
        createTextElement('span', 'admin-attachment-list__icon', extension),
        createTextElement('span', 'admin-attachment-list__name', file.name),
        createTextElement('span', 'admin-attachment-list__size', formatFileSize(file.size))
      );
      elements.attachmentsList.append(item);
    });
    elements.attachmentsClear.disabled = elements.attachmentsInput.files.length === 0;
  };

  elements.addModule.addEventListener('click', () => addModule());

  elements.modules.addEventListener('click', (event) => {
    const actionButton = event.target.closest('[data-module-action]');
    if (!actionButton) return;
    const module = actionButton.closest('[data-news-module]');
    const action = actionButton.dataset.moduleAction;
    if (action === 'remove') {
      if (getModules().length > 1) module.remove();
    } else if (action === 'up' && module.previousElementSibling) {
      elements.modules.insertBefore(module, module.previousElementSibling);
    } else if (action === 'down' && module.nextElementSibling) {
      elements.modules.insertBefore(module.nextElementSibling, module);
    }
    updateModuleControls();
    updateLivePreview();
  });

  elements.modules.addEventListener('input', updateLivePreview);
  elements.title.addEventListener('input', updateLivePreview);
  elements.category.addEventListener('change', updateLivePreview);
  elements.excerpt.addEventListener('input', updateLivePreview);
  elements.coverInput.addEventListener('change', updateCover);
  elements.galleryInput.addEventListener('change', updateGallery);
  elements.attachmentsInput.addEventListener('change', updateAttachments);
  elements.galleryClear.addEventListener('click', () => {
    clearExistingGallery = true;
    existingGallery = [];
    elements.galleryInput.value = '';
    updateGallery();
    elements.galleryClear.disabled = true;
  });
  elements.attachmentsClear.addEventListener('click', () => {
    clearExistingAttachments = true;
    existingAttachments = [];
    elements.attachmentsInput.value = '';
    updateAttachments();
    elements.attachmentsClear.disabled = true;
  });

  elements.coverRemove.addEventListener('click', () => {
    elements.coverInput.value = '';
    removeExistingCover = true;
    existingCoverImageUrl = null;
    existingCoverImageMetadata = null;
    updateCover();
  });


  const createPersistentCoverDataUrl = async (file) => {
    if (!file) return null;
    if (!file.type.startsWith('image/')) throw new TypeError('Wybrany plik nie jest obrazem.');

    if (typeof createImageBitmap !== 'function') {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Nie udało się odczytać zdjęcia.'));
        reader.readAsDataURL(file);
      });
    }

    const bitmap = await createImageBitmap(file);
    const maxSide = 1400;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Nie udało się przygotować obrazu.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.78));
    if (!blob) throw new Error('Nie udało się zoptymalizować zdjęcia.');
    if (blob.size > 900 * 1024) throw new Error('Zdjęcie po kompresji nadal jest zbyt duże. Wybierz mniejszy plik.');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Nie udało się odczytać zoptymalizowanego zdjęcia.'));
      reader.readAsDataURL(blob);
    });
  };

  const ATTACHMENT_MIME_BY_EXTENSION = Object.freeze({
    pdf: 'application/pdf', doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
    zip: 'application/zip', rar: 'application/vnd.rar', txt: 'text/plain', csv: 'text/csv', rtf: 'application/rtf'
  });

  const readAttachmentAsDataUrl = async (file) => {
    if (!file || file.size > 25 * 1024 * 1024) throw new Error('Każdy załącznik może mieć maksymalnie 25 MB.');
    const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    const mime = file.type && file.type !== 'application/octet-stream'
      ? file.type
      : ATTACHMENT_MIME_BY_EXTENSION[extension];
    if (!mime) throw new Error(`Typ pliku „${file.name}” nie jest obsługiwany. Wybierz PDF, dokument Office, ZIP, RAR, TXT, CSV lub RTF.`);
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error(`Nie udało się odczytać pliku „${file.name}”.`));
      reader.readAsDataURL(file);
    });
    return dataUrl.replace(/^data:[^;,]+/i, `data:${mime}`);
  };

  const persistSelectedNewsFiles = async (record) => {
    const galleryFiles = Array.from(elements.galleryInput.files).filter((file) => file.type.startsWith('image/'));
    const attachmentFiles = Array.from(elements.attachmentsInput.files);
    const totalBytes = [...galleryFiles, ...attachmentFiles].reduce((sum, file) => sum + file.size, 0);
    if ([...galleryFiles, ...attachmentFiles].some((file) => file.size > 25 * 1024 * 1024)) {
      throw new Error('Pojedynczy plik nie może przekraczać 25 MB.');
    }
    if (totalBytes > 28 * 1024 * 1024) {
      throw new Error('Łączny rozmiar nowych zdjęć i załączników nie może przekraczać 28 MB.');
    }

    for (const file of galleryFiles) {
      const src = await createPersistentCoverDataUrl(file);
      record.gallery.push({
        id: makeId('news-gallery'), name: file.name, type: src.slice(5, src.indexOf(';')),
        size: file.size, src, alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
      });
    }

    for (const file of attachmentFiles) {
      const dataUrl = await readAttachmentAsDataUrl(file);
      record.attachments.push({
        id: makeId('news-attachment'), name: file.name,
        type: dataUrl.slice(5, dataUrl.indexOf(';')), size: file.size, dataUrl
      });
    }
    return record;
  };

  const publishArticle = async () => {
    if (!validateArticle()) return;
    if (!window.ZSTNewsStore) {
      setStatus('Nie załadowano magazynu aktualności. Odśwież stronę i spróbuj ponownie.', 'error');
      return;
    }

    elements.publishButton.disabled = true;
    setStatus('Przygotowywanie artykułu…', 'neutral');
    try {
      publishedAt = editingRecord && isPublished(editingRecord)
        ? (editingRecord.publishedAt || new Date().toISOString())
        : new Date().toISOString();
      elements.dateLabel.textContent = formatDate(publishedAt);
      updateLivePreview();
      const record = getRecord('published');
      const coverFile = elements.coverInput.files[0];
      if (coverFile) record.coverImageUrl = await createPersistentCoverDataUrl(coverFile);
      await persistSelectedNewsFiles(record);
      const savedRecord = window.ZSTNewsStore.publish(record);
      editingRecord = JSON.parse(JSON.stringify(savedRecord));
      existingCoverImageUrl = savedRecord.coverImageUrl || null;
      existingCoverImageMetadata = savedRecord.coverImage || null;
      existingGallery = Array.isArray(savedRecord.gallery) ? savedRecord.gallery.slice() : [];
      existingAttachments = Array.isArray(savedRecord.attachments) ? savedRecord.attachments.slice() : [];
      clearExistingGallery = false;
      clearExistingAttachments = false;
      removeExistingCover = false;
      createdAt = savedRecord.createdAt;
      publishedAt = savedRecord.publishedAt;
      setEditorMode('edit');
      renderArticleList();
      setStatus(
        savedRecord.featured
          ? 'Artykuł został opublikowany i ustawiony jako wyróżniony na stronie głównej.'
          : 'Artykuł został opublikowany lub zaktualizowany. Zapisano treść i przesłane pliki.',
        'success'
      );
      elements.previewContent.replaceChildren(buildArticlePreview());
      if (typeof elements.previewDialog.showModal === 'function') elements.previewDialog.showModal();
    } catch (error) {
      console.error('Article could not be published.', error);
      setStatus(error.message || 'Nie udało się opublikować artykułu na serwerze.', 'error');
    } finally {
      elements.publishButton.disabled = false;
    }
  };

  elements.saveDraft.addEventListener('click', saveDraft);
  elements.previewButton.addEventListener('click', openPreview);
  elements.publishButton.addEventListener('click', publishArticle);

  elements.newArticle.addEventListener('click', () => {
    resetForm();
    elements.title.focus({ preventScroll: true });
    document.querySelector('#news-editor-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  elements.cancelEdit.addEventListener('click', () => {
    resetForm();
    setStatus('Edycja została anulowana. Możesz wybrać inny artykuł lub utworzyć nowy.', 'neutral');
  });

  elements.deleteArticle.addEventListener('click', () => {
    if (!editingRecord) return;
    if (!window.confirm(`Czy na pewno usunąć artykuł „${editingRecord.title}”?`)) return;
    const records = window.ZSTNewsStore.readAll().filter((record) => record.id !== editingRecord.id);
    try {
      window.ZSTNewsStore.saveAll(records);
      resetForm();
      setStatus('Artykuł został usunięty.', 'success');
      renderArticleList();
    } catch (error) {
      console.error('Article could not be deleted.', error);
      setStatus('Nie udało się usunąć artykułu.', 'error');
    }
  });

  elements.recordSearch.addEventListener('input', renderArticleList);
  elements.recordFilter.addEventListener('change', renderArticleList);
  elements.recordList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-news-action]');
    if (!button) return;
    const row = button.closest('[data-news-record-id]');
    const record = window.ZSTNewsStore.readAll().find((item) => item.id === row?.dataset.newsRecordId);
    if (!record) return;

    if (button.dataset.newsAction === 'edit') {
      editArticle(record);
      return;
    }
    if (button.dataset.newsAction === 'feature') {
      const changed = window.ZSTNewsStore.setFeatured(record.id);
      if (changed) {
        renderArticleList();
        setStatus(`Artykuł „${record.title}” został wyróżniony na stronie głównej.`, 'success');
      } else {
        setStatus('Nie można wyróżnić tego wpisu. Najpierw go opublikuj.', 'error');
      }
      return;
    }
    if (button.dataset.newsAction === 'delete') {
      if (!window.confirm(`Czy na pewno usunąć artykuł „${record.title}”?`)) return;
      const records = window.ZSTNewsStore.readAll().filter((item) => item.id !== record.id);
      try {
        window.ZSTNewsStore.saveAll(records);
        if (editingRecord?.id === record.id) resetForm();
        else renderArticleList();
        setStatus('Artykuł został usunięty.', 'success');
      } catch (error) {
        console.error('Article could not be deleted.', error);
        setStatus('Nie udało się usunąć artykułu.', 'error');
      }
    }
  });

  window.addEventListener('zst:news-updated', renderArticleList);
  window.addEventListener('storage', (event) => {
    if (event.key === window.ZSTNewsStore.storageKey) renderArticleList();
  });

  elements.previewClose.addEventListener('click', closePreview);
  elements.previewCloseBottom.addEventListener('click', closePreview);
  elements.previewDialog.addEventListener('click', (event) => {
    if (event.target === elements.previewDialog) closePreview();
  });

  window.addEventListener('beforeunload', clearTemporaryFiles);

  migrateLegacyDraft();
  resetForm();
  renderArticleList();
  updateModuleControls();
  updateLivePreview();
})();
