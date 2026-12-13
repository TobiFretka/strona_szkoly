/* Shared project and partner records for the static ZST prototype.
   localStorage is used only for local demonstrations; the future server API will replace this layer. */
(function initializeProjectStore(window) {
  'use strict';

  const PROJECTS_KEY = 'zst.projects.v1';
  const PARTNERS_KEY = 'zst.partners.v1';

  const PROJECT_CATEGORIES = Object.freeze({
    school: 'Projekty szkolne',
    student: 'Projekty uczniowskie',
    erasmus: 'Erasmus+ i mobilności'
  });

  const PROJECT_STATUSES = Object.freeze({
    planned: 'Planowany',
    active: 'W trakcie',
    completed: 'Zakończony',
    review: 'Do potwierdzenia'
  });

  const PARTNER_NAMES = [
    'Adams', 'Balma', 'Bea Beleza Hair Studio', 'Cukiernia Ryszard Gembiak',
    'Curtis Health', 'Delta Box', 'feNOmeble', 'Fibaro', 'Glutenex', 'Gusma',
    'Herlitz', 'Hochland Polska', 'HSF ECommerce', 'Imperial Tobacco', 'Intrex',
    'Kimball', 'Komplet', 'Lidl Polska', 'Millano', 'Mondelez', 'Noti',
    'NTT DATA Business Solutions', 'Preston Packaging', 'Schattdecor',
    'Solid Logistics', 'TPBus'
  ];

  const DEFAULT_PROJECTS = [
    {
      id: 'source-school-covid-remote', slug: 'wsparcie-nauczania-zdalnego', title: 'Łagodzenie skutków epidemii COVID-19 poprzez wsparcie nauczania zdalnego w Technikum Tarnowo Podgórne', category: 'school', status: 'review',
      summary: 'Projekt unijny wymieniony w wykazie projektów szkoły. Szczegółowy opis i materiały wymagają przeniesienia.',
      description: 'Dotychczasowa witryna wymienia projekt dotyczący wsparcia nauczania zdalnego w Technikum Tarnowo Podgórne. Pełny opis, informacje o realizacji i dokumenty zostaną uzupełnione po przeniesieniu i weryfikacji materiałów źródłowych.',
      schoolDetails: { fundingName: '', fundingText: '', goals: 'Opis celów do uzupełnienia na podstawie dokumentacji projektu.', results: '', materialGroups: ['Materiały źródłowe do przeniesienia'] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-w-naszej-szkole/', sourceNote: 'Wpis nr 1 na dotychczasowej stronie; opis i dokumenty do uzupełnienia.', isDemo: false
    },
    {
      id: 'source-school-develop-professionally', slug: 'rozwijamy-sie-zawodowo', title: 'Rozwijamy się zawodowo w Zespole Szkół Technicznych w Tarnowie Podgórnym', category: 'school', status: 'review',
      summary: 'Projekt z rozbudowaną dokumentacją dotyczącą m.in. postępowań i harmonogramów kursów.',
      description: 'Dotychczasowa witryna zawiera przy tym projekcie zaproszenia do składania ofert, informacje o postępowaniach oraz harmonogramy kursów. W nowej witrynie dokumenty będą przypisane do jednego rekordu projektu, zamiast tworzyć osobne podstrony dla każdego załącznika.',
      schoolDetails: { fundingName: '', fundingText: '', goals: '', results: '', materialGroups: ['Dokumentacja postępowań', 'Harmonogramy kursów', 'Załączniki do zaproszeń'] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-w-naszej-szkole/', sourceNote: 'Wpis nr 2 na dotychczasowej stronie; dokumenty do pobrania i przeniesienia.', isDemo: false
    },
    {
      id: 'source-school-industry-4', slug: 'kwalifikacje-przemysl-4-0', title: 'Kwalifikacje dla Przemysłu 4.0 – Zespół Szkół Technicznych w Tarnowie Podgórnym kształci liderów przyszłości', category: 'school', status: 'review',
      summary: 'Projekt unijny wymieniony w wykazie inicjatyw szkoły.',
      description: 'Tytuł projektu został przeniesiony z dotychczasowej witryny. Opis założeń, zakres wsparcia, rezultaty i dokumenty wymagają uzupełnienia na podstawie oryginalnych materiałów.',
      schoolDetails: { fundingName: '', fundingText: '', goals: '', results: '', materialGroups: ['Zaproszenie do składania ofert', 'Załączniki'] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-w-naszej-szkole/', sourceNote: 'Wpis nr 3 na dotychczasowej stronie.', isDemo: false
    },
    {
      id: 'source-school-vocational-centre', slug: 'centrum-ksztalcenia-zawodowego', title: 'Centrum Kształcenia Zawodowego w Tarnowie Podgórnym – wzrost jakości kształcenia zawodowego', category: 'school', status: 'review',
      summary: 'Projekt dotyczący jakości kształcenia zawodowego; w źródle wymieniono również harmonogram wsparcia CKZ.',
      description: 'Dotychczasowa strona wymienia ten projekt oraz dokumenty związane z zarządzaniem projektem i harmonogramem wsparcia Centrum Kształcenia Zawodowego. Dalsze informacje należy uzupełnić po przeniesieniu dokumentacji.',
      schoolDetails: { fundingName: '', fundingText: '', goals: '', results: '', materialGroups: ['Zaproszenie do składania ofert', 'Harmonogram wsparcia CKZ'] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-w-naszej-szkole/', sourceNote: 'Wpis nr 5 na dotychczasowej stronie.', isDemo: false
    },
    {
      id: 'source-school-industry-5', slug: 'era-industry-5-0', title: 'Era Industry 5.0 w ZST Tarnowo Podgórne', category: 'school', status: 'review',
      summary: 'Projekt wymieniony w wykazie projektów szkoły. Szczegółowe informacje wymagają uzupełnienia.',
      description: 'Dotychczasowa witryna wymienia projekt „Era Industry 5.0 w ZST Tarnowo Podgórne”. Nie przenosimy na tym etapie niepotwierdzonych założeń, dat ani rezultatów.',
      schoolDetails: { fundingName: '', fundingText: '', goals: '', results: '', materialGroups: [] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-w-naszej-szkole/', sourceNote: 'Wpis nr 9 na dotychczasowej stronie.', isDemo: false
    },
    {
      id: 'source-student-sport-habits', slug: 'sport-maly-nawyk-wielkie-mozliwosci', title: 'Sport – Mały nawyk, wielkie możliwości', category: 'student', status: 'completed',
      summary: 'Projekt społeczny realizowany w roku szkolnym 2024/2025, promujący zdrowe nawyki i aktywność fizyczną wśród dzieci i młodzieży.',
      description: 'Projekt realizowany w roku szkolnym 2024/2025 w ramach olimpiady „Zwolnieni z Teorii”. Jego celem było promowanie zdrowego stylu życia, właściwych nawyków żywieniowych oraz regularnej aktywności fizycznej. Działania odbyły się w Zespole Szkół Technicznych w Tarnowie Podgórnym, Szkole Podstawowej w Lusowie, Szkole Podstawowej w Kaźmierzu oraz w Klubie Sportowym Osada Jiu Jitsu Judo. Według opisu na dotychczasowej stronie w działaniach uczestniczyło około 500 dzieci i młodzieży. Projekt otrzymał wyróżnienie „Brązowy Wilk”.',
      studentDetails: { period: 'Rok szkolny 2024/2025', team: 'Zespół projektowy ucznia ZST — skład do uzupełnienia po weryfikacji', achievement: 'Brązowy Wilk — Zwolnieni z Teorii', impact: 'W działaniach wzięło udział około 500 dzieci i młodzieży.', activities: ['Zajęcia o zdrowym odżywianiu', 'Promowanie regularnej aktywności fizycznej', 'Działania edukacyjne w szkołach i klubie sportowym'] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-uczniowskie-w-naszej-szkole/', sourceNote: 'Opis oparty na treści dotychczasowej witryny. Dane osobowe zespołu pominięto w prototypie.', isDemo: false
    },
    {
      id: 'source-student-habits-power', slug: 'wielka-moc-nawykow', title: 'Wielka moc nawyków', category: 'student', status: 'review',
      summary: 'Inicjatywa opisana na stronie szkoły jako projekt młodzieżowy z obszaru zdrowych nawyków i edukacji.',
      description: 'Dotychczasowa strona opisuje „Wielką moc nawyków” jako inicjatywę Młodzieżowej Rady Gminy Tarnowo Podgórne, kontynuującą tematykę wcześniejszego projektu „Sport – Mały nawyk, wielkie możliwości”. W opisie wskazano działania edukacyjne, kulinarne, multimedialne i sportowe. Aktualny status projektu wymaga potwierdzenia przed publikacją.',
      studentDetails: { period: 'Rok szkolny 2025/2026 — do potwierdzenia', team: 'Młodzieżowa Rada Gminy Tarnowo Podgórne', achievement: '', impact: 'Zakres i aktualny stan realizacji wymagają potwierdzenia.', activities: ['Zajęcia kulinarne', 'Zajęcia multimedialne', 'Zajęcia sportowe'] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/projekty-uczniowskie-w-naszej-szkole/', sourceNote: 'Opis źródłowy wskazuje rok szkolny 2025/2026; stan na dzień przebudowy wymaga potwierdzenia.', isDemo: false
    },
    {
      id: 'source-erasmus-spain-2024', slug: 'hiszpania-2024', title: 'Nowoczesne praktyki zawodowe w Hiszpanii – mobilność uczniów ZST Tarnowo Podgórne', category: 'erasmus', status: 'completed',
      summary: 'Archiwalna strona mobilności zawiera regulamin rekrutacji i formularz zgłoszeniowy; opis relacji i fotografie wymagają przeniesienia.',
      description: 'Dotychczasowa podstrona „Hiszpania 2024” udostępnia regulamin rekrutacji programu FERS/Erasmus+ oraz formularz zgłoszeniowy. Szczegółowy opis przebiegu mobilności, galeria i materiały dodatkowe zostaną uzupełnione po zebraniu plików źródłowych.',
      erasmusDetails: { country: 'Hiszpania', location: '', period: '2024', programme: 'FERS / Erasmus+ — zgodnie z tytułem i materiałami strony źródłowej', fundingText: '', vocationalGroups: [], materialsToTransfer: ['Regulamin rekrutacji programu FERS/Erasmus+', 'Formularz zgłoszeniowy do programu FERS/Erasmus+'], journal: [] },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/hiszpania-2024/', sourceNote: 'Strona źródłowa wymienia regulamin rekrutacji i formularz zgłoszeniowy; pliki do przeniesienia.', isDemo: false
    },
    {
      id: 'source-erasmus-greece-2026', slug: 'grecja-2026', title: 'Podnoszenie kompetencji zawodowych uczniów Zespołu Szkół Technicznych Tarnowo Podgórne', category: 'erasmus', status: 'completed',
      summary: 'Mobilność zawodowa w Leptokarii, relacje z praktyk w kilku branżach oraz materiały z wydarzeń towarzyszących.',
      description: 'Uczniowie ZST odbyli dwutygodniowe praktyki zawodowe w Leptokarii w Grecji. Zostali podzieleni na grupy zgodnie z kierunkami kształcenia. Dotychczasowa strona opisuje rozwijanie kompetencji zawodowych, poznawanie nowych technologii i pracę w międzynarodowym środowisku.',
      erasmusDetails: {
        country: 'Grecja', location: 'Leptokaria', period: '2026 · mobilność trwała dwa tygodnie', programme: 'Fundusze Europejskie dla Rozwoju Społecznego 2021–2027',
        fundingText: 'Projekt „Podnoszenie kompetencji zawodowych uczniów Zespołu Szkół Technicznych Tarnowo Podgórne” realizowany w ramach programu Fundusze Europejskie dla Rozwoju Społecznego 2021–2027, współfinansowanego z Europejskiego Funduszu Społecznego Plus.',
        vocationalGroups: ['Technik informatyk', 'Elektronicy i mechatronicy', 'Technik logistyk', 'Technik robotyk'],
        materialsToTransfer: ['Informacje o projekcie', 'Regulamin rekrutacji', 'Formularz zgłoszeniowy', 'Komunikat o wynikach rekrutacji'],
        journal: [
          { id: 'greece-01', title: 'Rozpoczynamy praktyki zawodowe w Grecji', date: '', body: 'Uczniowie dotarli do Leptokarii. Praktyki trwały dwa tygodnie; uczestnicy zostali podzieleni na grupy zgodnie z kierunkami kształcenia.' },
          { id: 'greece-02', title: 'Informatycy w działaniu', date: '', body: 'Uczniowie kierunku technik informatyk pracowali przy komputerach, rozwijali umiejętności programistyczne oraz uczyli się rozwiązywania problemów technicznych i zagadnień administracji systemami oraz sieciami lokalnymi.' },
          { id: 'greece-03', title: 'Elektronicy i mechatronicy przy pracy', date: '', body: 'Relacja opisuje montaż elementów instalacji, wykonywanie połączeń oraz pracę z aparaturą elektryczną i elektroniczną.' },
          { id: 'greece-04', title: 'Logistyka od kuchni', date: '', body: 'Uczniowie kierunku technik logistyk poznawali organizację przestrzeni magazynowej, rozmieszczenie produktów i przepływ towarów.' },
          { id: 'greece-05', title: 'Robotyka w praktyce', date: '', body: 'Uczniowie rozwijali kompetencje z zakresu robotyki, korzystając z zestawów LEGO Education SPIKE, budując i programując konstrukcje.' },
          { id: 'greece-06', title: 'Praktyka to nie tylko wiedza techniczna', date: '', body: 'W relacji podkreślono współpracę w zespołach, samodzielność, komunikację i rozwój kompetencji językowych oraz międzykulturowych.' },
          { id: 'greece-07', title: 'Poznajemy Grecję', date: '', body: 'Wśród wymienionych miejsc i wycieczek znalazły się Meteory, Stary Panteleimon oraz rejon Skiathos i Edipsos.' },
          { id: 'greece-08', title: 'Dwa tygodnie za nami', date: '', body: 'Podsumowanie mobilności w Leptokarii: praktyki zawodowe, zdobywanie kompetencji i poznawanie kraju.' },
          { id: 'greece-09', title: 'Dzień Grecki w ZST Tarnowo Podgórne', date: '2026-06-25', body: '25 czerwca 2026 r. w szkole odbyło się wydarzenie podsumowujące praktyki. Uczestnicy opowiadali o doświadczeniach, prezentowali zdjęcia i filmy oraz dzielili się wspomnieniami z mobilności.' }
        ]
      },
      coverImage: null, gallery: [], attachments: [], partnerIds: [], externalLink: '', sourceUrl: 'https://zst-tp.pl/grecja-2026/', sourceNote: 'Treści relacji i nazwa programu przeniesione z dotychczasowej strony; galeria i oficjalne pliki wymagają pobrania.', isDemo: false
    }
  ];

  const PARTNER_LOGOS = Object.freeze({
    'Adams': 'assets/images/partners/adams.webp',
    'Balma': 'assets/images/partners/balma.webp',
    'Bea Beleza Hair Studio': 'assets/images/partners/bea-beleza-hair-studio.webp',
    'Cukiernia Ryszard Gembiak': 'assets/images/partners/cukiernia-ryszard-gembiak.webp',
    'Curtis Health': 'assets/images/partners/curtis-health.webp',
    'Delta Box': 'assets/images/partners/delta-box.webp',
    'feNOmeble': 'assets/images/partners/fenomeble.webp',
    'Fibaro': 'assets/images/partners/fibaro.webp',
    'Glutenex': 'assets/images/partners/glutenex.webp',
    'Herlitz': 'assets/images/partners/herlitz.webp',
    'Hochland Polska': 'assets/images/partners/hochland-polska.webp',
    'HSF ECommerce': 'assets/images/partners/hsf-e-commerce.webp',
    'Imperial Tobacco': 'assets/images/partners/imperial-tobacco.webp',
    'Intrex': 'assets/images/partners/intrex.webp',
    'Kimball': 'assets/images/partners/kimball.webp',
    'Komplet': 'assets/images/partners/komplet.webp',
    'Lidl Polska': 'assets/images/partners/lidl.webp',
    'Millano': 'assets/images/partners/millano.webp',
    'Mondelez': 'assets/images/partners/mondelez.webp',
    'Noti': 'assets/images/partners/noti.webp',
    'NTT DATA Business Solutions': 'assets/images/partners/ntt-data.webp',
    'Preston Packaging': 'assets/images/partners/preston-packaging.webp',
    'Schattdecor': 'assets/images/partners/schattdecor.webp',
    'Solid Logistics': 'assets/images/partners/solid-logistics.webp',
    'TPBus': 'assets/images/partners/tpbus.webp'
  });

  const DEFAULT_PARTNERS = PARTNER_NAMES.map((name, index) => ({
    id: `inventory-partner-${String(index + 1).padStart(3, '0')}`,
    name,
    website: '',
    note: 'Pozycja z listy przedsiębiorstw na dotychczasowej stronie. Aktualność współpracy wymaga potwierdzenia.',
    logo: PARTNER_LOGOS[name] || '',
    verificationStatus: 'review',
    isInventoryRecord: true,
    createdAt: '2026-01-01T09:00:00.000Z',
    updatedAt: '2026-01-01T09:00:00.000Z'
  }));

  function cloneRecords(records) {
    return JSON.parse(JSON.stringify(records));
  }

  function migrateProjectRecord(project) {
    const normalized = { ...project };
    if (normalized.category === 'eu') normalized.category = 'erasmus';
    normalized.gallery = Array.isArray(normalized.gallery) ? normalized.gallery : [];
    normalized.attachments = Array.isArray(normalized.attachments) ? normalized.attachments : [];
    normalized.partnerIds = Array.isArray(normalized.partnerIds) ? normalized.partnerIds : [];
    normalized.schoolDetails = normalized.schoolDetails || { fundingName: '', fundingText: '', goals: '', results: '', materialGroups: [] };
    normalized.studentDetails = normalized.studentDetails || { period: '', team: '', achievement: '', impact: '', activities: [] };
    normalized.erasmusDetails = normalized.erasmusDetails || { country: '', location: '', period: '', programme: '', fundingText: '', vocationalGroups: [], materialsToTransfer: [], journal: [] };
    normalized.erasmusDetails.materialsToTransfer = Array.isArray(normalized.erasmusDetails.materialsToTransfer) ? normalized.erasmusDetails.materialsToTransfer : [];
    return normalized;
  }

  function readCollection(key, defaults) {
    if (window.ZSTServerBridge?.enabled) {
      const resource = key === PROJECTS_KEY ? 'projects' : 'partners';
      const serverRecords = window.ZSTServerBridge.read(resource, cloneRecords(defaults));
      if (!Array.isArray(serverRecords)) return cloneRecords(defaults);
      return resource === 'projects' ? serverRecords.map(migrateProjectRecord) : cloneRecords(serverRecords);
    }
    try {
      const stored = window.localStorage.getItem(key);
      if (stored === null) {
        const initial = cloneRecords(defaults);
        window.localStorage.setItem(key, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return cloneRecords(defaults);

      let records = cloneRecords(parsed);
      if (key === PROJECTS_KEY) {
        const legacyDemoIds = new Set(['demo-project-school-001', 'demo-project-student-001', 'demo-project-eu-001']);
        records = records
          .filter((record) => !(legacyDemoIds.has(record.id) && record.isDemo === true))
          .map(migrateProjectRecord);
        const existingIds = new Set(records.map((record) => record.id));
        defaults.forEach((record) => {
          if (!existingIds.has(record.id)) records.push(migrateProjectRecord(record));
        });
        window.localStorage.setItem(key, JSON.stringify(records));
      }
      if (key === PARTNERS_KEY) {
        const logoByName = new Map(defaults.map((record) => [record.name, record.logo]));
        logoByName.set('Solid logistics', 'assets/images/partners/solid-logistics.webp');
        let changed = false;
        records = records.map((record) => {
          const canonicalName = record.name === 'Solid logistics' ? 'Solid Logistics' : record.name;
          const knownLogo = logoByName.get(record.name) || logoByName.get(canonicalName);
          if (canonicalName !== record.name || (!record.logo && knownLogo)) {
            changed = true;
            return { ...record, name: canonicalName, logo: record.logo || knownLogo };
          }
          return record;
        });
        if (changed) window.localStorage.setItem(key, JSON.stringify(records));
      }
      return records;
    } catch (error) {
      console.warn(`Could not read ${key} from local storage.`, error);
      return cloneRecords(defaults);
    }
  }

  function saveCollection(key, records) {
    if (!Array.isArray(records)) throw new TypeError('Stored records must be an array.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save(key === PROJECTS_KEY ? 'projects' : 'partners', records);
    window.localStorage.setItem(key, JSON.stringify(records));
  }

  function createId(prefix) {
    const uuid = window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
    return `${prefix}-${uuid}`;
  }

  function slugify(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pl-PL')
      .replace(/ł/g, 'l')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'projekt';
  }

  function uniqueSlug(title, existing, currentId = '') {
    const base = slugify(title);
    let slug = base;
    let suffix = 2;
    while (existing.some((record) => record.slug === slug && record.id !== currentId)) {
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
    return slug;
  }

  window.ZSTProjectStore = Object.freeze({
    projectsKey: PROJECTS_KEY,
    partnersKey: PARTNERS_KEY,
    projectCategories: PROJECT_CATEGORIES,
    projectStatuses: PROJECT_STATUSES,
    defaultProjects: cloneRecords(DEFAULT_PROJECTS),
    defaultPartners: cloneRecords(DEFAULT_PARTNERS),
    readProjects: () => readCollection(PROJECTS_KEY, DEFAULT_PROJECTS),
    saveProjects: (records) => saveCollection(PROJECTS_KEY, records),
    readPartners: () => readCollection(PARTNERS_KEY, DEFAULT_PARTNERS),
    savePartners: (records) => saveCollection(PARTNERS_KEY, records),
    saveBatch: (projects, partners) => window.ZSTServerBridge?.enabled
      ? window.ZSTServerBridge.saveBatch({ projects, partners })
      : (saveCollection(PROJECTS_KEY, projects), saveCollection(PARTNERS_KEY, partners)),
    createProjectId: () => createId('project'),
    createPartnerId: () => createId('partner'),
    uniqueSlug
  });
})(window);
