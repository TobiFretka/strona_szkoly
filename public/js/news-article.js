/* Article template: sample records are rendered into one reusable static page. */
const articleRecords = {
  'wydarzenie-szkolne': {
    category: 'Wydarzenie',
    accent: 'yellow',
    title: 'Przykładowa relacja z wydarzenia szkolnego',
    excerpt: 'To przykładowy wstęp do relacji. Właściwy opis wydarzenia, informacje organizacyjne i fotografie zostaną dodane po otrzymaniu materiałów szkoły.',
    image: 'assets/images/school/students-mechatronics-lab-01.webp',
    imageAlt: 'Uczniowie podczas pracy w szkolnej pracowni mechatronicznej.',
    caption: 'Fotografia przedstawia materiały ze szkoły przekazane do projektu.',
    intro: 'Ten artykuł pokazuje przykładowy układ relacji z wydarzenia. Po otrzymaniu oryginalnej treści zastąpimy ten tekst zweryfikowanym opisem.',
    sections: [
      { heading: 'Przebieg wydarzenia', text: 'W tej części znajdzie się opis najważniejszych punktów wydarzenia, jego uczestników oraz informacji, które warto przekazać czytelnikom.' },
      { heading: 'Galeria i dodatkowe informacje', text: 'Właściwy wpis może zawierać dodatkowe fotografie, podpisy, odnośniki do dokumentów lub materiały do pobrania. Wszystkie takie elementy będą dodawane w ramach jednego artykułu.' }
    ],
    gallery: true
  },
  'komunikat-dla-uczniow': {
    category: 'Komunikat',
    accent: 'red',
    title: 'Przykładowy komunikat dla uczniów',
    excerpt: 'Miejsce na krótki komunikat, który powinien być łatwy do odnalezienia i czytelny również na telefonie.',
    image: 'assets/images/school/students-computer-lab-01.webp',
    imageAlt: 'Uczniowie podczas zajęć w szkolnej pracowni informatycznej.',
    caption: 'Fotografia przedstawia materiały ze szkoły przekazane do projektu.',
    intro: 'To przykładowy szablon komunikatu. Właściwa informacja, jej termin i ewentualne załączniki zostaną wstawione po potwierdzeniu przez szkołę.',
    sections: [
      { heading: 'Treść komunikatu', text: 'W tym miejscu znajdzie się najważniejsza informacja, przedstawiona krótko i jednoznacznie. W razie potrzeby treść będzie podzielona na listę punktów lub krótkie sekcje.' },
      { heading: 'Dodatkowe materiały', text: 'Jeżeli komunikat będzie wymagał dokumentu, formularza lub innego pliku, dodamy odnośnik do pliku przechowywanego w centralnej bibliotece dokumentów.' }
    ],
    gallery: false
  },
  'projekt-edukacyjny': {
    category: 'Projekt',
    accent: 'yellow',
    title: 'Przykładowa prezentacja projektu edukacyjnego',
    excerpt: 'Przykładowa zapowiedź projektu. Docelowo artykuł będzie prezentował jego założenia, uczestników i najważniejsze rezultaty.',
    image: 'assets/images/school/students-mechatronics-lab-01.webp',
    imageAlt: 'Praca przy stanowisku w szkolnej pracowni mechatronicznej.',
    caption: 'Fotografia przedstawia materiały ze szkoły przekazane do projektu.',
    intro: 'Ten przykładowy artykuł pokazuje, jak można opisać projekt realizowany w szkole, nie przypisując ZST żadnych niepotwierdzonych działań.',
    sections: [
      { heading: 'Założenia projektu', text: 'Właściwa treść powinna wyjaśniać, jaki jest cel projektu, do kogo jest skierowany i jakie działania obejmuje.' },
      { heading: 'Rezultaty i materiały', text: 'W tej części można umieścić rezultaty, dokumentację fotograficzną, materiały do pobrania oraz odnośnik do strony projektu.' }
    ],
    gallery: false
  },
  'zycie-szkoly': {
    category: 'Życie szkoły',
    accent: 'gray',
    title: 'Przykładowa informacja z życia szkoły',
    excerpt: 'Miejsce na relacje i krótkie informacje pokazujące codzienne życie społeczności szkolnej.',
    image: 'assets/images/school/students-computer-lab-01.webp',
    imageAlt: 'Uczniowie podczas pracy w szkolnej pracowni informatycznej.',
    caption: 'Fotografia przedstawia materiały ze szkoły przekazane do projektu.',
    intro: 'To przykładowy tekst, który zostanie zastąpiony rzeczywistą informacją po otrzymaniu i sprawdzeniu materiałów.',
    sections: [
      { heading: 'Informacje i relacja', text: 'Właściwy wpis może zawierać opis inicjatywy, krótką relację, wypowiedzi uczestników oraz zdjęcia.' },
      { heading: 'Powiązane treści', text: 'Artykuł może prowadzić do powiązanych aktualności, projektu, galerii zdjęć albo dokumentu umieszczonego w osobnej sekcji serwisu.' }
    ],
    gallery: false
  },
  'pracownie-szkolne': {
    category: 'Wydarzenie',
    accent: 'green',
    title: 'Przykładowy materiał o pracowniach',
    excerpt: 'Przykładowy układ materiału z fotografią i opisem przestrzeni edukacyjnej.',
    image: 'assets/images/school/students-mechatronics-lab-01.webp',
    imageAlt: 'Wyposażenie szkolnej pracowni technicznej.',
    caption: 'Fotografia przedstawia materiały ze szkoły przekazane do projektu.',
    intro: 'Właściwy materiał może zawierać opis pracowni, wyposażenia oraz sposobu wykorzystywania jej podczas zajęć. Nie wpisujemy tu niepotwierdzonych informacji o wyposażeniu szkoły.',
    sections: [
      { heading: 'Opis przestrzeni', text: 'W tym miejscu znajdzie się zweryfikowany opis oraz informacje przekazane przez szkołę.' },
      { heading: 'Zdjęcia i podpisy', text: 'Fotografie powinny być lokalnie przechowywane, odpowiednio skompresowane i opisane tekstem alternatywnym.' }
    ],
    gallery: false
  }
};

