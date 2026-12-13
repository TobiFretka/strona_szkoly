/* Contact page data store; server-rendered settings and submissions take priority when available. */
(function initializeContactModule(window) {
  'use strict';

  const STORAGE_KEY = 'zst.contact.submissions.v1';
  const DETAILS_KEY = 'zst.contact.details.v1';
  const CONTACT_DETAILS = Object.freeze({
    schoolName: 'Zespół Szkół Technicznych Tarnowo Podgórne',
    address: 'ul. Nowa 60, 62-080 Tarnowo Podgórne',
    management: [
      { name: 'Agata Herda', role: 'Dyrektor', email: 'dyrektor@zst-tp.pl' },
      { name: 'Marcin Kępara', role: 'Wicedyrektor', email: 'wicedyrektor@zsttp.nazwa.pl', needsVerification: true },
      { name: 'Katarzyna Witaszek', role: 'Wicedyrektor', email: 'wicedyrektor@zst-tp.pl' }
    ],
    practicalTrainingManager: {
      name: 'Barbara Szymczak',
      role: 'Kierownik szkolenia praktycznego',
      email: ''
    },
    offices: [
      {
        title: 'Sekretariat szkoły',
        employee: 'Joanna Wojtyńska',
        role: 'Referent',
        hours: '7:00–15:00',
        email: 'sekretariat@zst-tp.pl',
        phone: '+48 517 182 685'
      },
      {
        title: 'Sekretariat uczniowski',
        employee: 'Agnieszka Pachucka',
        role: 'Samodzielny referent',
        hours: '7:00–15:00',
        email: 'sekretariat@zst-tp.pl',
        phone: '+48 504 189 571'
      }
    ],
    privacyPolicyUrl: 'https://zst-tp.pl/polityka-prywatnosci/',
    informationClauseUrl: 'https://zst-tp.pl/klauzula-informacyjna/'
  });

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const serverStateElement = document.getElementById('zst-server-state') || document.getElementById('zst-contact-server-state');
  let serverState = {};
  try { serverState = serverStateElement ? JSON.parse(serverStateElement.value || '{}') : {}; }
  catch (error) { console.error('Server contact data could not be parsed.', error); }

  function normalizeHttpUrl(value) {
    const input = String(value || '').trim();
    if (!input) return '';
    try {
      const url = new URL(input);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function normalizeDetails(input) {
    const source = input && typeof input === 'object' ? input : {};
    const management = Array.isArray(source.management) ? source.management : CONTACT_DETAILS.management;
    const offices = Array.isArray(source.offices) ? source.offices : CONTACT_DETAILS.offices;
    return {
      ...clone(CONTACT_DETAILS),
      ...source,
      schoolName: String(source.schoolName ?? CONTACT_DETAILS.schoolName),
      address: String(source.address ?? CONTACT_DETAILS.address),
      management: management.filter((person) => person && typeof person === 'object').map((person) => ({
        name: String(person.name || ''), role: String(person.role || ''), email: String(person.email || ''),
        needsVerification: Boolean(person.needsVerification)
      })).filter((person) => person.name || person.role || person.email),
      practicalTrainingManager: {
        ...clone(CONTACT_DETAILS.practicalTrainingManager),
        ...(source.practicalTrainingManager || {}),
        name: String(source.practicalTrainingManager?.name ?? CONTACT_DETAILS.practicalTrainingManager.name),
        role: String(source.practicalTrainingManager?.role ?? CONTACT_DETAILS.practicalTrainingManager.role),
        email: String(source.practicalTrainingManager?.email ?? CONTACT_DETAILS.practicalTrainingManager.email)
      },
      offices: offices.filter((office) => office && typeof office === 'object').map((office) => ({
        title: String(office.title || ''), employee: String(office.employee || ''), role: String(office.role || ''),
        hours: String(office.hours || ''), email: String(office.email || ''), phone: String(office.phone || '')
      })).filter((office) => Object.values(office).some(Boolean)),
      privacyPolicyUrl: normalizeHttpUrl(source.privacyPolicyUrl ?? CONTACT_DETAILS.privacyPolicyUrl),
      informationClauseUrl: normalizeHttpUrl(source.informationClauseUrl ?? CONTACT_DETAILS.informationClauseUrl)
    };
  }

  function readDetails() {
    if (serverState.contactDetails) return normalizeDetails(serverState.contactDetails);
    try {
      const raw = window.localStorage.getItem(DETAILS_KEY);
      if (raw === null) {
        const initial = clone(CONTACT_DETAILS);
        window.localStorage.setItem(DETAILS_KEY, JSON.stringify(initial));
        return initial;
      }
      const normalized = normalizeDetails(JSON.parse(raw));
      if (JSON.stringify(normalized) !== JSON.stringify(JSON.parse(raw))) {
        window.localStorage.setItem(DETAILS_KEY, JSON.stringify(normalized));
      }
      return normalized;
    } catch (error) {
      console.warn('Contact details could not be read.', error);
      return clone(CONTACT_DETAILS);
    }
  }

  function saveDetails(details) {
    const normalized = normalizeDetails(details);
    if (!normalized.schoolName.trim() || !normalized.address.trim()) {
      throw new TypeError('Nazwa szkoły i adres są wymagane.');
    }
    window.localStorage.setItem(DETAILS_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('zst:contact-details-updated'));
    return clone(normalized);
  }

  function readAll() {
    if (Array.isArray(serverState.contactSubmissions)) return clone(serverState.contactSubmissions);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const records = JSON.parse(raw);
      if (!Array.isArray(records)) throw new TypeError('Contact submissions must be an array.');
      return records
        .filter((record) => record && typeof record.id === 'string')
        .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
    } catch (error) {
      console.warn('Contact submissions could not be read.', error);
      return [];
    }
  }

  function saveAll(records) {
    if (!Array.isArray(records)) throw new TypeError('Contact submissions must be an array.');
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent('zst:contact-updated'));
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `contact-${window.crypto.randomUUID()}`;
    }
    return `contact-${Date.now()}-${Math.random().toString(16).slice(2, 9)}`;
  }

  function createSubmission(input) {
    const subject = String(input?.subject || '').trim();
    const message = String(input?.message || '').trim();
    if (!subject || !message || input?.consentAccepted !== true) {
      throw new TypeError('Uzupełnij temat, wiadomość i wymagane potwierdzenie.');
    }

    const record = {
      id: createId(),
      name: String(input.name || '').trim(),
      email: String(input.email || '').trim(),
      subject,
      message,
      consentAccepted: true,
      createdAt: new Date().toISOString(),
      status: 'new'
    };
    const records = readAll();
    records.unshift(record);
    saveAll(records);
    return clone(record);
  }

  function updateStatus(id, status) {
    const allowedStatuses = new Set(['new', 'read', 'archived']);
    if (!allowedStatuses.has(status)) throw new TypeError('Unsupported contact submission status.');
    const records = readAll();
    const index = records.findIndex((record) => record.id === id);
    if (index < 0) return false;
    records[index] = { ...records[index], status, updatedAt: new Date().toISOString() };
    saveAll(records);
    return true;
  }

  function remove(id) {
    const records = readAll();
    const nextRecords = records.filter((record) => record.id !== id);
    if (nextRecords.length === records.length) return false;
    saveAll(nextRecords);
    return true;
  }

  window.ZSTContactData = CONTACT_DETAILS;
  window.ZSTContactServerState = Object.freeze(serverState);
  window.ZSTContactStore = Object.freeze({
    storageKey: STORAGE_KEY,
    detailsKey: DETAILS_KEY,
    readDetails,
    saveDetails,
    readAll,
    saveAll,
    createSubmission,
    updateStatus,
    remove
  });
})(window);
