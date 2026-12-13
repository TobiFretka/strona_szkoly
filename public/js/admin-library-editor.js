/* Prototype editor for library hours, contact information and resources. */
(function initializeLibraryEditor() {
  'use strict';

  const store = window.ZSTLibraryStore;
  const form = document.getElementById('library-form');
  if (!store || !form) return;

  const byId = (id) => document.getElementById(id);
  let data = store.read();
  const hoursEditor = byId('library-hours-editor');
  const resourcesList = byId('library-resource-editor-list');
  const statusElement = byId('library-editor-status');

  function showStatus(message, state = 'success') {
    statusElement.textContent = message;
    statusElement.dataset.status = state;
  }

  function makeField(labelText, value, fieldName, maxLength = 200) {
    const label = document.createElement('label');
    label.className = 'library-admin-inline-field';

    const caption = document.createElement('span');
    caption.textContent = labelText;

    const input = document.createElement('input');
    input.className = 'admin-input';
    input.value = value || '';
    input.maxLength = maxLength;
    input.dataset.field = fieldName;

    label.append(caption, input);
    return label;
  }

  function renderHours() {
    hoursEditor.replaceChildren(...data.openingHours.map((entry, index) => {
      const row = document.createElement('div');
      row.className = 'library-hours-editor__row';
      row.dataset.index = String(index);

      const day = document.createElement('strong');
      day.textContent = entry.day;

      const field = document.createElement('input');
      field.className = 'admin-input';
      field.value = entry.hours || '';
      field.maxLength = 60;
      field.dataset.hoursIndex = String(index);
      field.setAttribute('aria-label', `Godziny otwarcia — ${entry.day}`);

      row.append(day, field);
      return row;
    }));
  }

  function renderResources() {
    resourcesList.replaceChildren(...data.resources.map((resource) => {
      const row = document.createElement('article');
      row.className = 'library-admin-resource';
      row.dataset.resourceId = resource.id;

      const fields = document.createElement('div');
      fields.className = 'library-admin-resource__fields';
      fields.append(
        makeField('Tytuł', resource.title, 'title', 140),
        makeField('Kategoria', resource.category, 'category', 60),
        makeField('Adres URL', resource.url, 'url', 500)
      );

      const description = document.createElement('label');
      description.className = 'library-admin-inline-field library-admin-inline-field--wide';
      const descriptionLabel = document.createElement('span');
      descriptionLabel.textContent = 'Opis';
      const textarea = document.createElement('textarea');
      textarea.className = 'admin-input admin-input--textarea';
      textarea.rows = 2;
      textarea.maxLength = 320;
      textarea.value = resource.description || '';
      textarea.dataset.field = 'description';
      description.append(descriptionLabel, textarea);
      fields.append(description);

      const controls = document.createElement('div');
      controls.className = 'library-admin-resource__controls';

      const visibility = document.createElement('label');
      visibility.className = 'library-admin-checkbox';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = resource.visible !== false;
      checkbox.dataset.visible = '';
      visibility.append(checkbox, document.createTextNode(' Widoczny'));

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'admin-icon-button';
      remove.dataset.removeResource = resource.id;
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Usuń zasób ${resource.title}`);

      controls.append(visibility, remove);
      row.append(fields, controls);
      return row;
    }));
  }

  function syncResourceFields() {
    resourcesList.querySelectorAll('.library-admin-resource').forEach((row) => {
      const record = data.resources.find((item) => item.id === row.dataset.resourceId);
      if (!record) return;

      row.querySelectorAll('[data-field]').forEach((input) => {
        record[input.dataset.field] = input.value.trim();
      });

      const visibility = row.querySelector('[data-visible]');
      if (visibility) record.visible = visibility.checked;
    });
  }

  function collectLibraryInfo() {
    data.intro = byId('library-intro-input').value.trim();
    data.location = byId('library-location-input').value.trim() || 'Do uzupełnienia';
    data.contact = byId('library-contact-input').value.trim() || 'Do uzupełnienia';
    data.librarianName = byId('library-librarian-name-input').value.trim() || 'Do uzupełnienia';
    data.librarianRole = byId('library-librarian-role-input').value.trim() || 'Do uzupełnienia';
    data.librarianNote = byId('library-librarian-note-input').value.trim();

    hoursEditor.querySelectorAll('[data-hours-index]').forEach((input) => {
      const entry = data.openingHours[Number(input.dataset.hoursIndex)];
      if (entry) entry.hours = input.value.trim() || 'Do uzupełnienia';
    });
  }

  function fillInfo() {
    byId('library-intro-input').value = data.intro || '';
    byId('library-location-input').value = data.location || '';
    byId('library-contact-input').value = data.contact || '';
    byId('library-librarian-name-input').value = data.librarianName || '';
    byId('library-librarian-role-input').value = data.librarianRole || '';
    byId('library-librarian-note-input').value = data.librarianNote || '';
  }

  function saveAll() {
    collectLibraryInfo();
    syncResourceFields();

    const invalid = data.resources.find((resource) => {
      if (!resource.title || !/^https?:\/\//i.test(String(resource.url || ''))) return true;
      try {
        const parsed = new URL(resource.url);
        return !['http:', 'https:'].includes(parsed.protocol);
      } catch {
        return true;
      }
    });

    if (invalid) {
      showStatus(`Sprawdź zasób „${invalid.title || 'bez tytułu'}” — wymagany jest tytuł i poprawny adres http/https.`, 'error');
      return;
    }

    try {
      store.save(data);
      showStatus('Zapisano dane biblioteki, godziny otwarcia i wszystkie zasoby. Zmiany są widoczne na stronie publicznej w tej przeglądarce.');
    } catch (error) {
      console.error('Library data could not be saved.', error);
      showStatus('Nie udało się zapisać danych na serwerze. Sprawdź poprawność adresów i spróbuj ponownie.', 'error');
    }
  }

  fillInfo();
  renderHours();
  renderResources();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    saveAll();
  });

  byId('library-save-all').addEventListener('click', saveAll);

  byId('library-reset-button').addEventListener('click', () => {
    if (!window.confirm('Przywrócić początkowe dane demonstracyjne biblioteki i zasobów?')) return;

    data = JSON.parse(JSON.stringify(store.defaults));
    try {
      store.save(data);
      fillInfo();
      renderHours();
      renderResources();
      showStatus('Przywrócono początkowe dane biblioteki i zasobów.');
    } catch (error) {
      console.error('Library defaults could not be restored.', error);
      showStatus('Nie udało się przywrócić danych początkowych.', 'error');
    }
  });

  byId('library-resource-add-form').addEventListener('submit', (event) => {
    event.preventDefault();

    const title = byId('library-new-resource-title').value.trim();
    const url = byId('library-new-resource-url').value.trim();
    const category = byId('library-new-resource-category').value.trim();
    const description = byId('library-new-resource-description').value.trim();

    if (!title) {
      showStatus('Podaj tytuł nowego zasobu.', 'error');
      return;
    }

    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new TypeError('Unsupported URL protocol.');
    } catch {
      showStatus('Podaj poprawny adres zaczynający się od http:// lub https://.', 'error');
      return;
    }

    syncResourceFields();
    data.resources.push({
      id: store.createId(),
      title,
      description,
      url,
      category,
      visible: true,
      sourceStatus: 'review'
    });

    event.target.reset();
    renderResources();
    showStatus('Dodano zasób do bieżącej listy. Zapisz wszystkie zmiany przyciskiem na dole strony.');
  });

  resourcesList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-resource]');
    if (!button) return;

    syncResourceFields();
    data.resources = data.resources.filter((item) => item.id !== button.dataset.removeResource);
    renderResources();
    showStatus('Usunięto zasób z bieżącej listy. Zapisz wszystkie zmiany przyciskiem na dole strony.');
  });
})();