const params = new URLSearchParams(window.location.search);
const requestedSlug = params.get('slug');
const fallbackSlug = 'wydarzenie-szkolne';
const article = articleRecords[requestedSlug] || articleRecords[fallbackSlug];
const articleSlug = articleRecords[requestedSlug] ? requestedSlug : fallbackSlug;

const setText = (selector, value) => {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
};

const articleCategory = document.querySelector('#article-category');
if (articleCategory) {
  articleCategory.textContent = article.category;
  articleCategory.dataset.accent = article.accent;
}

setText('#article-title', article.title);
setText('#article-breadcrumb-title', article.title);
setText('#article-excerpt', article.excerpt);
setText('#article-date', 'Data do uzupełnienia');

const coverImage = document.querySelector('#article-cover-image');
if (coverImage) {
  coverImage.src = article.image;
  coverImage.alt = article.imageAlt;
}
setText('#article-cover-caption', article.caption);
document.title = `${article.title} — ZST Tarnowo Podgórne`;

const articleBody = document.querySelector('#article-body');
if (articleBody) {
  articleBody.replaceChildren();

  const intro = document.createElement('p');
  intro.className = 'news-article__intro';
  intro.textContent = article.intro;
  articleBody.append(intro);

  article.sections.forEach((section) => {
    const heading = document.createElement('h2');
    heading.textContent = section.heading;
    const paragraph = document.createElement('p');
    paragraph.textContent = section.text;
    articleBody.append(heading, paragraph);
  });

  if (article.gallery) {
    const galleryHeading = document.createElement('h2');
    galleryHeading.textContent = 'Przykładowa galeria';
    const gallery = document.createElement('div');
    gallery.className = 'photo-gallery news-article__gallery';
    gallery.id = 'article-photo-gallery';
    gallery.dataset.component = 'photo-gallery';

    [
      { src: 'assets/images/school/mechatronics-workshop-01.webp', alt: 'Stanowisko w pracowni mechatronicznej.', caption: 'Pracownia mechatroniczna' },
      { src: 'assets/images/school/cnc-workshop-01.webp', alt: 'Wyposażenie pracowni obróbki CNC.', caption: 'Pracownia CNC' }
    ].forEach((item) => {
      const figure = document.createElement('figure');
      figure.className = 'photo-gallery__item';
      const image = document.createElement('img');
      image.src = item.src;
      image.alt = item.alt;
      image.loading = 'lazy';
      const caption = document.createElement('figcaption');
      caption.textContent = item.caption;
      figure.append(image, caption);
      gallery.append(figure);
    });

    articleBody.append(galleryHeading, gallery);
  }
}

