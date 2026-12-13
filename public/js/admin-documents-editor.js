/* Document manager: one record can point to one uploaded file or one external URL. */
(function initializeDocumentsEditor() {
  'use strict';

  const store = window.ZSTDocumentStore;
  const form = document.getElementById('document-editor-form');
  if (!store || !form) return;

  const elements = {
    id: document.getElementById('document-record-id'),
    title: document.getElementById('document-title'),
    category: document.getElementById('document-category'),
    visible: document.getElementById('document-visible'),
    description: document.getElementById('document-description'),
    sourceType: document.getElementById('document-source-type'),
    fileField: document.getElementById('document-file-field'),
    linkField: document.getElementById('document-link-field'),
    file: document.getElementById('document-file'),
    filePreview: document.getElementById('document-file-preview'),
    fileExtension: document.getElementById('document-file-extension'),
    fileName: document.getElementById('document-file-name'),
    fileSize: document.getElementById('document-file-size'),
    fileClear: document.getElementById('document-file-clear'),
    currentFileHint: document.getElementById('document-current-file-hint'),
    url: document.getElementById('document-url'),
    status: document.getElementById('document-editor-status'),
    saveButton: document.getElementById('document-save-button'),
    resetButton: document.getElementById('document-reset-button'),
    search: document.getElementById('document-record-search'),
    list: document.getElementById('document-record-list'),
    count: document.getElementById('document-record-count'),
    empty: document.getElementById('document-record-empty'),
    panels: Array.from(form.querySelectorAll('.admin-panel'))
  };

  let records = store.readAll();
  let editingRecord = null;

  const formatSize = (bytes) => {
    if (!Number.isFinite(Number(bytes)) || Number(bytes) < 0) return '';
    if (Number(bytes) < 1024) return `${bytes} B`;
    if (Number(bytes) < 1024 * 1024) return `${(Number(bytes) / 1024).toFixed(0)} KB`;
    return `${(Number(bytes) / (1024 * 1024)).toFixed(1)} MB`;
  };
  const getExtension = (name) => {
    const extension = String(name || '').split('.').pop();
    return extension && extension !== name ? extension.slice(0, 5).toUpperCase() : 'FILE';
  };
  const createText = (tagName, className, value) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value || '';
    return element;
  };
  const setStatus = (message, kind = 'neutral') => {
    elements.status.textContent = message;
    elements.status.dataset.status = kind;
  };

  function setFormMode(isEditing) {
    elements.panels.forEach((panel) => {
      panel.classList.toggle('admin-panel--mode-edit', isEditing);
      panel.classList.toggle('admin-panel--mode-add', !isEditing);
      const icon = panel.querySelector('.admin-panel__icon');
      if (icon) {
        icon.classList.toggle('admin-panel__icon--edit', isEditing);
        icon.classList.toggle('admin-panel__icon--add', !isEditing);
      }
    });
  }

  function updateSourceFields() {
    const isFile = elements.sourceType.value === 'file';
    elements.fileField.hidden = !isFile;
    elements.linkField.hidden = isFile;
    elements.url.required = !isFile;
    elements.file.required = isFile && !editingRecord?.fileId;
    if (isFile) elements.url.setCustomValidity('');
    else elements.file.setCustomValidity('');
  }

  function updateFilePreview(file, savedRecord = null) {
    if (file) {
      elements.fileExtension.textContent = getExtension(file.name);
      elements.fileName.textContent = file.name;
      elements.fileSize.textContent = formatSize(file.size);
      elements.filePreview.hidden = false;
      elements.currentFileHint.hidden = true;
      return;
    }
    if (savedRecord?.fileId) {
      elements.fileExtension.textContent = getExtension(savedRecord.fileName);
      elements.fileName.textContent = savedRecord.fileName || 'Zapisany plik';
      elements.fileSize.textContent = formatSize(savedRecord.fileSize);
      elements.filePreview.hidden = false;
      elements.currentFileHint.hidden = false;
      return;
    }
    elements.filePreview.hidden = true;
    elements.currentFileHint.hidden = true;
  }

  function resetForm() {
    form.reset();
    editingRecord = null;
    elements.id.value = '';
    setFormMode(false);
    elements.sourceType.value = 'file';
    elements.visible.value = 'true';
    elements.saveButton.innerHTML = 'Dodaj dokument <span aria-hidden="true">→</span>';
    elements.file.required = true;
    updateFilePreview(null);
    updateSourceFields();
    setStatus('Uzupełnij wymagane pola, a następnie zapisz dokument.');
    renderList();
  }

  function editRecord(record) {
    editingRecord = record;
    setFormMode(true);
    elements.id.value = record.id;
    elements.title.value = record.title || '';
    elements.category.value = record.category || 'school';
    elements.visible.value = String(record.visible !== false);
    elements.description.value = record.description || '';
    elements.sourceType.value = record.sourceType === 'link' ? 'link' : 'file';
    elements.url.value = record.externalUrl || '';
    elements.file.value = '';
    updateFilePreview(null, record);
    updateSourceFields();
    elements.saveButton.innerHTML = 'Zapisz zmiany <span aria-hidden="true">→</span>';
    setStatus(`Edytujesz: ${record.title}`, 'neutral');
    elements.title.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderList();
  }

  function renderList() {
    records = store.readAll();
    const query = elements.search.value.trim().toLocaleLowerCase('pl-PL');
    const filtered = records.filter((record) => `${record.title} ${record.description} ${store.categories[record.category] || ''} ${record.fileName || ''}`.toLocaleLowerCase('pl-PL').includes(query));
    elements.list.replaceChildren();
    filtered.forEach((record) => {
      const row = document.createElement('article');
      row.className = 'document-admin-row';
      row.dataset.documentId = record.id;
      const icon = createText('span', 'document-admin-row__icon', record.sourceType === 'link' ? 'LINK' : record.sourceType === 'placeholder' ? 'FILE' : getExtension(record.fileName));
      const content = document.createElement('div');
      content.className = 'document-admin-row__content';
      content.append(createText('strong', '', record.title));
      content.append(createText('span', '', `${store.categories[record.category] || 'Pozostałe'} · ${record.sourceType === 'link' ? 'Link' : record.sourceType === 'file' ? 'Plik' : 'Przykład'}`));
      if (record.isDemo) content.append(createText('span', 'document-admin-row__status document-admin-row__status--demo', 'Dane demonstracyjne'));
      else content.append(createText('span', `document-admin-row__status${record.visible === false ? ' document-admin-row__status--hidden' : ''}`, record.visible === false ? 'Ukryty' : 'Widoczny'));

      const actions = document.createElement('div');
      actions.className = 'document-admin-row__actions';
      const edit = createText('button', 'admin-icon-button', '✎');
      edit.type = 'button'; edit.dataset.documentAction = 'edit'; edit.setAttribute('aria-label', `Edytuj: ${record.title}`); edit.title = 'Edytuj';
      const toggle = createText('button', 'admin-icon-button', record.visible === false ? '◉' : '◌');
      toggle.type = 'button'; toggle.dataset.documentAction = 'toggle'; toggle.setAttribute('aria-label', record.visible === false ? 'Pokaż dokument' : 'Ukryj dokument'); toggle.title = record.visible === false ? 'Pokaż' : 'Ukryj';
      const remove = createText('button', 'admin-icon-button admin-icon-button--danger', '×');
      remove.type = 'button'; remove.dataset.documentAction = 'delete'; remove.setAttribute('aria-label', `Usuń: ${record.title}`); remove.title = 'Usuń';
      actions.append(edit, toggle, remove);
      row.append(icon, content, actions);
      elements.list.append(row);
    });
    elements.count.textContent = `Pozycje w katalogu: ${filtered.length} / ${records.length}`;
    elements.empty.hidden = filtered.length > 0;
  }

  function validateForm() {
    if (!elements.title.value.trim()) {
      elements.title.setCustomValidity('Podaj nazwę dokumentu.');
      elements.title.reportValidity();
      elements.title.setCustomValidity('');
      elements.title.focus();
      return false;
    }
    if (elements.sourceType.value === 'file') {
      if (!elements.file.files[0] && !editingRecord?.fileId) {
        setStatus('Wybierz plik z komputera.', 'error');
        elements.file.click();
        return false;
      }
      if (elements.file.files[0] && elements.file.files[0].size > 25 * 1024 * 1024) {
        setStatus('Plik przekracza limit 25 MB. Wybierz mniejszy plik.', 'error');
        return false;
      }
    } else {
      let parsedUrl;
      try { parsedUrl = new URL(elements.url.value.trim()); } catch { parsedUrl = null; }
      if (!parsedUrl || !['http:', 'https:'].includes(parsedUrl.protocol)) {
        elements.url.setCustomValidity('Podaj poprawny adres http:// lub https://.');
        elements.url.reportValidity();
        elements.url.setCustomValidity('');
        elements.url.focus();
        return false;
      }
    }
    return true;
  }

  async function saveRecord(event) {
    event.preventDefault();
    if (!validateForm()) return;
    const now = new Date().toISOString();
    const record = {
      id: editingRecord?.id || store.createId(),
      title: elements.title.value.trim(),
      description: elements.description.value.trim(),
      category: elements.category.value,
      visible: elements.visible.value === 'true',
      sourceType: elements.sourceType.value,
      externalUrl: elements.sourceType.value === 'link' ? elements.url.value.trim() : '',
      createdAt: editingRecord?.createdAt || now
    };
    const wasEditing = Boolean(editingRecord);
    elements.saveButton.disabled = true;
    setStatus('Zapisywanie dokumentu…');
    try {
      await store.saveDocument(record, elements.file.files[0] || null);
      resetForm();
      setStatus(
        wasEditing ? 'Zmiany zostały zapisane. Biblioteka dokumentów została zaktualizowana.' : 'Dokument został dodany do biblioteki.',
        'success'
      );
      renderList();
    } catch (error) {
      console.error('Document could not be saved.', error);
      setStatus(error.message || 'Nie udało się zapisać dokumentu.', 'error');
    } finally {
      elements.saveButton.disabled = false;
    }
  }

  elements.sourceType.addEventListener('change', updateSourceFields);
  elements.file.addEventListener('change', () => updateFilePreview(elements.file.files[0] || null, editingRecord));
  elements.fileClear.addEventListener('click', () => {
    elements.file.value = '';
    updateFilePreview(null, editingRecord);
    elements.file.required = elements.sourceType.value === 'file' && !editingRecord?.fileId;
  });
  form.addEventListener('submit', saveRecord);
  elements.resetButton.addEventListener('click', resetForm);
  elements.search.addEventListener('input', renderList);
  elements.list.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-document-action]');
    if (!button) return;
    const row = button.closest('[data-document-id]');
    const record = records.find((item) => item.id === row?.dataset.documentId);
    if (!record) return;
    const action = button.dataset.documentAction;
    if (action === 'edit') editRecord(record);
    if (action === 'toggle') {
      try {
        store.saveAll(records.map((item) => item.id === record.id ? { ...item, visible: item.visible === false } : item));
        setStatus(record.visible === false ? 'Dokument jest teraz widoczny na stronie.' : 'Dokument został ukryty na stronie.', 'success');
        renderList();
      } catch (error) {
        setStatus('Nie udało się zmienić widoczności dokumentu.', 'error');
      }
    }
    if (action === 'delete') {
      const confirmed = window.confirm(`Czy na pewno usunąć dokument „${record.title}”?`);
      if (!confirmed) return;
      try {
        await store.removeDocument(record.id);
        if (editingRecord?.id === record.id) resetForm();
        setStatus('Dokument został usunięty z katalogu serwerowego.', 'success');
        renderList();
      } catch (error) {
        setStatus(error.message || 'Nie udało się usunąć dokumentu.', 'error');
      }
    }
  });
  window.addEventListener('storage', (event) => { if (event.key === store.storageKey) renderList(); });
  window.addEventListener('zst:documents-updated', renderList);

  setFormMode(false);
  updateSourceFields();
  renderList();
})();
