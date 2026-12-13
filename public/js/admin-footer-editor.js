/* Server-backed editor for the social links displayed in the public footer. */
(function initializeFooterEditor() {
  'use strict';
  const stateElement = document.getElementById('zst-server-state');
  const form = document.getElementById('footer-editor-form');
  if (!stateElement || !form) return;

  let state;
  try { state = JSON.parse(stateElement.value || '{}'); }
  catch (error) { console.error('Footer settings could not be parsed.', error); return; }

  const list = document.getElementById('footer-editor-list');
  const preview = document.getElementById('footer-editor-preview');
  const status = document.getElementById('footer-editor-status');
  const payload = document.getElementById('footer-editor-payload');
  const formOptions = [
    ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'],
    ['youtube', 'YouTube'], ['linkedin', 'LinkedIn'], ['x', 'X']
  ];

  function createId() {
    return window.crypto?.randomUUID ? window.crypto.randomUUID() : `social-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function makeInputLabel(text, control) {
    const label = document.createElement('label');
    label.className = 'footer-editor-field';
    const caption = document.createElement('span');
    caption.textContent = text;
    label.append(caption, control);
    return label;
  }

  function renderRows(items) {
    list.replaceChildren();
    items.forEach((item, index) => {
      const row = document.createElement('article');
      row.className = 'footer-editor-row';
      row.dataset.socialRow = '';
      row.dataset.id = item.id || createId();

      const select = document.createElement('select');
      select.className = 'admin-input';
      select.dataset.field = 'platform';
      formOptions.forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        option.selected = item.platform === value;
        select.append(option);
      });

      const url = document.createElement('input');
      url.className = 'admin-input';
      url.type = 'url';
      url.placeholder = 'https://...';
      url.maxLength = 500;
      url.value = item.url || '';
      url.dataset.field = 'url';

      const visibleLabel = document.createElement('label');
      visibleLabel.className = 'footer-editor-visible';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = Boolean(item.enabled);
      checkbox.dataset.field = 'enabled';
      const visibleText = document.createElement('span');
      visibleText.textContent = 'Widoczny';
      visibleLabel.append(checkbox, visibleText);

      const remove = document.createElement('button');
      remove.className = 'admin-icon-button footer-editor-remove';
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Usuń profil ${index + 1}`);
      remove.dataset.removeSocial = '';

      row.append(makeInputLabel('Serwis', select), makeInputLabel('Adres profilu', url), visibleLabel, remove);
      list.append(row);
    });
    renderPreview();
  }

  function readRows() {
    return [...list.querySelectorAll('[data-social-row]')].map((row) => ({
      id: row.dataset.id,
      platform: row.querySelector('[data-field="platform"]').value,
      url: row.querySelector('[data-field="url"]').value.trim(),
      enabled: row.querySelector('[data-field="enabled"]').checked
    }));
  }

  function renderPreview() {
    preview.replaceChildren();
    const labels = Object.fromEntries(formOptions);
    readRows().filter((item) => item.enabled && item.url).forEach((item) => {
      const icon = document.createElement('span');
      icon.className = 'footer-editor-preview__icon';
      icon.title = labels[item.platform] || item.platform;
      icon.textContent = ({ facebook: 'f', instagram: '◎', tiktok: '♪', youtube: '▶', linkedin: 'in', x: '𝕏' })[item.platform] || '?';
      preview.append(icon);
    });
    if (!preview.childElementCount) {
      const empty = document.createElement('span');
      empty.className = 'footer-editor-preview__empty';
      empty.textContent = 'Brak widocznych profili';
      preview.append(empty);
    }
  }

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-social]');
    if (!button) return;
    button.closest('[data-social-row]')?.remove();
    renderPreview();
  });
  list.addEventListener('input', renderPreview);
  list.addEventListener('change', renderPreview);

  document.getElementById('footer-add-link').addEventListener('click', () => {
    const rows = readRows();
    if (rows.length >= 12) {
      status.textContent = 'Możesz dodać maksymalnie 12 profili.';
      status.dataset.status = 'error';
      return;
    }
    rows.push({ id: createId(), platform: 'facebook', url: '', enabled: false });
    renderRows(rows);
    list.lastElementChild?.querySelector('select')?.focus();
  });

  form.addEventListener('submit', (event) => {
    if (!form.reportValidity()) {
      event.preventDefault();
      return;
    }
    const items = readRows();
    const invalidEnabled = items.find((item) => item.enabled && !item.url);
    if (invalidEnabled) {
      event.preventDefault();
      status.textContent = 'Każdy widoczny profil musi mieć uzupełniony adres URL.';
      status.dataset.status = 'error';
      return;
    }
    payload.value = JSON.stringify({ socialLinks: items });
    status.textContent = 'Zapisywanie ustawień na serwerze…';
    status.dataset.status = 'info';
  });

  if (new URLSearchParams(window.location.search).get('saved') === '1') {
    status.textContent = 'Ustawienia stopki zostały zapisane.';
    status.dataset.status = 'success';
  }

  renderRows(state.footerSettings?.socialLinks || []);
})();
