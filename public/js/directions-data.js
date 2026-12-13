/* Shared direction records for the static ZST prototype.
   localStorage is used for local demonstrations; the future server API will replace this layer. */
(function initializeDirectionsStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.directions.v1';
  const LEVELS = Object.freeze({
    technikum: 'Technikum',
    vocational: 'Branżowa Szkoła I stopnia'
  });

  /* Candidate names collected during the initial site inventory.
     Every record remains marked for review until the current recruitment offer is confirmed. */
  const DEFAULT_DIRECTIONS = [
    { id: 'direction-tech-informatyk', slug: 'technik-informatyk', name: 'Technik informatyk', level: 'technikum', code: 'IT', image: 'assets/images/school/students-computer-lab-01.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-tech-logistyk', slug: 'technik-logistyk', name: 'Technik logistyk', level: 'technikum', code: 'LOG', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-tech-mechanik-cnc', slug: 'technik-mechanik-cnc', name: 'Technik mechanik CNC', level: 'technikum', code: 'CNC', image: 'assets/images/school/cnc-workshop-01.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-tech-mechatronik', slug: 'technik-mechatronik', name: 'Technik mechatronik', level: 'technikum', code: 'MEC', image: 'assets/images/school/students-mechatronics-lab-01.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-tech-robotyk', slug: 'technik-robotyk', name: 'Technik robotyk', level: 'technikum', code: 'ROB', image: 'assets/images/school/mechatronics-workshop-02.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-tech-elektronik', slug: 'technik-elektronik', name: 'Technik elektronik', level: 'technikum', code: 'EL', image: 'assets/images/school/motherboard-project.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-tech-process-printing', slug: 'technik-procesow-drukowania', name: 'Technik procesów drukowania', level: 'technikum', code: 'PD', image: 'assets/images/school/3d-printer.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-voc-magazynier-logistyk', slug: 'magazynier-logistyk', name: 'Magazynier-logistyk', level: 'vocational', code: 'ML', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-voc-mechatronik', slug: 'mechatronik-branzowa', name: 'Mechatronik', level: 'vocational', code: 'MEC', image: 'assets/images/school/students-mechatronics-lab-01.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true },
    { id: 'direction-voc-stolarz', slug: 'stolarz', name: 'Stolarz', level: 'vocational', code: 'ST', image: 'assets/images/school/woodworking-workshop-01.webp', summary: '', description: '', qualifications: [], learningAreas: [], careerPaths: [], verificationStatus: 'review', visible: true }
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeRecord(record) {
    const rawPoints = record.recruitmentPoints;
    const parsedPoints = rawPoints === null || rawPoints === undefined || rawPoints === ''
      ? null
      : Number(rawPoints);
    const recruitmentPoints = Number.isFinite(parsedPoints) && parsedPoints >= 0
      ? parsedPoints
      : null;

    return {
      ...record,
      recruitmentPoints,
      recruitmentYear: typeof record.recruitmentYear === 'string' ? record.recruitmentYear : '',
      recruitmentSubject1: typeof record.recruitmentSubject1 === 'string' ? record.recruitmentSubject1 : '',
      recruitmentSubject2: typeof record.recruitmentSubject2 === 'string' ? record.recruitmentSubject2 : '',
      imageId: typeof record.imageId === 'string' ? record.imageId : ''
    };
  }

  function readAll() {
    if (window.ZSTServerBridge?.enabled) {
      const serverRecords = window.ZSTServerBridge.read('directions', clone(DEFAULT_DIRECTIONS));
      return (Array.isArray(serverRecords) ? serverRecords : clone(DEFAULT_DIRECTIONS)).map(normalizeRecord);
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === null) {
        const initial = clone(DEFAULT_DIRECTIONS).map(normalizeRecord);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }

      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return clone(DEFAULT_DIRECTIONS).map(normalizeRecord);
      const imageById = new Map(DEFAULT_DIRECTIONS.map((record) => [record.id, record.image || '']));
      let records = parsed
        .filter((record) => record && typeof record === 'object' && typeof record.id === 'string')
        .map((record) => {
          const migrated = normalizeRecord(record);
          if (!Object.prototype.hasOwnProperty.call(record, 'image') && !migrated.image && imageById.get(migrated.id)) {
            migrated.image = imageById.get(migrated.id);
          }
          return migrated;
        });

      /* Migrate existing records with new optional image and recruitment properties. */
      if (JSON.stringify(records) !== JSON.stringify(parsed)) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      }
      return records;
    } catch (error) {
      console.warn('Direction records could not be read from local storage.', error);
      return clone(DEFAULT_DIRECTIONS).map(normalizeRecord);
    }
  }

  function saveAll(records) {
    if (!Array.isArray(records)) throw new TypeError('Direction records must be an array.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('directions', records);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent('zst:directions-updated'));
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('zst-directions-sync');
      channel.postMessage('updated');
      channel.close();
    }
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `direction-${window.crypto.randomUUID()}`;
    }
    return `direction-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }

  function createSlug(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ł/g, 'l')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function getLevelLabel(level) {
    return LEVELS[level] || 'Nieprzypisany poziom';
  }

  window.ZSTDirectionStore = Object.freeze({
    storageKey: STORAGE_KEY,
    levels: LEVELS,
    defaults: clone(DEFAULT_DIRECTIONS).map(normalizeRecord),
    readAll,
    saveAll,
    createId,
    createSlug,
    getLevelLabel
  });
})(window);