const relatedItems = Object.entries(articleRecords)
  .filter(([slug]) => slug !== articleSlug)
  .slice(0, 2);
const relatedList = document.querySelector('#related-news-list');
if (relatedList) {
  relatedList.replaceChildren();
  relatedItems.forEach(([slug, record]) => {
    const link = document.createElement('a');
    link.className = 'news-related-card';
    link.href = `news-article.html?slug=${encodeURIComponent(slug)}`;
    const category = document.createElement('span');
    category.textContent = record.category;
    const title = document.createElement('strong');
    title.textContent = record.title;
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    link.append(category, title, arrow);
    relatedList.append(link);
  });
}

/* Optional downloadable materials are rendered only when an article record provides them. */
const attachmentSection = document.querySelector('#article-attachments');
const attachmentList = document.querySelector('#article-attachments-list');
const articleAttachments = Array.isArray(article.attachments) ? article.attachments : [];
if (attachmentSection && attachmentList && articleAttachments.length) {
  attachmentSection.hidden = false;
  attachmentList.replaceChildren();
  articleAttachments.forEach((attachment) => {
    if (!attachment || typeof attachment.name !== 'string' || typeof attachment.url !== 'string') return;
    if (!/^(assets\/|downloads\/|\.\.\/|\.\/|https?:\/\/)/i.test(attachment.url)) return;
    const item = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'news-article__attachment-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '↓';
    const link = document.createElement('a');
    link.href = attachment.url;
    link.textContent = attachment.name;
    if (attachment.size) {
      const size = document.createElement('span');
      size.className = 'news-article__attachment-size';
      size.textContent = attachment.size;
      item.append(icon, link, size);
    } else {
      item.append(icon, link);
    }
    attachmentList.append(item);
  });
  if (!attachmentList.children.length) attachmentSection.hidden = true;
}


