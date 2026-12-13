/* Staff-card editor. In server mode records are stored centrally by the Node.js server. */
(function initializeStaffEditor() {
  'use strict';

  const store = window.ZSTStaffStore;
  const form = document.getElementById('staff-editor-form');
  if (!store || !form) return;

  const fields = {
    firstName: document.getElementById('staff-first-name'),
    lastName: document.getElementById('staff-last-name'),
    category: document.getElementById('staff-category'),
    managementRole: document.getElementById('staff-management-role'),
    description: document.getElementById('staff-description'),
    photo: document.getElementById('staff-photo-input')
  };

  const elements = {
    list: document.getElementById('staff-record-list'),
    search: document.getElementById('staff-list-search'),
    filter: document.getElementById('staff-list-filter'),
    title: document.getElementById('staff-form-title'),
    mode: document.getElementById('staff-editor-mode'),
    formIcon: document.getElementById('staff-form-icon'),
    formPanel: document.getElementById('staff-editor-panel'),
    managementRoleField: document.getElementById('staff-management-role-field'),
    descriptionCounter: document.getElementById('staff-description-counter'),
    toast: document.getElementById('staff-editor-toast'),
    id: document.getElementById('staff-record-id'),
    preview: document.getElementById('staff-photo-preview'),
    previewImage: document.getElementById('staff-photo-preview-image'),
    previewName: document.getElementById('staff-photo-file-name'),
    removePhoto: document.getElementById('staff-photo-remove'),
    reset: document.getElementById('staff-form-reset'),
    status: document.getElementById('staff-editor-status'),
    save: document.getElementById('staff-save-button'),
    add: document.getElementById('staff-add-button')
  };

  const placeholderPhotos = {
    management: 'assets/images/staff/staff-placeholder-green.svg',
    teachers: 'assets/images/staff/staff-placeholder-red.svg',
    trainingManager: 'assets/images/staff/staff-placeholder-yellow.svg'
  };

  let records = store.readAll();
  let selectedPhoto = null;
  let currentPhotoName = '';
  let toastTimer = null;

  const managementRoleLabels = {
    director: 'Dyrektor',
    deputyDirector: 'Wicedyrektor'
  };

  function showStatus(message, type = 'success') {
    if (!elements.status) return;
    elements.status.textContent = message;
    elements.status.dataset.status = type;
    elements.status.hidden = false;
  }

  function clearStatus() {
    if (!elements.status) return;
    elements.status.hidden = true;
    elements.status.textContent = '';
    delete elements.status.dataset.status;
  }

  function showToast(message, type = 'success') {
    if (!elements.toast) return;
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.dataset.status = type;
    elements.toast.hidden = false;
    toastTimer = window.setTimeout(() => {
      elements.toast.hidden = true;
    }, 4200);
  }

  function updateDescriptionCounter() {
    if (!elements.descriptionCounter) return;
    const length = fields.description.value.length;
    elements.descriptionCounter.textContent = `${length} / 700`;
    elements.descriptionCounter.dataset.limit = length >= 650 ? 'near' : 'normal';
  }

  function updateManagementRoleField() {
    const isManagement = fields.category.value === 'management';
    elements.managementRoleField.hidden = !isManagement;
    fields.managementRole.required = isManagement;
    if (!isManagement) fields.managementRole.value = '';
  }

  function setFormMode(mode) {
    const isEditing = mode === 'edit';
    elements.title.textContent = isEditing ? 'Edytuj kartę pracownika' : 'Dodaj kartę pracownika';
    elements.mode.textContent = isEditing ? 'EDYCJA WPISU' : 'NOWY WPIS';
    elements.save.textContent = isEditing ? 'Zapisz zmiany' : 'Dodaj kartę';
    elements.formPanel?.classList.toggle('admin-panel--mode-edit', isEditing);
    elements.formPanel?.classList.toggle('admin-panel--mode-add', !isEditing);
    if (elements.formIcon) {
      elements.formIcon.textContent = isEditing ? '✎' : '＋';
      elements.formIcon.classList.toggle('admin-panel__icon--edit', isEditing);
      elements.formIcon.classList.toggle('admin-panel__icon--add', !isEditing);
    }
  }

  function getPlaceholder(category) {
    return placeholderPhotos[category] || placeholderPhotos.management;
  }

  function resolveAdminImagePath(path) {
    if (typeof path !== 'string' || !path) return '';
    const normalized = path.replace(/^\/assets\//, 'assets/');
    return normalized.startsWith('assets/') ? `../${normalized}` : normalized;
  }

  function isPlaceholderPhoto(photo) {
    return typeof photo === 'string' && photo.includes('staff-placeholder-');
  }

  function formatCategory(category) {
    return store.getCategoryLabel(category);
  }

  function escapeText(value) {
    return String(value || '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function renderList() {
    const query = (elements.search?.value || '').trim().toLocaleLowerCase('pl-PL');
    const categoryFilter = elements.filter?.value || 'all';

    const matching = records.filter((person) => {
      const matchesCategory = categoryFilter === 'all' || person.category === categoryFilter;
      const fullText = `${person.firstName} ${person.lastName} ${person.description} ${formatCategory(person.category)}`.toLocaleLowerCase('pl-PL');
      return matchesCategory && fullText.includes(query);
    }).sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'pl'));

    if (!elements.list) return;
    elements.list.replaceChildren();

    matching.forEach((person) => {
      const item = document.createElement('article');
      item.className = 'staff-record';
      item.dataset.staffRecord = '';
      item.dataset.staffId = person.id;

      const image = document.createElement('img');
      image.className = 'staff-record__image';
      image.src = resolveAdminImagePath(person.photo || getPlaceholder(person.category));
      image.alt = '';
      image.loading = 'lazy';

      const copy = document.createElement('div');
      copy.className = 'staff-record__copy';
      const heading = document.createElement('h3');
      heading.textContent = `${person.firstName} ${person.lastName}`;
      const category = document.createElement('span');
      category.className = 'staff-record__category';
      category.textContent = formatCategory(person.category);
      const role = document.createElement('span');
      role.className = 'staff-record__role';
      role.textContent = person.category === 'management'
        ? (managementRoleLabels[person.managementRole] || 'Funkcja do uzupełnienia')
        : '';
      role.hidden = !role.textContent;
      const description = document.createElement('p');
      description.textContent = person.description || 'Brak opisu.';
      const status = document.createElement('span');
      status.className = 'staff-record__status';
      status.textContent = person.isDemo ? 'Dane demonstracyjne' : (person.isPartial ? 'Informacje częściowe' : 'Wpis użytkownika');
      copy.append(heading, category, role, description, status);

      const actions = document.createElement('div');
      actions.className = 'staff-record__actions';
      const editButton = document.createElement('button');
      editButton.className = 'button button--secondary button--small';
      editButton.type = 'button';
      editButton.dataset.staffAction = 'edit';
      editButton.dataset.staffId = person.id;
      editButton.textContent = 'Edytuj';
      const deleteButton = document.createElement('button');
      deleteButton.className = 'button button--small button--danger-outline';
      deleteButton.type = 'button';
      deleteButton.dataset.staffAction = 'delete';
      deleteButton.dataset.staffId = person.id;
      deleteButton.textContent = 'Usuń';
      actions.append(editButton, deleteButton);

      item.append(image, copy, actions);
      elements.list.append(item);
    });

    const empty = document.getElementById('staff-list-empty');
    if (empty) empty.hidden = matching.length > 0;
    const count = document.getElementById('staff-record-count');
    if (count) count.textContent = `${matching.length} ${matching.length === 1 ? 'karta' : 'kart'}`;
  }

  function setPhotoPreview(photo, name = 'Zdjęcie pracownika') {
    if (!photo) {
      elements.preview.hidden = true;
      elements.previewImage.removeAttribute('src');
      elements.previewName.textContent = '';
      return;
    }
    elements.previewImage.src = resolveAdminImagePath(photo);
    elements.previewName.textContent = name;
    elements.preview.hidden = false;
  }

  function resetForm() {
    form.reset();
    elements.id.value = '';
    selectedPhoto = null;
    currentPhotoName = '';
    setPhotoPreview('');
    setFormMode('add');
    updateManagementRoleField();
    updateDescriptionCounter();
    clearStatus();
  }

  function editRecord(id) {
    const person = records.find((item) => item.id === id);
    if (!person) return;

    elements.id.value = person.id;
    fields.firstName.value = person.firstName || '';
    fields.lastName.value = person.lastName || '';
    fields.category.value = person.category || '';
    fields.managementRole.value = person.managementRole || '';
    updateManagementRoleField();
    fields.description.value = person.description || '';
    updateDescriptionCounter();
    selectedPhoto = person.photo || null;
    currentPhotoName = person.photoName || '';
    setPhotoPreview(selectedPhoto || getPlaceholder(person.category), currentPhotoName || 'Aktualne zdjęcie / placeholder');
    setFormMode('edit');
    clearStatus();
    document.getElementById('staff-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fields.firstName.focus({ preventScroll: true });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Nie udało się odczytać wybranego zdjęcia.'));
      reader.readAsDataURL(file);
    });
  }

  async function compressImage(file) {
    if (!file.type.startsWith('image/')) {
      throw new Error('Wybierz plik graficzny.');
    }
    if (file.size > 12 * 1024 * 1024) {
      throw new Error('Wybrane zdjęcie jest zbyt duże. Maksymalny rozmiar pliku źródłowego to 12 MB.');
    }

    if (typeof createImageBitmap !== 'function') {
      return readFileAsDataUrl(file);
    }

    const bitmap = await createImageBitmap(file);
    const maxWidth = 720;
    const maxHeight = 900;
    const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Nie można przygotować podglądu zdjęcia.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();

    const compressed = canvas.toDataURL('image/webp', 0.76);
    return compressed.startsWith('data:image/webp') ? compressed : canvas.toDataURL('image/jpeg', 0.78);
  }

  fields.category.addEventListener('change', () => {
    updateManagementRoleField();
    if (!selectedPhoto || isPlaceholderPhoto(selectedPhoto)) {
      selectedPhoto = getPlaceholder(fields.category.value);
      currentPhotoName = '';
      setPhotoPreview(selectedPhoto, 'Neutralny placeholder zdjęcia');
    }
  });

  fields.photo.addEventListener('change', async () => {
    const file = fields.photo.files?.[0];
    if (!file) return;

    try {
      selectedPhoto = await compressImage(file);
      currentPhotoName = file.name;
      setPhotoPreview(selectedPhoto, `${file.name} · zdjęcie zoptymalizowane do podglądu`);
      clearStatus();
    } catch (error) {
      fields.photo.value = '';
      showStatus(error.message || 'Nie udało się wczytać zdjęcia.', 'error');
    }
  });

  elements.removePhoto.addEventListener('click', () => {
    selectedPhoto = null;
    currentPhotoName = '';
    fields.photo.value = '';
    setPhotoPreview('');
    clearStatus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearStatus();

    if (!form.reportValidity()) return;

    const firstName = fields.firstName.value.trim();
    const lastName = fields.lastName.value.trim();
    const category = fields.category.value;
    const description = fields.description.value.trim();
    const existingId = elements.id.value;
    const existing = records.find((item) => item.id === existingId);
    const timestamp = new Date().toISOString();

    const resolvedPhoto = isPlaceholderPhoto(selectedPhoto)
      ? getPlaceholder(category)
      : (selectedPhoto || getPlaceholder(category));

    const record = {
      id: existingId || store.createId(),
      firstName,
      lastName,
      category,
      managementRole: category === 'management' ? fields.managementRole.value : '',
      description,
      photo: resolvedPhoto,
      photoName: currentPhotoName,
      isDemo: false,
      isPartial: false,
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp
    };

    const nextRecords = existing
      ? records.map((item) => item.id === existingId ? record : item)
      : [...records, record];

    try {
      store.saveAll(nextRecords);
      records = nextRecords;
      renderList();
      resetForm();
      const successMessage = existing ? 'Zapisano zmiany w karcie pracownika.' : 'Dodano nową kartę pracownika.';
      showStatus(successMessage);
      showToast(successMessage);
    } catch (error) {
      showStatus('Nie udało się zapisać danych. Serwer odrzucił zapis. Spróbuj wybrać mniejsze zdjęcie.', 'error');
      showToast('Nie udało się zapisać karty pracownika.', 'error');
      console.error('Unable to persist staff data.', error);
    }
  });

  elements.list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-staff-action]');
    if (!button) return;
    const id = button.dataset.staffId;
    if (button.dataset.staffAction === 'edit') {
      editRecord(id);
      return;
    }
    if (button.dataset.staffAction === 'delete') {
      const person = records.find((item) => item.id === id);
      if (!person || !window.confirm(`Czy na pewno usunąć kartę: ${person.firstName} ${person.lastName}?`)) return;
      const nextRecords = records.filter((item) => item.id !== id);
      try {
        store.saveAll(nextRecords);
        records = nextRecords;
        renderList();
        if (elements.id.value === id) resetForm();
        showStatus('Kartę usunięto z listy.');
        showToast('Usunięto kartę pracownika.');
      } catch (error) {
        showStatus('Nie udało się zapisać zmian na serwerze.', 'error');
        showToast('Nie udało się usunąć karty pracownika.', 'error');
      }
    }
  });

  fields.description.addEventListener('input', updateDescriptionCounter);
  elements.search.addEventListener('input', renderList);
  elements.filter.addEventListener('change', renderList);
  elements.reset.addEventListener('click', resetForm);
  elements.add.addEventListener('click', () => {
    resetForm();
    document.getElementById('staff-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fields.firstName.focus({ preventScroll: true });
  });

  renderList();
  resetForm();
})();
