/* Shared article records for the public website and the local admin prototype. */
(function initializeNewsStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.news.v1';
  const CATEGORY_LABELS = Object.freeze({
    event: { label: 'Wydarzenia', accent: 'yellow' },
    notice: { label: 'Komunikaty', accent: 'red' },
    project: { label: 'Projekty', accent: 'green' },
    life: { label: 'Życie szkoły', accent: 'gray' }
  });

  const DEFAULT_ARTICLES = [
    {
      id: 'demo-news-featured', slug: 'wydarzenie-szkolne', title: 'Przykładowa relacja z wydarzenia szkolnego',
      category: 'event', excerpt: 'To przykładowy wstęp do aktualności. W tym miejscu znajdzie się krótka zapowiedź wydarzenia i zachęta do przeczytania pełnego artykułu.',
      generatedExcerpt: 'To przykładowy wstęp do aktualności.', coverImageUrl: 'assets/images/school/students-mechatronics-lab-01.webp',
      imageAlt: 'Uczniowie podczas pracy w szkolnej pracowni mechatronicznej.',
      content: [
        { id: 'demo-block-1', heading: 'Przebieg wydarzenia', body: 'W tej części znajdzie się opis najważniejszych punktów wydarzenia, jego uczestników oraz informacji, które warto przekazać czytelnikom.' },
        { id: 'demo-block-2', heading: 'Galeria i dodatkowe informacje', body: 'Właściwy wpis może zawierać dodatkowe fotografie, odnośniki do dokumentów lub materiały do pobrania.' }
      ],
      gallery: [], attachments: [], status: 'published', featured: true, isDemo: true,
      createdAt: '2026-12-10T08:00:00+01:00', publishedAt: '2026-12-11T09:00:00+01:00', updatedAt: '2026-12-11T09:00:00+01:00'
    },
    {
      id: 'demo-news-notice', slug: 'komunikat-dla-uczniow', title: 'Przykładowy komunikat dla uczniów',
      category: 'notice', excerpt: 'Miejsce na krótki, ważny komunikat. Treść zostanie uzupełniona po otrzymaniu informacji ze szkoły.',
      generatedExcerpt: 'Miejsce na krótki, ważny komunikat.', coverImageUrl: 'assets/images/school/students-computer-lab-01.webp',
      imageAlt: 'Uczniowie podczas zajęć w szkolnej pracowni informatycznej.',
      content: [{ id: 'demo-block-3', heading: 'Treść komunikatu', body: 'W tym miejscu znajdzie się najważniejsza informacja, przedstawiona krótko i jednoznacznie.' }],
      gallery: [], attachments: [], status: 'published', featured: false, isDemo: true,
      createdAt: '2026-12-09T08:00:00+01:00', publishedAt: '2026-12-10T08:30:00+01:00', updatedAt: '2026-12-10T08:30:00+01:00'
    },
    {
      id: 'demo-news-project', slug: 'projekt-edukacyjny', title: 'Przykładowa prezentacja projektu edukacyjnego',
      category: 'project', excerpt: 'Przykładowa zapowiedź projektu. Docelowo artykuł będzie prezentował jego założenia, uczestników i najważniejsze rezultaty.',
      generatedExcerpt: 'Przykładowa zapowiedź projektu.', coverImageUrl: 'assets/images/school/students-mechatronics-lab-01.webp',
      imageAlt: 'Praca przy stanowisku w szkolnej pracowni mechatronicznej.',
      content: [{ id: 'demo-block-4', heading: 'Założenia projektu', body: 'Właściwa treść powinna wyjaśniać, jaki jest cel projektu, do kogo jest skierowany i jakie działania obejmuje.' }],
      gallery: [], attachments: [], status: 'published', featured: false, isDemo: true,
      createdAt: '2026-12-08T08:00:00+01:00', publishedAt: '2026-12-09T10:00:00+01:00', updatedAt: '2026-12-09T10:00:00+01:00'
    },
    {
      id: 'demo-news-life', slug: 'zycie-szkoly', title: 'Przykładowa informacja z życia szkoły',
      category: 'life', excerpt: 'Miejsce na relacje i krótkie informacje pokazujące codzienne życie społeczności szkolnej.',
      generatedExcerpt: 'Miejsce na relacje i krótkie informacje.', coverImageUrl: 'assets/images/school/students-computer-lab-01.webp',
      imageAlt: 'Uczniowie pracujący przy stanowisku technicznym.',
      content: [{ id: 'demo-block-5', heading: 'Informacje i relacja', body: 'Właściwy wpis może zawierać opis inicjatywy, krótką relację i zdjęcia.' }],
      gallery: [], attachments: [], status: 'published', featured: false, isDemo: true,
      createdAt: '2026-12-07T08:00:00+01:00', publishedAt: '2026-12-08T08:00:00+01:00', updatedAt: '2026-12-08T08:00:00+01:00'
    },
    {
      id: 'demo-news-workshops', slug: 'pracownie-szkolne', title: 'Przykładowy materiał o pracowniach',
      category: 'event', excerpt: 'Przykładowy układ materiału z fotografią i opisem przestrzeni edukacyjnej.',
      generatedExcerpt: 'Przykładowy układ materiału z fotografią.', coverImageUrl: 'assets/images/school/students-mechatronics-lab-01.webp',
      imageAlt: 'Wyposażenie szkolnej pracowni technicznej.',
      content: [{ id: 'demo-block-6', heading: 'Opis przestrzeni', body: 'Właściwy materiał może zawierać zweryfikowany opis oraz informacje przekazane przez szkołę.' }],
      gallery: [], attachments: [], status: 'published', featured: false, isDemo: true,
      createdAt: '2026-12-06T08:00:00+01:00', publishedAt: '2026-12-07T08:00:00+01:00', updatedAt: '2026-12-07T08:00:00+01:00'
    }
  ];

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const toTimestamp = (value) => {
    const timestamp = new Date(value || 0).getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
  };

  function readAll() {
    if (window.ZSTServerBridge?.enabled) {
      const serverRecords = window.ZSTServerBridge.read('news', clone(DEFAULT_ARTICLES));
      return Array.isArray(serverRecords) ? serverRecords : clone(DEFAULT_ARTICLES);
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === null) {
        const initial = clone(DEFAULT_ARTICLES);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) throw new TypeError('News storage must contain an array.');
      const legacyImageMap = new Map([
        ['assets/images/hero-robotics-lab-demo.webp', 'assets/images/school/students-mechatronics-lab-01.webp'],
        ['assets/images/hero-students-workshop-demo.webp', 'assets/images/school/students-computer-lab-01.webp']
      ]);
      const legacyAltMap = new Map([
        ['assets/images/school/students-mechatronics-lab-01.webp', 'Uczniowie podczas pracy w szkolnej pracowni mechatronicznej.'],
        ['assets/images/school/students-computer-lab-01.webp', 'Uczniowie podczas zajęć w szkolnej pracowni informatycznej.']
      ]);
      let changed = false;
      const records = parsed
        .filter((record) => record && typeof record === 'object' && typeof record.id === 'string')
        .map((record) => {
          const migrated = { ...record };
          if (legacyImageMap.has(migrated.coverImageUrl)) {
            migrated.coverImageUrl = legacyImageMap.get(migrated.coverImageUrl);
            migrated.imageAlt = legacyAltMap.get(migrated.coverImageUrl) || migrated.imageAlt;
            changed = true;
          }
          return migrated;
        });
      if (changed) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return records;
    } catch (error) {
      console.warn('News records could not be read from local storage.', error);
      return clone(DEFAULT_ARTICLES);
    }
  }

  function saveAll(records) {
    if (!Array.isArray(records)) throw new TypeError('News records must be an array.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('news', records);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent('zst:news-updated'));
  }

  function getPublished() {
    return readAll()
      .filter((record) => record.status === 'published' || record.status === 'published-demo')
      .sort((a, b) => toTimestamp(b.publishedAt) - toTimestamp(a.publishedAt));
  }

  function publish(record) {
    if (!record || typeof record !== 'object' || !record.id || !record.slug || !record.title) {
      throw new TypeError('A published article must have an ID, slug and title.');
    }
    const records = readAll();
    const now = new Date().toISOString();
    const next = {
      ...record,
      status: 'published',
      publishedAt: record.publishedAt || now,
      updatedAt: now,
      isDemo: false,
      featured: Boolean(record.featured)
    };
    if (next.featured) records.forEach((item) => { item.featured = false; });
    const index = records.findIndex((item) => item.id === next.id);
    if (index >= 0) records[index] = next;
    else records.push(next);
    saveAll(records);
    return next;
  }

  function setFeatured(id) {
    const records = readAll();
    const match = records.find((item) => item.id === id && (item.status === 'published' || item.status === 'published-demo'));
    if (!match) return false;
    records.forEach((item) => { item.featured = item.id === id; });
    saveAll(records);
    return true;
  }

  window.ZSTNewsStore = Object.freeze({
    storageKey: STORAGE_KEY,
    categories: CATEGORY_LABELS,
    defaults: clone(DEFAULT_ARTICLES),
    readAll,
    getPublished,
    saveAll,
    publish,
    setFeatured
  });
})(window);
