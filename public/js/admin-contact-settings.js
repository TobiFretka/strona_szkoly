/* Server-backed editor for the public contact page. */
(function initializeContactSettingsEditor() {
  'use strict';
  const stateElement = document.getElementById('zst-server-state');
  const form = document.getElementById('contact-settings-form');
  if (!stateElement || !form) return;

  let serverState = {};
  try { serverState = JSON.parse(stateElement.value || '{}'); }
  catch (error) { console.error('Contact settings could not be read.', error); return; }

  const byId = (id) => document.getElementById(id);
  const managementRoot = byId('contact-management-fields');
  const officesRoot = byId('contact-office-fields');
  const status = byId('contact-settings-status');
  const payloadInput = byId('contact-settings-payload');

  function makeField(labelText, fieldName, value, type = 'text') {
    const label = document.createElement('label');
    label.className = 'contact-settings-field';
    label.append(document.createTextNode(labelText));
    const input = document.createElement('input');
    input.className = 'admin-input';
    input.type = type;
    input.dataset.field = fieldName;
    input.value = value || '';
    input.maxLength = type === 'email' || type === 'url' ? 500 : 220;
    label.append(input);
    return label;
  }

  function makeRemoveButton(label) {
    const button = document.createElement('button');
    button.className = 'admin-icon-button contact-settings-remove';
    button.type = 'button';
    button.textContent = '×';
    button.setAttribute('aria-label', label);
    button.dataset.removeContactRow = '';
    return button;
  }

  function renderManagement(records) {
    managementRoot.replaceChildren();
    records.forEach((person, index) => {
      const row = document.createElement('article');
      row.className = 'contact-settings-row';
      row.dataset.contactRow = 'management';
      row.dataset.needsVerification = String(Boolean(person.needsVerification));
      row.append(makeField('Imię i nazwisko', 'name', person.name));
      row.append(makeField('Stanowisko', 'role', person.role));
      row.append(makeField('E-mail', 'email', person.email, 'email'));
      row.append(makeRemoveButton(`Usuń osobę ${index + 1}`));
      managementRoot.append(row);
    });
  }

  function renderOffices(records) {
    officesRoot.replaceChildren();
    records.forEach((office, index) => {
      const row = document.createElement('article');
      row.className = 'contact-settings-row contact-settings-row--office';
      row.dataset.contactRow = 'office';
      row.append(makeField('Nazwa punktu kontaktu', 'title', office.title));
      row.append(makeField('Imię i nazwisko', 'employee', office.employee));
      row.append(makeField('Stanowisko', 'role', office.role));
      row.append(makeField('Godziny pracy', 'hours', office.hours));
      row.append(makeField('E-mail', 'email', office.email, 'email'));
      row.append(makeField('Telefon', 'phone', office.phone, 'tel'));
      row.append(makeRemoveButton(`Usuń sekretariat ${index + 1}`));
      officesRoot.append(row);
    });
  }

  function fillForm() {
    const details = serverState.contactDetails || {};
    byId('contact-setting-school-name').value = details.schoolName || '';
    byId('contact-setting-address').value = details.address || '';
    byId('contact-setting-privacy').value = details.privacyPolicyUrl || '';
    byId('contact-setting-clause').value = details.informationClauseUrl || '';
    byId('contact-setting-manager-name').value = details.practicalTrainingManager?.name || '';
    byId('contact-setting-manager-role').value = details.practicalTrainingManager?.role || '';
    byId('contact-setting-manager-email').value = details.practicalTrainingManager?.email || '';
    renderManagement(Array.isArray(details.management) ? details.management : []);
    renderOffices(Array.isArray(details.offices) ? details.offices : []);
  }

  function readRows(container) {
    return [...container.querySelectorAll('[data-contact-row]')].map((row) => {
      const record = {};
      row.querySelectorAll('[data-field]').forEach((input) => { record[input.dataset.field] = input.value.trim(); });
      if (row.dataset.contactRow === 'management') record.needsVerification = row.dataset.needsVerification === 'true';
      return record;
    });
  }

  function addManagementRow() {
    renderManagement([...readRows(managementRoot), { name: '', role: '', email: '' }]);
    managementRoot.lastElementChild?.querySelector('input')?.focus();
  }

  function addOfficeRow() {
    renderOffices([...readRows(officesRoot), { title: '', employee: '', role: '', hours: '', email: '', phone: '' }]);
    officesRoot.lastElementChild?.querySelector('input')?.focus();
  }

  managementRoot.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-contact-row]');
    if (button) button.closest('[data-contact-row]')?.remove();
  });
  officesRoot.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-contact-row]');
    if (button) button.closest('[data-contact-row]')?.remove();
  });
  byId('contact-management-add').addEventListener('click', addManagementRow);
  byId('contact-office-add').addEventListener('click', addOfficeRow);

  form.addEventListener('submit', (event) => {
    if (!form.reportValidity()) {
      event.preventDefault();
      return;
    }
    const details = {
      schoolName: byId('contact-setting-school-name').value.trim(),
      address: byId('contact-setting-address').value.trim(),
      privacyPolicyUrl: byId('contact-setting-privacy').value.trim(),
      informationClauseUrl: byId('contact-setting-clause').value.trim(),
      management: readRows(managementRoot),
      practicalTrainingManager: {
        name: byId('contact-setting-manager-name').value.trim(),
        role: byId('contact-setting-manager-role').value.trim(),
        email: byId('contact-setting-manager-email').value.trim()
      },
      offices: readRows(officesRoot)
    };
    payloadInput.value = JSON.stringify(details);
    status.textContent = 'Zapisywanie zmian na serwerze…';
    status.dataset.status = 'info';
  });

  if (new URLSearchParams(window.location.search).get('saved') === '1') {
    status.textContent = 'Dane kontaktowe zostały zapisane na serwerze.';
    status.dataset.status = 'success';
  }

  fillForm();
})();
