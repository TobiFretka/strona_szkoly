/* Local prototype editor for education directions. */
(function initializeDirectionsEditor() {
  'use strict';

  const store = window.ZSTDirectionStore;
  const media = window.ZSTSiteMedia;
  const serverMode = Boolean(window.ZSTServerBridge?.enabled);
  if (!store || (!media && !serverMode)) return;

  const elements = {
    form: document.getElementById('direction-editor-form'),
    recordId: document.getElementById('direction-record-id'),
    name: document.getElementById('direction-name'),
    level: document.getElementById('direction-level'),
    code: document.getElementById('direction-code'),
    imageInput: document.getElementById('direction-image-input'),
    imagePreview: document.getElementById('direction-image-preview'),
    imagePreviewImage: document.getElementById('direction-image-preview-image'),
    imageFileName: document.getElementById('direction-image-file-name'),
    imageRemove: document.getElementById('direction-image-remove'),
    recruitmentPoints: document.getElementById('direction-recruitment-points'),
    recruitmentYear: document.getElementById('direction-recruitment-year'),
    summary: document.getElementById('direction-summary'),
    description: document.getElementById('direction-description'),
    qualifications: document.getElementById('direction-qualifications'),
    learningAreas: document.getElementById('direction-learning-areas'),
    careerPaths: document.getElementById('direction-career-paths'),
    verification: document.getElementById('direction-verification'),
    visible: document.getElementById('direction-visible'),
    search: document.getElementById('direction-record-search'),
    filter: document.getElementById('direction-record-filter'),
    list: document.getElementById('direction-record-list'),
    count: document.getElementById('direction-record-count'),
    empty: document.getElementById('direction-list-empty'),
    addButton: document.getElementById('direction-add-button'),
    resetButton: document.getElementById('direction-reset-button'),
    deleteButton: document.getElementById('direction-delete-button'),
    saveButton: document.getElementById('direction-save-button'),
    mode: document.getElementById('direction-editor-mode'),
    formTitle: document.getElementById('direction-form-title'),
    formIcon: document.getElementById('direction-form-icon'),
    formPanel: document.getElementById('direction-form-panel'),
    counter: document.getElementById('direction-description-counter'),
    toast: document.getElementById('direction-editor-toast')
  };

  let records = store.readAll();
  let editingId = null;
  let toastTimer = null;
  let currentImagePath = '';
  let currentImageId = '';
  let selectedImageBlob = null;
  let selectedImageName = '';
  let previewObjectUrl = null;

  function setToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.dataset.type = type;
    elements.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { elements.toast.hidden = true; }, 3200);
  }

  function parseLines(value) {
    return String(value || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  function toLines(values) {
    return Array.isArray(values) ? values.join('\n') : '';
  }

  function updateCounter() {
    const length = elements.description.value.length;
    elements.counter.textContent = `${length} / 1000`;
    elements.counter.classList.toggle('is-near-limit', length >= 900);
  }

  function adminImagePath(path) {
    if (!path) return '';
    return /^(assets\/|\.\.\/|\.\/)/i.test(path) && !path.startsWith('../')
      ? `../${path.replace(/^\.\//, '')}`
      : path;
  }

  function clearPreviewObjectUrl() {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  async function showImagePreview() {
    clearPreviewObjectUrl();
    let source = '';
    try {
      if (selectedImageBlob) {
        previewObjectUrl = URL.createObjectURL(selectedImageBlob);
        source = previewObjectUrl;
      } else if (currentImageId && media) {
        source = await media.getObjectURL(currentImageId);
        previewObjectUrl = source || null;
      } else if (currentImagePath) {
        source = adminImagePath(currentImagePath);
      }
    } catch (error) {
      console.warn('Direction image preview could not be loaded.', error);
    }
    elements.imagePreview.hidden = !source;
    elements.imagePreviewImage.src = source;
    elements.imageFileName.textContent = selectedImageName || (currentImageId ? 'Zapisane zdjęcie' : (currentImagePath ? 'Zdjęcie z zasobów projektu' : 'Wybrane zdjęcie'));
  }

  async function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Nie udało się przygotować zdjęcia do wysłania na serwer.'));
      reader.readAsDataURL(blob);
    });
  }

  async function optimizeDirectionImage(file) {
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Wybierz zdjęcie JPG, PNG lub WEBP.');
    if (file.size > 12 * 1024 * 1024) throw new Error('Plik jest zbyt duży (maks. 12 MB przed optymalizacją).');
    const sourceUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('Nie udało się odczytać wybranego zdjęcia.'));
        image.src = sourceUrl;
      });
      const scale = Math.min(1, 1200 / image.width, 900 / image.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Przeglądarka nie obsługuje optymalizacji zdjęć.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Nie udało się przygotować zdjęcia.')), 'image/webp', 0.82);
      });
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  }

  function resetForm() {
    editingId = null;
    elements.form.reset();
    elements.recordId.value = '';
    elements.level.value = 'technikum';
    elements.imageInput.value = '';
    currentImagePath = '';
    currentImageId = '';
    selectedImageBlob = null;
    selectedImageName = '';
    showImagePreview();
    elements.verification.value = 'review';
    elements.visible.checked = true;
    elements.recruitmentPoints.value = '';
    elements.recruitmentYear.value = '';
    elements.recruitmentYear.required = false;
    elements.recruitmentYear.setCustomValidity('');
    elements.mode.textContent = 'NOWY WPIS';
    elements.formTitle.textContent = 'Dodaj kierunek';
    elements.formIcon.textContent = '＋';
    elements.formIcon.classList.toggle('admin-panel__icon--add', true);
    elements.formIcon.classList.toggle('admin-panel__icon--edit', false);
    elements.formPanel.classList.toggle('admin-panel--mode-add', true);
    elements.formPanel.classList.toggle('admin-panel--mode-edit', false);
    elements.saveButton.textContent = 'Dodaj kierunek';
    elements.deleteButton.hidden = true;
    updateCounter();
  }

  function fillForm(record) {
    editingId = record.id;
    elements.recordId.value = record.id;
    elements.name.value = record.name || '';
    elements.level.value = record.level || 'technikum';
    elements.code.value = record.code || '';
    currentImagePath = record.image || '';
    currentImageId = record.imageId || '';
    selectedImageBlob = null;
    selectedImageName = '';
    elements.imageInput.value = '';
    showImagePreview();
    elements.recruitmentPoints.value = record.recruitmentPoints ?? '';
    elements.recruitmentYear.value = record.recruitmentYear || '';
    elements.recruitmentYear.required = record.recruitmentPoints !== null && record.recruitmentPoints !== undefined;
    elements.recruitmentYear.setCustomValidity('');
    elements.summary.value = record.summary || '';
    elements.description.value = record.description || '';
    elements.qualifications.value = toLines(record.qualifications);
    elements.learningAreas.value = toLines(record.learningAreas);
    elements.careerPaths.value = toLines(record.careerPaths);
    elements.verification.value = record.verificationStatus || 'review';
    elements.visible.checked = record.visible !== false;
    elements.mode.textContent = 'EDYCJA WPISU';
    elements.formTitle.textContent = 'Edytuj kierunek';
    elements.formIcon.textContent = '✎';
    elements.formIcon.classList.toggle('admin-panel__icon--add', false);
    elements.formIcon.classList.toggle('admin-panel__icon--edit', true);
    elements.formPanel.classList.toggle('admin-panel--mode-add', false);
    elements.formPanel.classList.toggle('admin-panel--mode-edit', true);
    elements.saveButton.textContent = 'Zapisz zmiany';
    elements.deleteButton.hidden = false;
    updateCounter();
    elements.formTitle.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderList() {
    const query = elements.search.value.trim().toLocaleLowerCase('pl');
    const filter = elements.filter.value;
    const filtered = records.filter((record) => {
      const matchesLevel = filter === 'all' || record.level === filter;
      const matchesQuery = [record.name, record.summary, record.description].join(' ').toLocaleLowerCase('pl').includes(query);
      return matchesLevel && matchesQuery;
    });

    elements.list.replaceChildren();
    filtered.forEach((record) => {
      const item = document.createElement('article');
      item.className = 'direction-record';
      item.dataset.directionId = record.id;

      if (record.image || record.imageId) {
        const thumb = document.createElement('div');
        thumb.className = 'direction-record__thumb';
        const image = document.createElement('img');
        image.alt = '';
        image.loading = 'lazy';
        thumb.append(image);
        item.append(thumb);
        const srcPromise = record.imageId && media ? media.getObjectURL(record.imageId) : Promise.resolve(adminImagePath(record.image));
        srcPromise.then((src) => { if (src) image.src = src; else thumb.textContent = 'ZST'; }).catch(() => { thumb.textContent = 'ZST'; });
      }

      const main = document.createElement('div');
      main.className = 'direction-record__main';
      const title = document.createElement('strong');
      title.textContent = record.name || 'Bez nazwy';
      const meta = document.createElement('span');
      const recruitmentMeta = record.recruitmentPoints !== null && record.recruitmentPoints !== undefined && record.recruitmentYear
        ? ` · Próg: ${Number(record.recruitmentPoints).toLocaleString('pl-PL')} pkt (${record.recruitmentYear})`
        : ' · Próg punktowy: do uzupełnienia';
      meta.textContent = `${store.getLevelLabel(record.level)} · ${record.verificationStatus === 'verified' ? 'Potwierdzony' : 'Do potwierdzenia'}${record.visible === false ? ' · Ukryty' : ''}${recruitmentMeta}`;
      main.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'direction-record__actions';
      const edit = document.createElement('button');
      edit.className = 'admin-icon-button';
      edit.type = 'button';
      edit.textContent = '✎';
      edit.setAttribute('aria-label', `Edytuj ${record.name}`);
      edit.addEventListener('click', () => fillForm(record));
      actions.append(edit);

      item.append(main, actions);
      elements.list.append(item);
    });

    elements.count.textContent = `${filtered.length} / ${records.length}`;
    elements.empty.hidden = filtered.length > 0;
  }

  elements.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    elements.recruitmentYear.required = elements.recruitmentPoints.value.trim() !== '';
    if (elements.recruitmentYear.required && !elements.recruitmentYear.value.trim()) {
      elements.recruitmentYear.setCustomValidity('Podaj rok rekrutacji, którego dotyczy próg punktowy.');
    } else {
      elements.recruitmentYear.setCustomValidity('');
    }
    if (!elements.form.reportValidity()) return;

    const name = elements.name.value.trim();
    const now = new Date().toISOString();
    const current = editingId ? records.find((record) => record.id === editingId) : null;
    const record = {
      id: editingId || store.createId(),
      slug: store.createSlug(name),
      name,
      level: elements.level.value,
      code: elements.code.value.trim().toUpperCase(),
      image: currentImagePath,
      imageId: currentImageId,
      recruitmentPoints: elements.recruitmentPoints.value.trim() === '' ? null : Number(elements.recruitmentPoints.value),
      recruitmentYear: elements.recruitmentYear.value.trim(),
      summary: elements.summary.value.trim(),
      description: elements.description.value.trim(),
      qualifications: parseLines(elements.qualifications.value),
      learningAreas: parseLines(elements.learningAreas.value),
      careerPaths: parseLines(elements.careerPaths.value),
      verificationStatus: elements.verification.value,
      visible: elements.visible.checked,
      createdAt: current ? current.createdAt : now,
      updatedAt: now
    };

    try {
      if (selectedImageBlob) {
        if (serverMode) {
          record.image = await blobToDataUrl(selectedImageBlob);
          record.imageId = '';
        } else {
          const nextImageId = `direction-image-${store.createId()}`;
          await media.saveImage(nextImageId, selectedImageBlob, selectedImageName || 'direction.webp');
          record.image = '';
          record.imageId = nextImageId;
        }
      }

      const nextRecords = current
        ? records.map((item) => item.id === editingId ? record : item)
        : [record, ...records];
      store.saveAll(nextRecords);
      if (!serverMode && current?.imageId && current.imageId !== record.imageId) await media.deleteImage(current.imageId);
      records = nextRecords;
      currentImagePath = record.image;
      currentImageId = record.imageId;
      selectedImageBlob = null;
      selectedImageName = '';
      renderList();
      resetForm();
      setToast(current ? 'Zmiany kierunku zostały zapisane.' : 'Kierunek został dodany.');
    } catch (error) {
      console.error('Direction record could not be saved.', error);
      setToast(error.message || 'Nie udało się zapisać danych na serwerze. Sprawdź rozmiar zdjęcia i spróbuj ponownie.', 'error');
    }
  });

  elements.deleteButton.addEventListener('click', async () => {
    if (!editingId) return;
    const record = records.find((item) => item.id === editingId);
    if (!record || !window.confirm(`Czy na pewno usunąć kierunek „${record.name}”?`)) return;

    records = records.filter((item) => item.id !== editingId);
    try {
      store.saveAll(records);
      if (!serverMode && record.imageId) await media.deleteImage(record.imageId);
      renderList();
      resetForm();
      setToast('Kierunek został usunięty.');
    } catch (error) {
      console.error('Direction record could not be deleted.', error);
      setToast('Nie udało się usunąć kierunku.', 'error');
    }
  });

  elements.addButton.addEventListener('click', () => {
    resetForm();
    elements.name.focus();
  });
  elements.resetButton.addEventListener('click', resetForm);
  elements.description.addEventListener('input', updateCounter);
  elements.recruitmentPoints.addEventListener('input', () => {
    elements.recruitmentYear.required = elements.recruitmentPoints.value.trim() !== '';
    if (!elements.recruitmentYear.required) elements.recruitmentYear.setCustomValidity('');
  });
  elements.recruitmentYear.addEventListener('input', () => elements.recruitmentYear.setCustomValidity(''));
  elements.imageInput.addEventListener('change', async () => {
    const file = elements.imageInput.files?.[0];
    if (!file) return;
    try {
      selectedImageBlob = await optimizeDirectionImage(file);
      selectedImageName = file.name;
      currentImagePath = '';
      currentImageId = '';
      await showImagePreview();
    } catch (error) {
      elements.imageInput.value = '';
      setToast(error.message || 'Nie udało się przygotować zdjęcia.', 'error');
    }
  });
  elements.imageRemove.addEventListener('click', () => {
    currentImagePath = '';
    currentImageId = '';
    selectedImageBlob = null;
    selectedImageName = '';
    elements.imageInput.value = '';
    showImagePreview();
  });
  elements.search.addEventListener('input', renderList);
  elements.filter.addEventListener('change', renderList);

  window.addEventListener('storage', (event) => {
    if (event.key !== store.storageKey) return;
    records = store.readAll();
    renderList();
  });

  resetForm();
  renderList();
})();