/* Newly published local articles override the static demo template when their slug matches. */
(function renderPublishedArticleFromStore() {
  'use strict';
  const store = window.ZSTNewsStore;
  if (!store) return;
  const slug = new URLSearchParams(window.location.search).get('slug');
  const record = store.getPublished().find((item) => item.slug === slug);
  if (!record) return;

  const category = store.categories[record.category] || { label: 'Aktualność', accent: 'green' };
  const setTextValue = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value || '';
  };
  const formatDateValue = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Data do uzupełnienia';
    return new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  };

  const categoryElement = document.querySelector('#article-category');
  if (categoryElement) {
    categoryElement.textContent = category.label;
    categoryElement.dataset.accent = category.accent;
  }
  setTextValue('#article-title', record.title);
  setTextValue('#article-breadcrumb-title', record.title);
  setTextValue('#article-excerpt', record.excerpt || record.generatedExcerpt || '');
  setTextValue('#article-date', formatDateValue(record.publishedAt));
  document.title = `${record.title} — ZST Tarnowo Podgórne`;

  const notice = document.querySelector('#article-demo-notice');
  if (notice) notice.hidden = !record.isDemo;
  const demoBadge = document.querySelector('.news-article__meta .news-demo-badge');
  if (demoBadge) demoBadge.hidden = !record.isDemo;

  const cover = document.querySelector('#article-cover');
  const coverImage = document.querySelector('#article-cover-image');
  const coverSource = record.coverImageUrl || record.coverImage?.url || '';
  if (coverImage && /^(\/media\/|assets\/|\.\.\/|\.\/|data:image\/(?:png|jpeg|webp|avif);base64,)/i.test(coverSource)) {
    coverImage.src = coverSource;
    coverImage.alt = record.imageAlt || (record.isDemo ? 'Zdjęcie demonstracyjne — nie przedstawia ZST.' : `Zdjęcie do artykułu: ${record.title}`);
  } else if (cover) {
    cover.hidden = true;
  }
  setTextValue('#article-cover-caption', record.isDemo ? 'Fotografia przedstawia materiały ze szkoły przekazane do projektu.' : '');

  const body = document.querySelector('#article-body');
  if (body) {
    body.replaceChildren();
    (Array.isArray(record.content) ? record.content : []).forEach((module) => {
      if (module.heading) {
        const heading = document.createElement('h2');
        heading.textContent = module.heading;
        body.append(heading);
      }
      String(module.body || '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean).forEach((paragraphText) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = paragraphText;
        body.append(paragraph);
      });
    });
    if (!body.children.length) {
      const paragraph = document.createElement('p');
      paragraph.textContent = 'Treść artykułu zostanie uzupełniona.';
      body.append(paragraph);
    }

    const galleryItems = Array.isArray(record.gallery) ? record.gallery.filter((item) => {
      const source = item?.src || item?.imageUrl || '';
      return typeof source === 'string' && /^(\/media\/|assets\/|\.\.\/|\.\/|data:image\/)/i.test(source);
    }) : [];
    if (galleryItems.length) {
      const galleryHeading = document.createElement('h2');
      galleryHeading.textContent = 'Galeria zdjęć';
      const gallery = document.createElement('div');
      gallery.className = 'photo-gallery news-article__gallery';
      gallery.dataset.component = 'photo-gallery';
      galleryItems.forEach((item) => {
        const figure = document.createElement('figure');
        figure.className = 'photo-gallery__item';
        const image = document.createElement('img');
        image.src = item.src || item.imageUrl;
        image.alt = item.alt || item.name || `Zdjęcie do artykułu: ${record.title}`;
        image.loading = 'lazy';
        image.decoding = 'async';
        const caption = document.createElement('figcaption');
        caption.textContent = item.caption || item.name || '';
        figure.append(image, caption);
        gallery.append(figure);
      });
      body.append(galleryHeading, gallery);
    }
  }

  if (attachmentSection && attachmentList) {
    attachmentSection.hidden = true;
    attachmentList.replaceChildren();
    const dynamicAttachments = Array.isArray(record.attachments) ? record.attachments : [];
    dynamicAttachments.forEach((attachment) => {
      const source = attachment?.fileUrl || attachment?.url || attachment?.dataUrl || '';
      if (typeof attachment?.name !== 'string' || typeof source !== 'string' ||
          !/^(\/media\/|assets\/|downloads\/|\.\.\/|\.\/|https?:\/\/)/i.test(source)) return;
      const item = document.createElement('li');
      const icon = document.createElement('span');
      icon.className = 'news-article__attachment-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '↓';
      const link = document.createElement('a');
      link.href = source;
      link.textContent = attachment.name;
      if (/^\/media\//i.test(source)) link.download = attachment.name;
      const size = document.createElement('span');
      size.className = 'news-article__attachment-size';
      if (Number.isFinite(Number(attachment.size)) && Number(attachment.size) > 0) {
        const bytes = Number(attachment.size);
        size.textContent = bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        item.append(icon, link, size);
      } else {
        item.append(icon, link);
      }
      attachmentList.append(item);
    });
    attachmentSection.hidden = attachmentList.children.length === 0;
  }

  const relatedList = document.querySelector('#related-news-list');
  if (relatedList) {
    relatedList.replaceChildren();
    store.getPublished().filter((item) => item.id !== record.id).slice(0, 2).forEach((item) => {
      const link = document.createElement('a');
      link.className = 'news-related-card';
      link.href = `news-article.html?slug=${encodeURIComponent(item.slug)}`;
      const itemCategory = store.categories[item.category] || { label: 'Aktualność' };
      const categoryText = document.createElement('span');
      categoryText.textContent = itemCategory.label;
      const title = document.createElement('strong');
      title.textContent = item.title;
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.append(categoryText, title, arrow);
      relatedList.append(link);
    });
  }
})();
