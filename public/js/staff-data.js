/* Shared staff data and local prototype storage.
   The browser storage is temporary demo storage, not the future server database. */
(function initializeStaffStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.staff.v1';

  const CATEGORIES = Object.freeze({
    management: 'Dyrekcja',
    teachers: 'Grono pedagogiczne',
    trainingManager: 'Kierownik szkolenia praktycznego'
  });

  const DEFAULT_STAFF = [
    {
      id: 'demo-management-001',
      firstName: 'Anna',
      lastName: 'Przykładowa',
      category: 'management',
      managementRole: 'director',
      description: 'Dane demonstracyjne. W tym miejscu znajdzie się krótki opis funkcji i zakresu odpowiedzialności pracownika.',
      photo: 'assets/images/staff/staff-placeholder-green.svg',
      isDemo: true,
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z'
    },
    {
      id: 'demo-management-002',
      firstName: 'Marek',
      lastName: 'Testowy',
      category: 'management',
      managementRole: 'deputyDirector',
      description: 'Dane demonstracyjne. Przykładowy opis stanowiska; treść zostanie zastąpiona zweryfikowanymi informacjami.',
      photo: 'assets/images/staff/staff-placeholder-red.svg',
      isDemo: true,
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z'
    },
    {
      id: 'demo-teacher-001',
      firstName: 'Aleksandra',
      lastName: 'Demonstracyjna',
      category: 'teachers',
      description: 'Przykładowy opis nauczyciela. Można tu umieścić nauczane przedmioty, obszar specjalizacji lub dodatkowe informacje.',
      photo: 'assets/images/staff/staff-placeholder-green.svg',
      isDemo: true,
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z'
    },
    {
      id: 'demo-teacher-002',
      firstName: 'Piotr',
      lastName: 'Przykładowy',
      category: 'teachers',
      description: 'Dane demonstracyjne. Tutaj może znaleźć się opis nauczanych przedmiotów i dodatkowych funkcji.',
      photo: 'assets/images/staff/staff-placeholder-yellow.svg',
      isDemo: true,
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z'
    },
    {
      id: 'demo-training-manager-001',
      firstName: 'Barbara',
      lastName: 'Szymczak',
      category: 'trainingManager',
      description: 'Opis i zdjęcie do uzupełnienia. Imię i nazwisko kierownika szkolenia praktycznego przekazane w założeniach projektu.',
      photo: 'assets/images/staff/staff-placeholder-yellow.svg',
      isDemo: false,
      isPartial: true,
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z'
    }
  ];

  function cloneDefaults() {
    return DEFAULT_STAFF.map((person) => ({ ...person }));
  }

  function migrateRecords(records) {
    let changed = false;
    const migrated = records.map((person) => {
      let next = person;
      if (typeof next.photo === 'string' && next.photo.startsWith('/assets/')) {
        next = { ...next, photo: next.photo.replace(/^\/assets\//, 'assets/') };
        changed = true;
      }

      if (next.category !== 'management' || next.managementRole) return next;

      const legacyDemoRoles = {
        'demo-management-001': 'director',
        'demo-management-002': 'deputyDirector'
      };
      const managementRole = legacyDemoRoles[next.id];
      if (!managementRole) return next;

      changed = true;
      return { ...next, managementRole };
    });

    return { records: migrated, changed };
  }

  function readAll() {
    if (window.ZSTServerBridge?.enabled) {
      const serverRecords = window.ZSTServerBridge.read('staff', cloneDefaults());
      return Array.isArray(serverRecords) ? migrateRecords(serverRecords).records : cloneDefaults();
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === null) {
        const initial = cloneDefaults();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }

      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return cloneDefaults();
      const migration = migrateRecords(parsed);
      if (migration.changed) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migration.records));
      return migration.records;
    } catch (error) {
      console.warn('Staff data could not be read from local storage.', error);
      return cloneDefaults();
    }
  }

  function saveAll(records) {
    if (!Array.isArray(records)) {
      throw new TypeError('Staff records must be an array.');
    }
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('staff', records);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `staff-${window.crypto.randomUUID()}`;
    }
    return `staff-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }

  function getCategoryLabel(category) {
    return CATEGORIES[category] || 'Nieprzypisana kategoria';
  }

  window.ZSTStaffStore = Object.freeze({
    storageKey: STORAGE_KEY,
    categories: CATEGORIES,
    defaults: cloneDefaults(),
    readAll,
    saveAll,
    createId,
    getCategoryLabel
  });
})(window);
