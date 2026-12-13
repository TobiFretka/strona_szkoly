/* Student hub editor. Council profiles use the same visual card system as staff profiles. */
(function initializeStudentEditor() {
  'use strict';

  const store = window.ZSTStudentHubStore;
  const form = document.getElementById('student-hub-form');
  if (!store || !form) return;

  const byId = (id) => document.getElementById(id);
  const fields = {
    year: byId('student-school-year'),
    position: byId('council-position'),
    firstName: byId('council-first-name'),
    lastName: byId('council-last-name'),
    description: byId('council-description'),
    photo: byId('council-photo-input'),
    verified: byId('council-verified'),
    guidance: byId('career-guidance-text')
  };
  const elements = {
    councilList: byId('student-council-editor-list'),
    councilSearch: byId('council-list-search'),
    councilCount: byId('student-council-count'),
    councilEmpty: byId('student-council-list-empty'),
    councilPanel: byId('council-member-editor-panel'),
    councilId: byId('council-record-id'),
    councilTitle: byId('council-form-title'),
    councilMode: byId('council-form-mode'),
    councilIcon: byId('council-form-icon'),
    councilSave: byId('council-member-save'),
    councilStatus: byId('council-form-status'),
    councilPreview: byId('council-photo-preview'),
    councilPreviewImage: byId('council-photo-preview-image'),
    councilPreviewName: byId('council-photo-file-name'),
    councilPhotoPickerStatus: byId('council-photo-picker-status'),
    councilRemovePhoto: byId('council-photo-remove'),
    councilCounter: byId('council-description-counter'),
    globalStatus: byId('student-editor-status'),
    supportList: byId('student-support-editor-list')
  };

  let data = store.read();
  let selectedPhoto = null;
  let currentPhotoName = '';
  let photoRemoved = false;

  const defaultDescription = 'Opis zostanie uzupełniony po przekazaniu zatwierdzonych informacji.';

  function setGlobalStatus(message, type = 'success') {
    elements.globalStatus.textContent = message;
    elements.globalStatus.dataset.state = type;
  }

  function setCouncilStatus(message, type = 'success') {
    elements.councilStatus.textContent = message;
    elements.councilStatus.dataset.status = type;
    elements.councilStatus.hidden = false;
  }

  function clearCouncilStatus() {
    elements.councilStatus.hidden = true;
    elements.councilStatus.textContent = '';
    delete elements.councilStatus.dataset.status;
  }

  function getPlaceholder(index = 0) {
    return store.councilPlaceholders[index % store.councilPlaceholders.length];
  }

  function resolveAdminImagePath(path) {
    if (typeof path !== 'string' || !path) return '';
    const normalized = path.replace(/^\/assets\//, 'assets/');
    return normalized.startsWith('assets/') ? `../${normalized}` : normalized;
  }

  function isPlaceholder(photo) {
    return typeof photo === 'string' && photo.includes('staff-placeholder-');
  }

  function updateDescriptionCounter() {
    const length = fields.description.value.length;
    elements.councilCounter.textContent = `${length} / 700`;
    elements.councilCounter.dataset.limit = length >= 650 ? 'near' : 'normal';
  }

  function setPhotoPreview(photo, name = '') {
    if (!photo) {
      elements.councilPreview.hidden = true;
      elements.councilPreviewImage.removeAttribute('src');
      elements.councilPreviewName.textContent = '';
      return;
    }
    elements.councilPreviewImage.src = resolveAdminImagePath(photo);
    elements.councilPreviewName.textContent = name || 'Zdjęcie zastępcze';
    elements.councilPreview.hidden = false;
  }

  function setPhotoPickerStatus(message) {
    elements.councilPhotoPickerStatus.textContent = message;
  }

  function setCouncilFormMode(mode) {
    const isEditing = mode === 'edit';
    elements.councilPanel.classList.toggle('admin-panel--mode-edit', isEditing);
    elements.councilPanel.classList.toggle('admin-panel--mode-add', !isEditing);
    elements.councilTitle.textContent = isEditing ? 'Edytuj kartę samorządu' : 'Dodaj członka samorządu';
    elements.councilMode.textContent = isEditing ? 'EDYCJA WPISU' : 'NOWA KARTA';
    elements.councilSave.textContent = isEditing ? 'Zapisz kartę' : '＋ Dodaj kartę';
    elements.councilSave.classList.toggle('button--primary', !isEditing);
    elements.councilSave.classList.toggle('button--accent-yellow', isEditing);
    elements.councilIcon.textContent = isEditing ? '✎' : '＋';
    elements.councilIcon.classList.toggle('admin-panel__icon--edit', isEditing);
    elements.councilIcon.classList.toggle('admin-panel__icon--add', !isEditing);
  }

  function resetCouncilForm() {
    elements.councilId.value = '';
    fields.position.value = '';
    fields.firstName.value = '';
    fields.lastName.value = '';
    fields.description.value = '';
    fields.photo.value = '';
    fields.verified.checked = false;
    selectedPhoto = null;
    currentPhotoName = '';
    photoRemoved = false;
    setPhotoPreview(getPlaceholder(0), 'Zdjęcie zastępcze');
    setPhotoPickerStatus('JPG, PNG, WEBP lub AVIF · maks. 12 MB przed optymalizacją');
    setCouncilFormMode('add');
    updateDescriptionCounter();
    clearCouncilStatus();
  }

  function renderCouncilList() {
    const query = (elements.councilSearch.value || '').trim().toLocaleLowerCase('pl-PL');
    const matching = data.council.filter((member) => {
      const text = `${member.firstName || ''} ${member.lastName || ''} ${member.position || ''} ${member.description || ''}`.toLocaleLowerCase('pl-PL');
      return text.includes(query);
    });

    elements.councilList.replaceChildren();
    matching.forEach((member) => {
      const row = document.createElement('article');
      row.className = 'staff-record';
      row.dataset.councilRecord = '';
      row.dataset.councilId = member.id;

      const image = document.createElement('img');
      image.className = 'staff-record__image';
      image.src = resolveAdminImagePath(member.photo || getPlaceholder(0));
      image.alt = '';
      image.loading = 'lazy';

      const copy = document.createElement('div');
      copy.className = 'staff-record__copy';
      const heading = document.createElement('h3');
      heading.textContent = `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Imię i nazwisko do uzupełnienia';
      const role = document.createElement('span');
      role.className = 'staff-record__category';
      role.textContent = member.position || 'Funkcja do uzupełnienia';
      const description = document.createElement('p');
      description.textContent = member.description || defaultDescription;
      const status = document.createElement('span');
      status.className = 'staff-record__status';
      status.textContent = member.isDemo ? 'Dane demonstracyjne' : (member.status === 'verified' ? 'Informacje potwierdzone' : 'Do potwierdzenia');
      copy.append(heading, role, description, status);

      const actions = document.createElement('div');
      actions.className = 'staff-record__actions';
      const editButton = document.createElement('button');
      editButton.className = 'button button--secondary button--small';
      editButton.type = 'button';
      editButton.dataset.councilAction = 'edit';
      editButton.dataset.councilId = member.id;
      editButton.textContent = 'Edytuj';
      const deleteButton = document.createElement('button');
      deleteButton.className = 'button button--small button--danger-outline';
      deleteButton.type = 'button';
      deleteButton.dataset.councilAction = 'delete';
      deleteButton.dataset.councilId = member.id;
      deleteButton.textContent = 'Usuń';
      actions.append(editButton, deleteButton);

      row.append(image, copy, actions);
      elements.councilList.append(row);
    });

    elements.councilCount.textContent = `${matching.length} / ${data.council.length} kart`;
    elements.councilEmpty.hidden = matching.length > 0;
  }

  function editCouncilMember(id) {
    const member = data.council.find((item) => item.id === id);
    if (!member) return;

    elements.councilId.value = member.id;
    fields.position.value = member.position || '';
    fields.firstName.value = member.firstName || '';
    fields.lastName.value = member.lastName || '';
    fields.description.value = member.description || '';
    fields.photo.value = '';
    fields.verified.checked = member.status === 'verified';
    selectedPhoto = member.photo || getPlaceholder(0);
    currentPhotoName = member.photoName || '';
    photoRemoved = false;
    setPhotoPreview(selectedPhoto, currentPhotoName || (isPlaceholder(selectedPhoto) ? 'Zdjęcie zastępcze' : 'Aktualne zdjęcie'));
    setPhotoPickerStatus(currentPhotoName ? `Obecne zdjęcie: ${currentPhotoName}. Możesz wybrać nowe.` : 'Obecne zdjęcie zostanie zachowane, jeśli nie wybierzesz nowego.');
    setCouncilFormMode('edit');
    updateDescriptionCounter();
    clearCouncilStatus();
    elements.councilPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fields.position.focus({ preventScroll: true });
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
    if (!file.type.startsWith('image/')) throw new Error('Wybierz plik graficzny.');
    if (file.size > 12 * 1024 * 1024) throw new Error('Zdjęcie jest zbyt duże. Maksymalny rozmiar pliku źródłowego to 12 MB.');
    if (typeof createImageBitmap !== 'function') return readFileAsDataUrl(file);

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

  function renderSupport() {
    elements.supportList.replaceChildren(...data.supportPeople.map((person) => {
      const row = document.createElement('article');
      row.className = 'student-admin-record student-admin-record--support';
      row.dataset.recordId = person.id;
      const definitions = [
        ['Funkcja', person.position, 'position', 80, false],
        ['Imię i nazwisko', person.name, 'name', 100, false],
        ['Pokój / lokalizacja', person.location, 'location', 80, false],
        ['Opis / uwaga', person.description, 'description', 240, true]
      ];
      definitions.forEach(([labelText, value, name, maxLength, multiline]) => {
        const wrapper = document.createElement('label');
        wrapper.className = 'student-admin-field';
        const label = document.createElement('span'); label.textContent = labelText;
        const input = document.createElement(multiline ? 'textarea' : 'input');
        input.className = 'admin-input'; input.dataset.field = name; input.maxLength = maxLength; input.value = value || '';
        if (multiline) { input.rows = 2; input.classList.add('admin-input--textarea'); }
        wrapper.append(label, input);
        row.append(wrapper);
      });
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'admin-icon-button'; remove.dataset.removeSupport = person.id;
      remove.setAttribute('aria-label', `Usuń ${person.position}`); remove.textContent = '×';
      row.append(remove);
      return row;
    }));
  }

  function syncSupportRows() {
    elements.supportList.querySelectorAll('.student-admin-record').forEach((row) => {
      const record = data.supportPeople.find((item) => item.id === row.dataset.recordId);
      if (!record) return;
      row.querySelectorAll('[data-field]').forEach((input) => { record[input.dataset.field] = input.value; });
    });
  }

  function stageCouncilMember() {
    if (!fields.position.value.trim() || !fields.firstName.value.trim() || !fields.lastName.value.trim()) {
      setCouncilStatus('Uzupełnij funkcję, imię i nazwisko.', 'error');
      return;
    }

    const existingId = elements.councilId.value;
    const existing = data.council.find((member) => member.id === existingId);
    const timestamp = new Date().toISOString();
    const index = existing ? data.council.findIndex((member) => member.id === existingId) : data.council.length;
    let photo = selectedPhoto;
    if (!photo && existing && !photoRemoved) photo = existing.photo;
    if (!photo || isPlaceholder(photo)) photo = getPlaceholder(Math.max(0, index));

    const record = {
      id: existingId || store.createId('council'),
      position: fields.position.value.trim(),
      firstName: fields.firstName.value.trim(),
      lastName: fields.lastName.value.trim(),
      description: fields.description.value.trim() || defaultDescription,
      photo,
      photoName: currentPhotoName,
      isDemo: false,
      status: fields.verified.checked ? 'verified' : 'review',
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp
    };

    if (existing) data.council = data.council.map((member) => member.id === existingId ? record : member);
    else data.council.push(record);

    renderCouncilList();
    resetCouncilForm();
    setCouncilStatus(existing ? 'Zaktualizowano kartę w zestawie zmian. Kliknij „Zapisz zmiany” na dole strony, aby zatwierdzić.' : 'Dodano kartę do zestawu zmian. Kliknij „Zapisz zmiany” na dole strony, aby zatwierdzić.');
  }

  elements.councilList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-council-action]');
    if (!button) return;
    const { councilId, councilAction } = button.dataset;
    if (councilAction === 'edit') {
      editCouncilMember(councilId);
      return;
    }
    if (councilAction === 'delete') {
      const member = data.council.find((item) => item.id === councilId);
      if (!member || !window.confirm(`Czy na pewno usunąć kartę ${member.firstName} ${member.lastName}?`)) return;
      data.council = data.council.filter((item) => item.id !== councilId);
      renderCouncilList();
      if (elements.councilId.value === councilId) resetCouncilForm();
      setCouncilStatus('Usunięto kartę z zestawu zmian. Kliknij „Zapisz zmiany” na dole strony, aby zatwierdzić.');
    }
  });

  elements.councilSearch.addEventListener('input', renderCouncilList);
  byId('council-new-member').addEventListener('click', () => {
    resetCouncilForm();
    elements.councilPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fields.position.focus({ preventScroll: true });
  });
  byId('council-form-reset').addEventListener('click', resetCouncilForm);
  elements.councilSave.addEventListener('click', stageCouncilMember);
  fields.description.addEventListener('input', updateDescriptionCounter);
  fields.photo.addEventListener('change', async () => {
    const file = fields.photo.files?.[0];
    if (!file) return;
    try {
      selectedPhoto = await compressImage(file);
      currentPhotoName = file.name;
      photoRemoved = false;
      setPhotoPreview(selectedPhoto, `${file.name} · zdjęcie zoptymalizowane`);
      setPhotoPickerStatus(`Wybrano: ${file.name}`);
      clearCouncilStatus();
    } catch (error) {
      fields.photo.value = '';
      setPhotoPickerStatus('Nie udało się wczytać pliku. Wybierz inne zdjęcie.');
      setCouncilStatus(error.message || 'Nie udało się wczytać zdjęcia.', 'error');
    }
  });
  elements.councilRemovePhoto.addEventListener('click', () => {
    selectedPhoto = null;
    currentPhotoName = '';
    photoRemoved = true;
    fields.photo.value = '';
    setPhotoPreview(getPlaceholder(0), 'Zdjęcie zastępcze');
    setPhotoPickerStatus('Zdjęcie usunięte. Karta użyje neutralnego placeholdera.');
    clearCouncilStatus();
  });

  byId('add-support-person').addEventListener('click', () => {
    const position = byId('new-support-position').value.trim();
    const name = byId('new-support-name').value.trim();
    if (!position || !name) { setGlobalStatus('Podaj funkcję oraz imię i nazwisko.', 'error'); return; }
    syncSupportRows();
    data.supportPeople.push({ id: store.createId('support'), position, name, location: '', description: '', status: 'review' });
    byId('new-support-position').value = '';
    byId('new-support-name').value = '';
    renderSupport();
    setGlobalStatus('Dodano osobę wspierającą uczniów. Zapisz zmiany, aby je zachować.');
  });

  elements.supportList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-support]');
    if (!button) return;
    syncSupportRows();
    data.supportPeople = data.supportPeople.filter((item) => item.id !== button.dataset.removeSupport);
    renderSupport();
    setGlobalStatus('Usunięto osobę. Zapisz zmiany, aby je zachować.');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    syncSupportRows();
    data.schoolYear = fields.year.value.trim();
    data.careerGuidance.description = fields.guidance.value.trim();
    try {
      store.save(data);
      setGlobalStatus('Zapisano informacje dla ucznia i skład samorządu. Zmiany są zapisywane na serwerze i będą widoczne dla wszystkich odwiedzających.');
    } catch (error) {
      setGlobalStatus('Nie udało się zapisać danych. Serwer mógł odrzucić zbyt duże zdjęcie — spróbuj zmniejszyć jego rozmiar.', 'error');
      console.error('Unable to save student hub data.', error);
    }
  });

  byId('student-reset-button').addEventListener('click', () => {
    if (!window.confirm('Przywrócić początkowe dane demonstracyjne?')) return;
    data = JSON.parse(JSON.stringify(store.defaults));
    try {
      store.save(data);
      fields.year.value = data.schoolYear;
      fields.guidance.value = data.careerGuidance.description;
      renderCouncilList();
      renderSupport();
      resetCouncilForm();
      setGlobalStatus('Przywrócono dane początkowe.');
    } catch (error) {
      setGlobalStatus('Nie udało się przywrócić danych początkowych.', 'error');
    }
  });

  fields.year.value = data.schoolYear || '';
  fields.guidance.value = data.careerGuidance.description || '';
  renderCouncilList();
  renderSupport();
  resetCouncilForm();
})();
