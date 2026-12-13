/* Shared library information and curated resources. */
(function initializeLibraryStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.library-info.v1';
  const DEFAULT_DATA = {
    intro: 'Biblioteka szkolna — miejsce, w którym można znaleźć książki, materiały edukacyjne i inspiracje do czytania. Szczegóły organizacyjne zostaną uzupełnione po potwierdzeniu przez szkołę.',
    location: 'Do uzupełnienia',
    librarianName: 'Małgorzata Tomelka',
    librarianRole: 'Nauczyciel bibliotekarz',
    librarianNote: 'Dane przeniesione z obecnej strony szkoły — wymagają potwierdzenia.',
    contact: 'Do uzupełnienia',
    openingHours: [
      { day: 'Poniedziałek', hours: 'Do uzupełnienia' },
      { day: 'Wtorek', hours: 'Do uzupełnienia' },
      { day: 'Środa', hours: 'Do uzupełnienia' },
      { day: 'Czwartek', hours: 'Do uzupełnienia' },
      { day: 'Piątek', hours: 'Do uzupełnienia' }
    ],
    resources: [
      { id: 'library-resource-ebook', title: 'E-książka: Życie jest ekscytujące', description: 'Publikacja tworzona przez uczniów ZST od 2022 roku; zawiera opowiadania i wiersze związane z konkursem literackim.', url: 'https://zst-tp.pl/e-ksiazka-zycie-jest-ekscytujace/', category: 'twórczość uczniów', sourceStatus: 'review', visible: true },
      { id: 'library-resource-young-writer', title: 'Młody Pisarz ZST', description: 'Informacje o kolejnych edycjach szkolnego konkursu literackiego.', url: 'https://zst-tp.pl/mlody-pisarz-zst-tarnowo-podgorne/', category: 'konkurs literacki', sourceStatus: 'review', visible: true },
      { id: 'library-resource-recommended', title: 'Polecane książki', description: 'Zestawienie tytułów polecanych przez bibliotekę.', url: 'https://zst-tp.pl/polecane-ksiazki/', category: 'czytelnictwo', sourceStatus: 'review', visible: true },
      { id: 'library-resource-ukrainian', title: 'Ebooki w języku ukraińskim', description: 'Zbiór odnośników do cyfrowych materiałów i podręczników w języku ukraińskim. Aktualność zasobów należy sprawdzić.', url: 'https://zst-tp.pl/ebooki-w-jezyku-ukrainskim/', category: 'zasoby cyfrowe', sourceStatus: 'review', visible: true },
      { id: 'library-resource-friends', title: 'Przyjaciele biblioteki', description: 'Informacje o osobach i instytucjach wspierających bibliotekę.', url: 'https://zst-tp.pl/przyjaciele-biblioteki/', category: 'współpraca', sourceStatus: 'review', visible: true }
    ]
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));

  function read() {
    if (window.ZSTServerBridge?.enabled) {
      const parsed = window.ZSTServerBridge.read('library', clone(DEFAULT_DATA));
      if (!parsed || typeof parsed !== 'object') return clone(DEFAULT_DATA);
      return {
        ...clone(DEFAULT_DATA),
        ...parsed,
        openingHours: Array.isArray(parsed.openingHours) ? parsed.openingHours : clone(DEFAULT_DATA.openingHours),
        resources: Array.isArray(parsed.resources) ? parsed.resources : clone(DEFAULT_DATA.resources)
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
      if (!parsed || typeof parsed !== 'object') throw new TypeError('Library data must be an object.');
      return {
        ...clone(DEFAULT_DATA),
        ...parsed,
        openingHours: Array.isArray(parsed.openingHours) ? parsed.openingHours : clone(DEFAULT_DATA.openingHours),
        resources: Array.isArray(parsed.resources) ? parsed.resources : clone(DEFAULT_DATA.resources)
      };
    } catch (error) {
      console.warn('Library data could not be read.', error);
      return clone(DEFAULT_DATA);
    }
  }

  function save(data) {
    if (!data || typeof data !== 'object') throw new TypeError('Library data must be an object.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('library', data);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('zst:library-updated'));
  }

  function createId() {
    const uuid = window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    return `library-resource-${uuid}`;
  }

  window.ZSTLibraryStore = Object.freeze({ storageKey: STORAGE_KEY, defaults: clone(DEFAULT_DATA), read, save, createId });
})(window);
