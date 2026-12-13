/* Server-backed contact inbox and tab navigation. Mutations use regular HTML forms. */
(function initializeContactInbox() {
  'use strict';

  const store = window.ZSTContactStore;
  const state = window.ZSTContactServerState || {};
  if (!store || !Array.isArray(state.contactSubmissions)) return;

  const elements = {
    list: document.getElementById('contact-inbox-list'),
    empty: document.getElementById('contact-inbox-empty'),
    search: document.getElementById('contact-inbox-search'),
    filter: document.getElementById('contact-inbox-filter'),
    count: document.getElementById('contact-inbox-count'),
    newCount: document.getElementById('contact-new-count'),
    readCount: document.getElementById('contact-read-count'),
    archivedCount: document.getElementById('contact-archived-count'),
    tabCount: document.getElementById('contact-tab-count'),
    detailEmpty: document.getElementById('contact-detail-empty'),
    detailContent: document.getElementById('contact-detail-content'),
    detailMeta: document.getElementById('contact-detail-meta'),
    detailSubject: document.getElementById('contact-detail-subject'),
    detailMessage: document.getElementById('contact-detail-message'),
    detailActions: document.getElementById('contact-detail-actions')
  };

  let records = [...state.contactSubmissions];
  let selectedId = state.selectedSubmissionId || null;

  const statusLabels = Object.freeze({ new: 'Nowa', read: 'Przeczytana', archived: 'Zarchiwizowana' });
  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Nieznana data';
    return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  };

  function createElement(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function getVisibleRecords() {
    const query = String(elements.search?.value || '').trim().toLocaleLowerCase('pl-PL');
    const filter = elements.filter?.value || 'all';
    return records.filter((record) => {
      const matchesStatus = filter === 'all' || record.status === filter;
      const searchable = `${record.subject || ''} ${record.name || ''} ${record.email || ''} ${record.message || ''}`.toLocaleLowerCase('pl-PL');
      return matchesStatus && (!query || searchable.includes(query));
    });
  }

  function appendHidden(form, name, value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value ?? '');
    form.append(input);
  }

  function createMutationForm(action, record, status, buttonText, buttonClass = 'button button--secondary') {
    const form = createElement('form', 'contact-inbox-action-form');
    form.method = 'post';
    form.action = action;
    appendHidden(form, '_csrf', state.csrfToken);
    appendHidden(form, 'id', record.id);
    if (status) appendHidden(form, 'status', status);
    const button = createElement('button', buttonClass, buttonText);
    button.type = 'submit';
    form.append(button);
    return form;
  }

  function renderStats() {
    const newCount = records.filter((record) => record.status === 'new').length;
    elements.newCount.textContent = String(newCount);
    elements.readCount.textContent = String(records.filter((record) => record.status === 'read').length);
    elements.archivedCount.textContent = String(records.filter((record) => record.status === 'archived').length);
    if (elements.tabCount) elements.tabCount.textContent = String(newCount);
  }

  function renderList() {
    const visible = getVisibleRecords();
    elements.list.replaceChildren();
    elements.count.textContent = `${visible.length} ${visible.length === 1 ? 'wiadomość' : 'wiadomości'}`;
    elements.empty.hidden = visible.length > 0;

    visible.forEach((record) => {
      const button = createElement('button', 'contact-inbox-item');
      button.type = 'button';
      button.dataset.id = record.id;
      button.dataset.status = record.status;
      button.setAttribute('aria-current', String(record.id === selectedId));

      const top = createElement('span', 'contact-inbox-item__top');
      top.append(createElement('strong', 'contact-inbox-item__subject', record.subject || '(bez tematu)'));
      top.append(createElement('span', 'contact-inbox-item__status', statusLabels[record.status] || 'Nieznany status'));

      const bottom = createElement('span', 'contact-inbox-item__bottom');
      bottom.append(createElement('span', 'contact-inbox-item__sender', record.name || record.email || 'Nadawca niepodany'));
      bottom.append(createElement('time', 'contact-inbox-item__date', formatDate(record.createdAt)));
      button.append(top, bottom);
      elements.list.append(button);
    });
  }

  function appendMeta(label, value, href = '') {
    const item = createElement('div', 'contact-inbox-detail__meta-item');
    item.append(createElement('span', '', label));
    if (href) {
      const link = createElement('a', '', value);
      link.href = href;
      item.append(link);
    } else {
      item.append(createElement('strong', '', value));
    }
    elements.detailMeta.append(item);
  }

  function renderDetail() {
    const record = records.find((item) => item.id === selectedId);
    if (!record) {
      selectedId = null;
      elements.detailEmpty.hidden = false;
      elements.detailContent.hidden = true;
      return;
    }

    elements.detailEmpty.hidden = true;
    elements.detailContent.hidden = false;
    elements.detailMeta.replaceChildren();
    appendMeta('Nadawca', record.name || 'Nie podano');
    appendMeta('Adres e-mail', record.email || 'Nie podano', record.email ? `mailto:${record.email}` : '');
    appendMeta('Data otrzymania', formatDate(record.createdAt));
    appendMeta('Status', statusLabels[record.status] || 'Nieznany');
    elements.detailSubject.textContent = record.subject || '(bez tematu)';
    elements.detailMessage.textContent = record.message || '';
    elements.detailActions.replaceChildren();

    const nextReadStatus = record.status === 'new' ? 'read' : record.status === 'archived' ? 'read' : 'new';
    const readLabel = record.status === 'new' ? 'Oznacz jako przeczytaną' : record.status === 'archived' ? 'Przywróć jako przeczytaną' : 'Oznacz jako nową';
    elements.detailActions.append(createMutationForm('/admin/contact/submission/status', record, nextReadStatus, readLabel));

    const nextArchiveStatus = record.status === 'archived' ? 'read' : 'archived';
    const archiveLabel = record.status === 'archived' ? 'Przywróć do skrzynki' : 'Archiwizuj';
    elements.detailActions.append(createMutationForm('/admin/contact/submission/status', record, nextArchiveStatus, archiveLabel));

    const senderEmail = String(record.email || '').trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
      const replyLink = createElement('a', 'button button--primary', 'Odpowiedz w programie pocztowym');
      replyLink.href = `mailto:${senderEmail}?subject=${encodeURIComponent(`Re: ${record.subject || 'Wiadomość'}`)}`;
      elements.detailActions.append(replyLink);
    }

    elements.detailActions.append(createMutationForm('/admin/contact/submission/delete', record, '', 'Usuń wiadomość', 'button button--accent-red'));
  }

  function render() {
    renderStats();
    if (selectedId && !records.some((record) => record.id === selectedId)) selectedId = null;
    renderList();
    renderDetail();
  }

  function setActiveTab(tabName) {
    document.querySelectorAll('[data-editor-tab]').forEach((button) => {
      const active = button.dataset.editorTab === tabName;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll('[data-editor-panel]').forEach((panel) => {
      const active = panel.dataset.editorPanel === tabName;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }

  elements.list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    selectedId = button.dataset.id;
    render();
  });

  elements.search.addEventListener('input', renderList);
  elements.filter.addEventListener('change', renderList);
  elements.detailActions.addEventListener('submit', (event) => {
    const form = event.target.closest('form[action="/admin/contact/submission/delete"]');
    if (form && !window.confirm('Czy na pewno usunąć tę wiadomość?')) event.preventDefault();
  });

  document.querySelectorAll('[data-editor-tab]').forEach((button) => {
    button.addEventListener('click', () => setActiveTab(button.dataset.editorTab));
  });

  const requestedTab = new URLSearchParams(window.location.search).get('tab');
  setActiveTab(requestedTab === 'inbox' ? 'inbox' : 'settings');
  render();
})();
