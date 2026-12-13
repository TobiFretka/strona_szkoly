/* Server mode adapter. Writes use ordinary HTML POST forms, not fetch() or a REST API. */
(function initializeZstServerBridge(window, document) {
  'use strict';

  const stateNode = document.getElementById('zst-server-state');
  if (!stateNode) return;

  let state = {};
  try {
    state = JSON.parse(stateNode.textContent || '{}');
  } catch (error) {
    console.error('Nie udało się odczytać danych serwera.', error);
  }

  const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value));

  function createHiddenInput(form, name, value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = typeof value === 'string' ? value : JSON.stringify(value);
    form.append(input);
  }

  function post(path, payload) {
    const form = document.createElement('form');
    form.method = 'post';
    form.action = path;
    form.hidden = true;
    createHiddenInput(form, '_csrf', state.csrfToken || '');
    createHiddenInput(form, 'payload', payload);
    document.body.append(form);
    form.submit();
  }

  function save(resource, payload) {
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(resource)) throw new TypeError('Nieprawidłowa nazwa modułu.');
    post(`/admin/content/${encodeURIComponent(resource)}/save`, payload);
    return clone(payload);
  }

  function saveBatch(resources) {
    post('/admin/content/batch-save', resources);
    return clone(resources);
  }

  window.ZSTServerBridge = Object.freeze({
    enabled: true,
    read(resource, fallbackValue) {
      return clone(Object.prototype.hasOwnProperty.call(state, resource) && state[resource] !== null
        ? state[resource]
        : fallbackValue);
    },
    save,
    saveBatch,
    csrfToken: state.csrfToken || ''
  });

  if (new URLSearchParams(window.location.search).get('saved') === '1') {
    const addNotice = () => {
      const notice = document.createElement('div');
      notice.className = 'server-save-notice';
      notice.setAttribute('role', 'status');
      notice.textContent = 'Zmiany zostały zapisane na serwerze i są dostępne dla pozostałych administratorów.';
      const main = document.querySelector('main') || document.body;
      main.insertBefore(notice, main.firstChild);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNotice, { once: true });
    else addNotice();
  }
})(window, document);
