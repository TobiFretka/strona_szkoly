/* Shared student information for the public hub and its prototype editor. */
(function initializeStudentHubStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.student-hub.v1';
  const COUNCIL_PLACEHOLDERS = [
    'assets/images/staff/staff-placeholder-green.svg',
    'assets/images/staff/staff-placeholder-red.svg',
    'assets/images/staff/staff-placeholder-yellow.svg'
  ];
  const COUNCIL_DESCRIPTION = 'Opis zostanie uzupełniony po przekazaniu zatwierdzonych informacji.';

  const DEFAULT_DATA = {
    schoolYear: '2026/2027',
    council: [
      { id: 'council-chair', position: 'Przewodniczący / przewodnicząca', firstName: '', lastName: '', description: COUNCIL_DESCRIPTION, photo: COUNCIL_PLACEHOLDERS[0], photoName: '', isDemo: true, status: 'review' },
      { id: 'council-deputy', position: 'Zastępca przewodniczącego', firstName: '', lastName: '', description: COUNCIL_DESCRIPTION, photo: COUNCIL_PLACEHOLDERS[1], photoName: '', isDemo: true, status: 'review' },
      { id: 'council-treasurer', position: 'Skarbnik', firstName: '', lastName: '', description: COUNCIL_DESCRIPTION, photo: COUNCIL_PLACEHOLDERS[2], photoName: '', isDemo: true, status: 'review' },
      { id: 'council-secretary', position: 'Sekretarz', firstName: '', lastName: '', description: COUNCIL_DESCRIPTION, photo: COUNCIL_PLACEHOLDERS[0], photoName: '', isDemo: true, status: 'review' },
      { id: 'council-advisors', position: 'Opiekunowie samorządu', firstName: '', lastName: '', description: COUNCIL_DESCRIPTION, photo: COUNCIL_PLACEHOLDERS[1], photoName: '', isDemo: true, status: 'review' }
    ],
    supportPeople: [
      {
        id: 'support-pedagogue',
        position: 'Pedagożka specjalna',
        name: 'Zofia Drossel-Jórdeczka',
        location: 'Pokój 311',
        description: 'Dane przeniesione z obecnej strony szkoły — wymagają potwierdzenia przed publikacją.',
        status: 'review'
      },
      {
        id: 'support-psychologist',
        position: 'Psycholog szkolny',
        name: 'Oliwia Majka',
        location: 'Pokój 328',
        description: 'Dane przeniesione z obecnej strony szkoły — wymagają potwierdzenia przed publikacją.',
        status: 'review'
      }
    ],
    careerGuidance: {
      title: 'Doradztwo zawodowe',
      description: 'Informacje o konsultacjach, osobie odpowiedzialnej i dostępnych materiałach zostaną uzupełnione po potwierdzeniu przez szkołę.'
    }
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));

  function normalizeCouncil(records) {
    if (!Array.isArray(records)) return clone(DEFAULT_DATA.council);

    return records.map((member, index) => {
      const record = member && typeof member === 'object' ? member : {};
      let firstName = String(record.firstName || '').trim();
      let lastName = String(record.lastName || '').trim();
      const legacyName = String(record.name || '').trim();

      // Migrate the former single full-name field without treating its placeholder as a real name.
      if (!firstName && !lastName && legacyName && legacyName.toLocaleLowerCase('pl-PL') !== 'do uzupełnienia') {
        const nameParts = legacyName.split(/\s+/);
        firstName = nameParts.shift() || '';
        lastName = nameParts.join(' ');
      }

      return {
        id: String(record.id || `council-member-${index + 1}`),
        position: String(record.position || 'Funkcja do uzupełnienia'),
        firstName,
        lastName,
        description: String(record.description || COUNCIL_DESCRIPTION),
        photo: String(record.photo || COUNCIL_PLACEHOLDERS[index % COUNCIL_PLACEHOLDERS.length]).replace(/^\/assets\//, 'assets/'),
        photoName: String(record.photoName || ''),
        isDemo: record.isDemo === undefined ? true : Boolean(record.isDemo),
        status: String(record.status || 'review'),
        createdAt: record.createdAt || null,
        updatedAt: record.updatedAt || null
      };
    });
  }

  function read() {
    if (window.ZSTServerBridge?.enabled) {
      const parsed = window.ZSTServerBridge.read('studentHub', clone(DEFAULT_DATA));
      if (!parsed || typeof parsed !== 'object') return clone(DEFAULT_DATA);
      return {
        ...clone(DEFAULT_DATA),
        ...parsed,
        council: normalizeCouncil(parsed.council),
        supportPeople: Array.isArray(parsed.supportPeople) ? parsed.supportPeople : clone(DEFAULT_DATA.supportPeople),
        careerGuidance: { ...clone(DEFAULT_DATA.careerGuidance), ...(parsed.careerGuidance || {}) }
      };
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === null) {
        const initial = clone(DEFAULT_DATA);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }

      const parsed = JSON.parse(stored);
      if (!parsed || typeof parsed !== 'object') throw new TypeError('Student hub data must be an object.');
      const normalized = {
        ...clone(DEFAULT_DATA),
        ...parsed,
        council: normalizeCouncil(parsed.council),
        supportPeople: Array.isArray(parsed.supportPeople) ? parsed.supportPeople : clone(DEFAULT_DATA.supportPeople),
        careerGuidance: { ...clone(DEFAULT_DATA.careerGuidance), ...(parsed.careerGuidance || {}) }
      };

      if (JSON.stringify(normalized) !== JSON.stringify(parsed)) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      }
      return normalized;
    } catch (error) {
      console.warn('Student hub data could not be read.', error);
      return clone(DEFAULT_DATA);
    }
  }

  function save(data) {
    if (!data || typeof data !== 'object') throw new TypeError('Student hub data must be an object.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('studentHub', data);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('zst:student-hub-updated'));
  }

  function createId(prefix = 'student') {
    const uuid = window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    return `${prefix}-${uuid}`;
  }

  window.ZSTStudentHubStore = Object.freeze({
    storageKey: STORAGE_KEY,
    defaults: clone(DEFAULT_DATA),
    councilPlaceholders: COUNCIL_PLACEHOLDERS.slice(),
    read,
    save,
    createId
  });
})(window);
