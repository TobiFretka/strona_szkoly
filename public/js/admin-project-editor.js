/* Demonstration admin editor for project and partner records. */
(function initializeProjectAdmin() {
  'use strict';

  const store = window.ZSTProjectStore;
  if (!store) return;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const toast = $('#projects-editor-toast');
  let editingProjectId = null;
  let editingPartnerId = null;
  let projectCover = '';
  let projectGallery = [];
  let projectAttachments = [];
  let partnerLogo = '';
  let toastTimer = null;

  const projectForm = $('#project-editor-form');
  const partnerForm = $('#partner-editor-form');

  function showToast(message, type = 'success') {
    if (!toast) return;
    toast.textContent = message;
    toast.dataset.status = type;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 3400);
  }

  function makeElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function resolveAdminImageSource(source) {
    if (!source) return '';
    if (/^(assets\/|\.\/)/i.test(source)) return `../${source.replace(/^\.\//, '')}`;
    return source;
  }

  const ATTACHMENT_MIME_BY_EXTENSION = Object.freeze({
    pdf: 'application/pdf', doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
    zip: 'application/zip', rar: 'application/vnd.rar', txt: 'text/plain', csv: 'text/csv', rtf: 'application/rtf',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml'
  });

  function getAttachmentMime(file) {
    const extension = String(file?.name || '').split('.').pop().toLowerCase();
    const browserMime = String(file?.type || '').toLowerCase();
    return browserMime && browserMime !== 'application/octet-stream'
      ? browserMime
      : (ATTACHMENT_MIME_BY_EXTENSION[extension] || '');
  }

  function formatCount(count, singular, plural) {
    if (count === 1) return `${count} ${singular}`;
    return `${count} ${plural}`;
  }

  function safeExternalUrl(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';
    try {
      const url = new URL(trimmed);
      return url.protocol === 'https:' ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function saveProjects(records) {
    try {
      store.saveProjects(records);
      renderProjectList();
      renderProjectPartnerOptions($('#project-partner-options')?.querySelectorAll('input:checked') || []);
      $('#projects-tab-count').textContent = String(records.length);
      return true;
    } catch (error) {
      console.error('Could not save project records.', error);
      showToast('Nie udało się zapisać projektu. Pamięć przeglądarki może być pełna.', 'error');
      return false;
    }
  }

  function savePartners(records) {
    try {
      store.savePartners(records);
      renderPartnerList();
      renderProjectPartnerOptions();
      $('#partners-tab-count').textContent = String(records.length);
      return true;
    } catch (error) {
      console.error('Could not save partner records.', error);
      showToast('Nie udało się zapisać partnera. Pamięć przeglądarki może być pełna.', 'error');
      return false;
    }
  }

  function setActiveTab(tabName) {
    $$('[data-editor-tab]').forEach((button) => {
      const active = button.dataset.editorTab === tabName;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    $$('[data-editor-panel]').forEach((panel) => {
      const active = panel.dataset.editorPanel === tabName;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }

  function renderProjectPartnerOptions(selectedIds = []) {
    const root = $('#project-partner-options');
    if (!root) return;
    const selected = new Set([...selectedIds].map((item) => typeof item === 'string' ? item : item.value));
    const partners = store.readPartners();
    root.replaceChildren();
    if (!partners.length) {
      root.append(makeElement('p', 'admin-field__hint', 'Najpierw dodaj partnera w zakładce „Partnerzy”.'));
      return;
    }
    partners.forEach((partner) => {
      const label = makeElement('label', 'project-partner-option');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'partnerIds';
      checkbox.value = partner.id;
      checkbox.checked = selected.has(partner.id);
      const name = makeElement('span', '', partner.name);
      label.append(checkbox, name);
      root.append(label);
    });
  }

  function renderProjectList() {
    const root = $('#project-record-list');
    if (!root) return;
    const query = ($('#project-record-search')?.value || '').trim().toLocaleLowerCase('pl-PL');
    const filter = $('#project-record-filter')?.value || 'all';
    const records = store.readProjects();
    const filtered = records.filter((project) => {
      const categoryMatch = filter === 'all' || project.category === filter;
      const details = [project.schoolDetails, project.studentDetails, project.erasmusDetails].filter(Boolean).map((value) => JSON.stringify(value)).join(' ');
      const content = `${project.title} ${project.summary} ${project.description} ${details}`.toLocaleLowerCase('pl-PL');
      return categoryMatch && content.includes(query);
    });

    root.replaceChildren();
    filtered.forEach((project) => {
      const item = makeElement('article', 'project-record');
      const imageWrap = makeElement('div', 'project-record__image');
      if (project.coverImage) {
        const image = document.createElement('img');
        image.src = project.coverImage;
        image.alt = '';
        image.loading = 'lazy';
        imageWrap.append(image);
      } else imageWrap.textContent = 'ZST';

      const copy = makeElement('div', 'project-record__copy');
      copy.append(makeElement('strong', '', project.title));
      copy.append(makeElement('span', '', store.projectCategories[project.category] || 'Bez kategorii'));
      const badge = makeElement('span', 'project-record__status', project.isDemo ? 'Przykład demonstracyjny' : (store.projectStatuses[project.status] || 'Status do uzupełnienia'));
      badge.dataset.status = project.isDemo ? 'demo' : project.status;
      copy.append(badge);

      const actions = makeElement('div', 'project-record__actions');
      const edit = makeElement('button', 'button button--secondary button--small', 'Edytuj');
      edit.type = 'button';
      edit.addEventListener('click', () => loadProject(project.id));
      const remove = makeElement('button', 'button button--danger-outline button--small', 'Usuń');
      remove.type = 'button';
      remove.addEventListener('click', () => deleteProject(project.id));
      actions.append(edit, remove);
      item.append(imageWrap, copy, actions);
      root.append(item);
    });
    $('#project-record-count').textContent = formatCount(filtered.length, 'projekt', 'projektów');
    $('#project-record-empty').hidden = filtered.length > 0;
    $('#projects-tab-count').textContent = String(records.length);
  }

  function renderPartnerList() {
    const root = $('#partner-record-list');
    if (!root) return;
    const query = ($('#partner-record-search')?.value || '').trim().toLocaleLowerCase('pl-PL');
    const filter = $('#partner-record-filter')?.value || 'all';
    const records = store.readPartners();
    const filtered = records.filter((partner) => {
      const statusMatch = filter === 'all' || partner.verificationStatus === filter;
      return statusMatch && `${partner.name} ${partner.note || ''}`.toLocaleLowerCase('pl-PL').includes(query);
    });

    root.replaceChildren();
    filtered.forEach((partner) => {
      const item = makeElement('article', 'partner-record');
      const logoWrap = makeElement('div', 'partner-record__image');
      if (partner.logo) {
        const image = document.createElement('img');
        image.src = resolveAdminImageSource(partner.logo);
        image.alt = '';
        image.onerror = () => { logoWrap.textContent = partner.name.slice(0, 2).toLocaleUpperCase('pl-PL'); };
        image.loading = 'lazy';
        logoWrap.append(image);
      } else logoWrap.textContent = partner.name.slice(0, 2).toLocaleUpperCase('pl-PL');

      const copy = makeElement('div', 'partner-record__copy');
      copy.append(makeElement('strong', '', partner.name));
      if (partner.website) copy.append(makeElement('span', '', partner.website));
      const badge = makeElement('span', 'partner-record__status', partner.verificationStatus === 'verified' ? 'Potwierdzony' : 'Do weryfikacji');
      badge.dataset.status = partner.verificationStatus || 'review';
      copy.append(badge);

      const actions = makeElement('div', 'partner-record__actions');
      const edit = makeElement('button', 'button button--secondary button--small', 'Edytuj');
      edit.type = 'button';
      edit.addEventListener('click', () => loadPartner(partner.id));
      const remove = makeElement('button', 'button button--danger-outline button--small', 'Usuń');
      remove.type = 'button';
      remove.addEventListener('click', () => deletePartner(partner.id));
      actions.append(edit, remove);
      item.append(logoWrap, copy, actions);
      root.append(item);
    });
    $('#partner-record-count').textContent = formatCount(filtered.length, 'wpis', 'wpisów');
    $('#partner-record-empty').hidden = filtered.length > 0;
    $('#partners-tab-count').textContent = String(records.length);
  }

  function setProjectCategoryFields() {
    const category = $('#project-category')?.value || '';
    $$('[data-project-category-fields]').forEach((section) => {
      section.hidden = section.dataset.projectCategoryFields !== category;
    });
  }

  function renderProjectGalleryPreview() {
    const root = $('#project-gallery-preview');
    if (!root) return;
    root.replaceChildren();
    projectGallery.forEach((item) => {
      const row = makeElement('div', 'project-media-preview');
      const image = document.createElement('img');
      image.src = item.src;
      image.alt = item.alt || 'Podgląd zdjęcia galerii';
      const copy = makeElement('div', 'project-media-preview__copy');
      copy.append(makeElement('strong', '', item.fileName || 'Zdjęcie galerii'));
      copy.append(makeElement('span', '', 'Zdjęcie zostanie pokazane w galerii projektu.'));
      const remove = makeElement('button', 'admin-icon-button admin-icon-button--danger', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Usuń zdjęcie z galerii');
      remove.dataset.removeGalleryId = item.id;
      row.append(image, copy, remove);
      root.append(row);
    });
  }

  function renderProjectAttachmentsPreview() {
    const root = $('#project-attachments-preview');
    if (!root) return;
    root.replaceChildren();
    projectAttachments.forEach((item) => {
      const row = makeElement('div', 'project-media-preview project-media-preview--file');
      const extension = String(item.fileName || '').split('.').pop().slice(0, 4).toLocaleUpperCase('pl-PL');
      const icon = makeElement('span', 'project-media-preview__file-icon', extension || 'FILE');
      const copy = makeElement('div', 'project-media-preview__copy');
      copy.append(makeElement('strong', '', item.title || item.fileName));
      copy.append(makeElement('span', '', `${item.fileName} · ${Math.max(1, Math.round(item.size / 1024))} KB`));
      const remove = makeElement('button', 'admin-icon-button admin-icon-button--danger', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Usuń załącznik');
      remove.dataset.removeAttachmentId = item.id;
      row.append(icon, copy, remove);
      root.append(row);
    });
  }

  function createJournalEntry(entry = {}) {
    const row = makeElement('article', 'project-journal-editor-item');
    row.dataset.journalEntry = '';
    const heading = makeElement('div', 'project-journal-editor-item__heading');
    heading.append(makeElement('strong', '', 'Wpis dziennika'));
    const remove = makeElement('button', 'admin-icon-button admin-icon-button--danger', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Usuń wpis dziennika');
    remove.dataset.removeJournalEntry = '';
    heading.append(remove);
    const titleLabel = makeElement('label', '', 'Tytuł wpisu');
    const titleInput = document.createElement('input');
    titleInput.className = 'admin-input';
    titleInput.type = 'text';
    titleInput.maxLength = 180;
    titleInput.value = entry.title || '';
    titleInput.dataset.journalField = 'title';
    titleLabel.append(titleInput);
    const dateLabel = makeElement('label', '', 'Data (opcjonalna)');
    const dateInput = document.createElement('input');
    dateInput.className = 'admin-input';
    dateInput.type = 'date';
    dateInput.value = entry.date || '';
    dateInput.dataset.journalField = 'date';
    dateLabel.append(dateInput);
    const bodyLabel = makeElement('label', '', 'Treść relacji');
    const bodyInput = document.createElement('textarea');
    bodyInput.className = 'admin-input admin-input--textarea';
    bodyInput.rows = 3;
    bodyInput.maxLength = 1600;
    bodyInput.value = entry.body || '';
    bodyInput.dataset.journalField = 'body';
    bodyLabel.append(bodyInput);
    row.append(heading, titleLabel, dateLabel, bodyLabel);
    return row;
  }

  function renderJournalEntries(entries = []) {
    const root = $('#project-journal-list');
    if (!root) return;
    root.replaceChildren(...entries.map(createJournalEntry));
  }

  function collectJournalEntries() {
    return $$('#project-journal-list [data-journal-entry]').map((row, index) => {
      const get = (name) => row.querySelector(`[data-journal-field="${name}"]`)?.value.trim() || '';
      return { id: `journal-${Date.now()}-${index}`, title: get('title'), date: get('date'), body: get('body') };
    }).filter((entry) => entry.title || entry.body);
  }

  function resetProjectTypeFields() {
    ['project-school-funding-name', 'project-school-funding-text', 'project-school-goals', 'project-school-results', 'project-school-material-groups',
      'project-student-period', 'project-student-team', 'project-student-achievement', 'project-student-impact', 'project-student-activities',
      'project-erasmus-country', 'project-erasmus-location', 'project-erasmus-period', 'project-erasmus-programme', 'project-erasmus-funding', 'project-erasmus-groups', 'project-erasmus-materials'].forEach((id) => { if ($(`#${id}`)) $(`#${id}`).value = ''; });
    renderJournalEntries([]);
    setProjectCategoryFields();
  }

  function populateProjectTypeFields(project) {
    const school = project.schoolDetails || {};
    $('#project-school-funding-name').value = school.fundingName || '';
    $('#project-school-funding-text').value = school.fundingText || '';
    $('#project-school-goals').value = school.goals || '';
    $('#project-school-results').value = school.results || '';
    $('#project-school-material-groups').value = (school.materialGroups || []).join('\n');

    const student = project.studentDetails || {};
    $('#project-student-period').value = student.period || '';
    $('#project-student-team').value = student.team || '';
    $('#project-student-achievement').value = student.achievement || '';
    $('#project-student-impact').value = student.impact || '';
    $('#project-student-activities').value = (student.activities || []).join('\n');

    const erasmus = project.erasmusDetails || {};
    $('#project-erasmus-country').value = erasmus.country || '';
    $('#project-erasmus-location').value = erasmus.location || '';
    $('#project-erasmus-period').value = erasmus.period || '';
    $('#project-erasmus-programme').value = erasmus.programme || '';
    $('#project-erasmus-funding').value = erasmus.fundingText || '';
    $('#project-erasmus-groups').value = (erasmus.vocationalGroups || []).join('\n');
    $('#project-erasmus-materials').value = (erasmus.materialsToTransfer || []).join('\n');
    renderJournalEntries(erasmus.journal || []);
    setProjectCategoryFields();
  }

  function resetProjectForm() {
    projectForm.reset();
    $('#project-status').value = 'review';
    editingProjectId = null;
    projectCover = '';
    projectGallery = [];
    projectAttachments = [];
    $('#project-gallery-input').value = '';
    $('#project-attachments-input').value = '';
    renderProjectGalleryPreview();
    renderProjectAttachmentsPreview();
    resetProjectTypeFields();
    $('#project-record-id').value = '';
    $('#project-editor-mode').textContent = 'NOWY WPIS';
    $('#project-form-title').textContent = 'Dodaj projekt';
    $('#project-form-icon').textContent = '＋';
    $('#project-form-icon').classList.add('admin-panel__icon--add');
    $('#project-form-icon').classList.remove('admin-panel__icon--edit');
    $('#project-form-panel').classList.add('admin-panel--mode-add');
    $('#project-form-panel').classList.remove('admin-panel--mode-edit');
    $('#project-save-button').textContent = 'Dodaj projekt';
    $('#project-cover-preview').hidden = true;
    $('#project-cover-preview-image').src = '';
    $('#project-cover-file-name').textContent = 'Wybrane zdjęcie';
    updateCounter('project-summary', 280);
    updateCounter('project-description', 5000);
    renderProjectPartnerOptions([]);
  }

  function loadProject(id) {
    const project = store.readProjects().find((item) => item.id === id);
    if (!project) return;
    editingProjectId = id;
    projectCover = project.coverImage || '';
    projectGallery = Array.isArray(project.gallery) ? [...project.gallery] : [];
    projectAttachments = Array.isArray(project.attachments) ? [...project.attachments] : [];
    renderProjectGalleryPreview();
    renderProjectAttachmentsPreview();
    $('#project-record-id').value = id;
    $('#project-title').value = project.title || '';
    $('#project-category').value = project.category || '';
    $('#project-status').value = project.status || 'planned';
    $('#project-summary').value = project.summary || '';
    $('#project-description').value = project.description || '';
    $('#project-external-link').value = project.externalLink || '';
    populateProjectTypeFields(project);
    $('#project-editor-mode').textContent = 'EDYCJA WPISU';
    $('#project-form-title').textContent = 'Edytuj projekt';
    $('#project-form-icon').textContent = '✎';
    $('#project-form-icon').classList.remove('admin-panel__icon--add');
    $('#project-form-icon').classList.add('admin-panel__icon--edit');
    $('#project-form-panel').classList.remove('admin-panel--mode-add');
    $('#project-form-panel').classList.add('admin-panel--mode-edit');
    $('#project-save-button').textContent = 'Zapisz zmiany';
    $('#project-cover-preview').hidden = !projectCover;
    $('#project-cover-preview-image').src = projectCover || '';
    $('#project-cover-file-name').textContent = projectCover ? 'Zapisane zdjęcie projektu' : 'Wybrane zdjęcie';
    renderProjectPartnerOptions(project.partnerIds || []);
    updateCounter('project-summary', 280);
    updateCounter('project-description', 5000);
    setActiveTab('projects');
    $('#project-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function deleteProject(id) {
    const project = store.readProjects().find((item) => item.id === id);
    if (!project || !window.confirm(`Usunąć projekt „${project.title}”?`)) return;
    const records = store.readProjects().filter((item) => item.id !== id);
    if (!saveProjects(records)) return;
    if (editingProjectId === id) resetProjectForm();
    showToast('Projekt został usunięty.');
  }

  function resetPartnerForm() {
    partnerForm.reset();
    editingPartnerId = null;
    partnerLogo = '';
    $('#partner-record-id').value = '';
    $('#partner-editor-mode').textContent = 'NOWY WPIS';
    $('#partner-form-title').textContent = 'Dodaj partnera';
    $('#partner-form-icon').textContent = '＋';
    $('#partner-form-icon').classList.add('admin-panel__icon--add');
    $('#partner-form-icon').classList.remove('admin-panel__icon--edit');
    $('#partner-form-panel').classList.add('admin-panel--mode-add');
    $('#partner-form-panel').classList.remove('admin-panel--mode-edit');
    $('#partner-save-button').textContent = 'Dodaj partnera';
    $('#partner-logo-preview').hidden = true;
    $('#partner-logo-preview-image').src = '';
  }

  function loadPartner(id) {
    const partner = store.readPartners().find((item) => item.id === id);
    if (!partner) return;
    editingPartnerId = id;
    partnerLogo = partner.logo || '';
    $('#partner-record-id').value = id;
    $('#partner-name').value = partner.name || '';
    $('#partner-website').value = partner.website || '';
    $('#partner-note').value = partner.note || '';
    $('#partner-verification').value = partner.verificationStatus || 'review';
    $('#partner-editor-mode').textContent = 'EDYCJA WPISU';
    $('#partner-form-title').textContent = 'Edytuj partnera';
    $('#partner-form-icon').textContent = '✎';
    $('#partner-form-icon').classList.remove('admin-panel__icon--add');
    $('#partner-form-icon').classList.add('admin-panel__icon--edit');
    $('#partner-form-panel').classList.remove('admin-panel--mode-add');
    $('#partner-form-panel').classList.add('admin-panel--mode-edit');
    $('#partner-save-button').textContent = 'Zapisz zmiany';
    $('#partner-logo-preview').hidden = !partnerLogo;
    $('#partner-logo-preview-image').src = resolveAdminImageSource(partnerLogo) || '';
    $('#partner-logo-preview-image').onerror = () => { $('#partner-logo-preview').hidden = true; };
    $('#partner-logo-file-name').textContent = partnerLogo ? 'Zapisany logotyp' : 'Wybrany logotyp';
    setActiveTab('partners');
    $('#partner-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function deletePartner(id) {
    const partner = store.readPartners().find((item) => item.id === id);
    if (!partner || !window.confirm(`Usunąć partnera „${partner.name}”? Powiązanie z projektami również zostanie usunięte.`)) return;
    const partners = store.readPartners().filter((item) => item.id !== id);
    const projects = store.readProjects().map((project) => ({
      ...project,
      partnerIds: (project.partnerIds || []).filter((partnerId) => partnerId !== id)
    }));
    try {
      if (window.ZSTServerBridge?.enabled) {
        store.saveBatch(projects, partners);
        return;
      }
      store.savePartners(partners);
      store.saveProjects(projects);
      renderPartnerList();
      renderProjectList();
      renderProjectPartnerOptions();
      if (editingPartnerId === id) resetPartnerForm();
      showToast('Partner został usunięty, a powiązania w projektach zaktualizowane.');
    } catch (error) {
      console.error('Could not remove partner.', error);
      showToast('Nie udało się usunąć partnera. Pamięć przeglądarki może być pełna.', 'error');
    }
  }

  function updateCounter(fieldId, maxLength) {
    const field = $(`#${fieldId}`);
    const counter = $(`#${fieldId}-counter`);
    if (!field || !counter) return;
    counter.textContent = `${field.value.length} / ${maxLength}`;
  }

  function optimizeImage(file, maxWidth = 1280, maxHeight = 900, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Wybrany plik nie jest obrazem.'));
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        reject(new Error('Plik jest zbyt duży. Maksymalny rozmiar przed optymalizacją to 12 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Nie udało się odczytać obrazu.'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('Nie udało się załadować obrazu.'));
        image.onload = () => {
          const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext('2d');
          if (!context) { reject(new Error('Przeglądarka nie obsługuje optymalizacji obrazu.')); return; }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/webp', quality));
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function updateImagePreview(prefix, data, filename) {
    const root = $(`#${prefix}-preview`);
    const image = $(`#${prefix}-preview-image`);
    const name = $(`#${prefix}-file-name`);
    root.hidden = !data;
    image.src = data || '';
    name.textContent = filename || 'Wybrany plik';
  }

  $('#project-add-button')?.addEventListener('click', () => {
    resetProjectForm();
    $('#project-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#project-reset-button')?.addEventListener('click', resetProjectForm);
  $('#partner-add-button')?.addEventListener('click', () => {
    resetPartnerForm();
    $('#partner-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#partner-reset-button')?.addEventListener('click', resetPartnerForm);

  $$('[data-editor-tab]').forEach((button) => button.addEventListener('click', () => setActiveTab(button.dataset.editorTab)));
  $('#project-record-search')?.addEventListener('input', renderProjectList);
  $('#project-record-filter')?.addEventListener('change', renderProjectList);
  $('#partner-record-search')?.addEventListener('input', renderPartnerList);
  $('#partner-record-filter')?.addEventListener('change', renderPartnerList);

  $('#project-summary')?.addEventListener('input', () => updateCounter('project-summary', 280));
  $('#project-description')?.addEventListener('input', () => updateCounter('project-description', 5000));

  $('#project-category')?.addEventListener('change', setProjectCategoryFields);
  $('#project-journal-add')?.addEventListener('click', () => {
    $('#project-journal-list')?.append(createJournalEntry());
  });
  $('#project-journal-list')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-journal-entry]');
    if (button) button.closest('[data-journal-entry]')?.remove();
  });
  $('#project-gallery-preview')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-gallery-id]');
    if (!button) return;
    projectGallery = projectGallery.filter((item) => item.id !== button.dataset.removeGalleryId);
    renderProjectGalleryPreview();
  });
  $('#project-attachments-preview')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-attachment-id]');
    if (!button) return;
    projectAttachments = projectAttachments.filter((item) => item.id !== button.dataset.removeAttachmentId);
    renderProjectAttachmentsPreview();
  });

  $('#project-cover-input')?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      projectCover = await optimizeImage(file, 1440, 1000, 0.84);
      updateImagePreview('project-cover', projectCover, file.name);
      showToast('Zdjęcie projektu zostało przygotowane.');
    } catch (error) {
      event.target.value = '';
      showToast(error.message || 'Nie udało się przetworzyć zdjęcia.', 'error');
    }
  });
  $('#project-cover-remove')?.addEventListener('click', () => {
    projectCover = '';
    $('#project-cover-input').value = '';
    updateImagePreview('project-cover', '', '');
  });

  $('#project-gallery-input')?.addEventListener('change', async (event) => {
    const files = [...(event.target.files || [])];
    for (const file of files) {
      try {
        const src = await optimizeImage(file, 1200, 900, 0.8);
        projectGallery.push({ id: store.createProjectId(), src, fileName: file.name, alt: '' });
      } catch (error) {
        showToast(error.message || `Nie udało się dodać pliku ${file.name}.`, 'error');
      }
    }
    renderProjectGalleryPreview();
    event.target.value = '';
    if (files.length && projectGallery.length) showToast('Galeria została zaktualizowana.');
  });

  $('#project-attachments-input')?.addEventListener('change', async (event) => {
    const files = [...(event.target.files || [])];
    for (const file of files) {
      if (file.size > 2 * 1024 * 1024) {
        showToast(`Plik „${file.name}” przekracza limit 2 MB na plik.`, 'error');
        continue;
      }
      const totalSize = projectAttachments.reduce((sum, item) => sum + (item.size || 0), 0);
      if (totalSize + file.size > 4 * 1024 * 1024) {
        showToast('Łączny rozmiar załączników nie może przekroczyć 4 MB.', 'error');
        break;
      }
      try {
        const mime = getAttachmentMime(file);
        if (!mime) throw new Error(`Nieobsługiwany typ pliku: ${file.name}.`);
        const rawDataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Nie udało się odczytać załącznika.'));
          reader.readAsDataURL(file);
        });
        const dataUrl = rawDataUrl.replace(/^data:[^;,]+/i, `data:${mime}`);
        projectAttachments.push({ id: store.createProjectId(), title: file.name.replace(/\.[^.]+$/, ''), fileName: file.name, type: mime, size: file.size, dataUrl });
      } catch (error) {
        showToast(error.message || `Nie udało się dodać pliku ${file.name}.`, 'error');
      }
    }
    renderProjectAttachmentsPreview();
    event.target.value = '';
    if (files.length && projectAttachments.length) showToast('Lista załączników została zaktualizowana.');
  });

  $('#partner-logo-input')?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.type === 'image/svg+xml') {
        if (file.size > 2 * 1024 * 1024) throw new Error('Plik SVG jest zbyt duży (maks. 2 MB).');
        partnerLogo = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Nie udało się odczytać SVG.'));
          reader.readAsDataURL(file);
        });
      } else {
        partnerLogo = await optimizeImage(file, 900, 600, 0.9);
      }
      updateImagePreview('partner-logo', partnerLogo, file.name);
      showToast('Logotyp został przygotowany.');
    } catch (error) {
      event.target.value = '';
      showToast(error.message || 'Nie udało się przetworzyć logotypu.', 'error');
    }
  });
  $('#partner-logo-remove')?.addEventListener('click', () => {
    partnerLogo = '';
    $('#partner-logo-input').value = '';
    updateImagePreview('partner-logo', '', '');
  });

  projectForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = $('#project-title').value.trim();
    const category = $('#project-category').value;
    const summary = $('#project-summary').value.trim();
    const description = $('#project-description').value.trim();
    const externalInput = $('#project-external-link').value.trim();
    const externalLink = safeExternalUrl(externalInput);
    if (externalInput && !externalLink) { showToast('Link zewnętrzny musi być poprawnym adresem HTTPS.', 'error'); return; }
    if (!title || !category || !summary || !description) { showToast('Uzupełnij nazwę, kategorię, krótki opis i opis projektu.', 'error'); return; }

    const records = store.readProjects();
    const existing = editingProjectId ? records.find((item) => item.id === editingProjectId) : null;
    const now = new Date().toISOString();
    const partnerIds = $$('#project-partner-options input:checked').map((input) => input.value);
    const record = {
      ...(existing || {}),
      id: existing?.id || store.createProjectId(),
      slug: store.uniqueSlug(title, records, existing?.id || ''),
      title,
      category,
      status: $('#project-status').value || 'planned',
      summary,
      description,
      coverImage: projectCover || null,
      gallery: projectGallery,
      attachments: projectAttachments,
      schoolDetails: {
        fundingName: $('#project-school-funding-name').value.trim(),
        fundingText: $('#project-school-funding-text').value.trim(),
        goals: $('#project-school-goals').value.trim(),
        results: $('#project-school-results').value.trim(),
        materialGroups: $('#project-school-material-groups').value.split('\n').map((item) => item.trim()).filter(Boolean)
      },
      studentDetails: {
        period: $('#project-student-period').value.trim(),
        team: $('#project-student-team').value.trim(),
        achievement: $('#project-student-achievement').value.trim(),
        impact: $('#project-student-impact').value.trim(),
        activities: $('#project-student-activities').value.split('\n').map((item) => item.trim()).filter(Boolean)
      },
      erasmusDetails: {
        country: $('#project-erasmus-country').value.trim(),
        location: $('#project-erasmus-location').value.trim(),
        period: $('#project-erasmus-period').value.trim(),
        programme: $('#project-erasmus-programme').value.trim(),
        fundingText: $('#project-erasmus-funding').value.trim(),
        vocationalGroups: $('#project-erasmus-groups').value.split('\n').map((item) => item.trim()).filter(Boolean),
        materialsToTransfer: $('#project-erasmus-materials').value.split('\n').map((item) => item.trim()).filter(Boolean),
        journal: collectJournalEntries()
      },
      partnerIds,
      externalLink,
      isDemo: false,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };
    const next = existing ? records.map((item) => item.id === existing.id ? record : item) : [record, ...records];
    if (!saveProjects(next)) return;
    resetProjectForm();
    showToast(existing ? 'Zmiany projektu zostały zapisane.' : 'Projekt został dodany.');
  });

  partnerForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('#partner-name').value.trim();
    const websiteInput = $('#partner-website').value.trim();
    const website = safeExternalUrl(websiteInput);
    if (!name) { showToast('Podaj nazwę partnera.', 'error'); return; }
    if (websiteInput && !website) { showToast('Strona internetowa musi być poprawnym adresem HTTPS.', 'error'); return; }
    const records = store.readPartners();
    const existing = editingPartnerId ? records.find((item) => item.id === editingPartnerId) : null;
    const now = new Date().toISOString();
    const record = {
      ...(existing || {}),
      id: existing?.id || store.createPartnerId(),
      name,
      website,
      note: $('#partner-note').value.trim(),
      logo: partnerLogo,
      verificationStatus: $('#partner-verification').value || 'review',
      isInventoryRecord: false,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };
    const next = existing ? records.map((item) => item.id === existing.id ? record : item) : [record, ...records];
    if (!savePartners(next)) return;
    resetPartnerForm();
    showToast(existing ? 'Zmiany partnera zostały zapisane.' : 'Partner został dodany.');
  });

  window.addEventListener('storage', (event) => {
    if (event.key === store.projectsKey) renderProjectList();
    if (event.key === store.partnersKey) {
      renderPartnerList();
      renderProjectPartnerOptions();
    }
  });

  setProjectCategoryFields();
  renderProjectList();
  renderPartnerList();
  renderProjectPartnerOptions();
  $('#projects-tab-count').textContent = String(store.readProjects().length);
  $('#partners-tab-count').textContent = String(store.readPartners().length);
})();
