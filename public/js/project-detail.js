/* Shared project detail renderer. The template changes its sections based on the record category. */
(function initializeProjectDetail() {
  'use strict';

  const store = window.ZSTProjectStore;
  const root = document.getElementById('project-detail-content');
  if (!store || !root) return;

  const slug = new URLSearchParams(window.location.search).get('slug');
  const project = store.readProjects().find((item) => item.slug === slug);
  const notFound = document.getElementById('project-not-found');
  if (!project) {
    root.hidden = true;
    if (notFound) notFound.hidden = false;
    return;
  }

  const $ = (selector) => document.querySelector(selector);
  const categoryLabels = store.projectCategories;
  const categoryAccents = { school: 'green', student: 'red', erasmus: 'yellow' };
  const category = $('#project-detail-category');
  const status = $('#project-detail-status');
  const title = $('#project-detail-title');
  const summary = $('#project-detail-summary');
  const cover = $('#project-detail-cover');
  const description = $('#project-detail-description');
  const special = $('#project-detail-special');
  const timeline = $('#project-detail-timeline');
  const gallery = $('#project-detail-gallery');
  const attachments = $('#project-detail-attachments');
  const funding = $('#project-detail-funding');
  const partnersRoot = $('#project-detail-partners');
  const externalLink = $('#project-detail-external');
  const breadcrumb = $('#project-detail-breadcrumb');

  function createElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function addParagraphs(rootNode, value) {
    const paragraphs = String(value || '').split(/\n{2,}/).map((text) => text.trim()).filter(Boolean);
    paragraphs.forEach((text) => rootNode.append(createElement('p', '', text)));
  }

  function appendChipList(parent, values, className) {
    const list = createElement('div', className);
    values.filter(Boolean).forEach((value) => list.append(createElement('span', '', value)));
    if (list.childElementCount) parent.append(list);
  }

  function renderCover() {
    if (!project.coverImage) { cover.hidden = true; return; }
    const image = document.createElement('img');
    image.src = project.coverImage;
    image.alt = `Zdjęcie projektu: ${project.title}`;
    image.width = 1600;
    image.height = 900;
    cover.replaceChildren(image);
    cover.hidden = false;
  }

  function renderSchoolDetails() {
    const details = project.schoolDetails || {};
    $('#project-detail-about-title').textContent = 'O projekcie';
    if (details.goals || details.results || (details.materialGroups || []).length) {
      special.hidden = false;
      special.replaceChildren();
      if (details.goals) {
        const block = createElement('section', 'project-special-block');
        block.append(createElement('h3', '', 'Cele i założenia'));
        addParagraphs(block, details.goals);
        special.append(block);
      }
      if (details.results) {
        const block = createElement('section', 'project-special-block');
        block.append(createElement('h3', '', 'Rezultaty'));
        addParagraphs(block, details.results);
        special.append(block);
      }
      if (details.materialGroups?.length) {
        const block = createElement('section', 'project-special-block');
        block.append(createElement('h3', '', 'Dokumentacja projektu'));
        const list = createElement('ul', 'project-simple-list');
        details.materialGroups.forEach((name) => list.append(createElement('li', '', name)));
        block.append(list, createElement('p', 'project-materials-note', 'Lista materiałów pochodzi z wykazu dotychczasowej witryny. Pliki zostaną dodane po ich pobraniu i sprawdzeniu.'));
        special.append(block);
      }
    }
    if (details.fundingText || details.fundingName) renderFunding(details.fundingText || details.fundingName);
  }

  function renderStudentDetails() {
    const details = project.studentDetails || {};
    $('#project-detail-about-title').textContent = 'O inicjatywie';
    const hasDetails = details.period || details.team || details.achievement || details.impact || details.activities?.length;
    if (!hasDetails) return;
    special.hidden = false;
    special.replaceChildren();
    const facts = createElement('div', 'student-project-facts');
    [
      ['Okres', details.period],
      ['Zespół / organizator', details.team],
      ['Wyróżnienie', details.achievement]
    ].filter(([, value]) => value).forEach(([label, value]) => {
      const fact = createElement('div', 'student-project-fact');
      fact.append(createElement('span', '', label), createElement('strong', '', value));
      facts.append(fact);
    });
    if (facts.childElementCount) special.append(facts);
    if (details.impact) {
      const impact = createElement('div', 'student-project-impact');
      impact.append(createElement('span', '', 'Efekt działań'), createElement('p', '', details.impact));
      special.append(impact);
    }
    if (details.activities?.length) {
      const block = createElement('section', 'project-special-block');
      block.append(createElement('h3', '', 'Działania w ramach projektu'));
      const list = createElement('ul', 'project-simple-list');
      details.activities.forEach((activity) => list.append(createElement('li', '', activity)));
      block.append(list);
      special.append(block);
    }
  }

  function renderErasmusDetails() {
    const details = project.erasmusDetails || {};
    const intro = $('#project-detail-erasmus-intro');
    intro.hidden = false;
    $('#project-detail-destination').textContent = [details.country, details.location].filter(Boolean).join(' · ') || 'Mobilność zagraniczna';
    $('#project-detail-programme').textContent = details.programme || 'Program mobilności — szczegóły do uzupełnienia.';
    $('#project-detail-period').textContent = details.period || 'Okres do uzupełnienia';
    $('#project-detail-location').textContent = details.country || '';
    $('#project-detail-about-title').textContent = 'O mobilności';

    const specialBlocks = [];
    if (details.vocationalGroups?.length) {
      const block = createElement('section', 'project-special-block');
      block.append(createElement('h3', '', 'Grupy zawodowe'));
      appendChipList(block, details.vocationalGroups, 'project-vocational-groups');
      specialBlocks.push(block);
    }
    if (details.materialsToTransfer?.length) {
      const block = createElement('section', 'project-special-block project-materials-transfer');
      block.append(createElement('h3', '', 'Materiały wymienione w archiwalnym źródle'));
      const list = createElement('ul', 'project-simple-list');
      details.materialsToTransfer.forEach((name) => list.append(createElement('li', '', name)));
      block.append(list, createElement('p', 'project-materials-note', 'Tytuły materiałów odnotowano na dotychczasowej stronie. Pliki zostaną dodane po ich pobraniu i sprawdzeniu.'));
      specialBlocks.push(block);
    }
    if (specialBlocks.length) {
      special.hidden = false;
      special.replaceChildren(...specialBlocks);
    }

    const entries = Array.isArray(details.journal) ? details.journal : [];
    if (entries.length) {
      timeline.hidden = false;
      $('#project-detail-timeline-count').textContent = `${entries.length} ${entries.length === 1 ? 'wpis' : 'wpisów'}`;
      const list = $('#project-detail-timeline-list');
      list.replaceChildren();
      entries.forEach((entry, index) => {
        const item = createElement('article', 'project-timeline-item');
        const marker = createElement('span', 'project-timeline-item__marker', String(index + 1).padStart(2, '0'));
        const body = createElement('div', 'project-timeline-item__body');
        const meta = createElement('div', 'project-timeline-item__meta');
        if (entry.date) {
          const date = createElement('time', '', new Date(`${entry.date}T12:00:00`).toLocaleDateString('pl-PL'));
          date.dateTime = entry.date;
          meta.append(date);
        } else {
          meta.append(createElement('span', '', 'Relacja z mobilności'));
        }
        body.append(meta, createElement('h3', '', entry.title || 'Aktualizacja projektu'));
        addParagraphs(body, entry.body || 'Opis zostanie uzupełniony.');
        item.append(marker, body);
        list.append(item);
      });
    }
    if (details.fundingText) renderFunding(details.fundingText);
  }

  function renderFunding(text) {
    if (!text) return;
    funding.hidden = false;
    $('#project-detail-funding-text').textContent = text;
    const logos = $('#project-detail-funding-logos');
    const euMark = document.createElement('img');
    euMark.className = 'project-funding-eu-mark';
    euMark.src = 'assets/images/logos/eu-flag.webp';
    euMark.alt = 'Flaga Unii Europejskiej';
    euMark.width = 120;
    euMark.height = 80;
    euMark.loading = 'lazy';
    const euCopy = createElement('span', 'project-funding-eu-copy', 'Unia Europejska');
    const pending = createElement('span', 'project-funding-placeholder', 'Pełny zestaw oznaczeń właściwego programu należy dodać z oficjalnej dokumentacji projektu.');
    logos.replaceChildren(euMark, euCopy, pending);
  }

  function renderGallery() {
    const items = Array.isArray(project.gallery) ? project.gallery : [];
    if (!items.length) return;
    gallery.hidden = false;
    const rootNode = $('#project-detail-gallery-list');
    rootNode.replaceChildren();
    items.forEach((item, index) => {
      const src = item.src || item.dataUrl || '';
      if (!src) return;
      const figure = createElement('figure', 'project-gallery-item');
      const image = document.createElement('img');
      image.src = src;
      image.alt = item.alt || `${project.title} — zdjęcie ${index + 1}`;
      image.loading = 'lazy';
      figure.append(image);
      if (item.caption) figure.append(createElement('figcaption', '', item.caption));
      rootNode.append(figure);
    });
    gallery.hidden = rootNode.childElementCount === 0;
  }

  function renderAttachments() {
    const items = Array.isArray(project.attachments) ? project.attachments : [];
    if (!items.length) return;
    attachments.hidden = false;
    const rootNode = $('#project-detail-attachments-list');
    rootNode.replaceChildren();
    items.forEach((item) => {
      const url = item.dataUrl || item.url || item.fileUrl || '';
      if (!url) return;
      const link = createElement('a', 'project-attachment-row');
      link.href = url;
      if (item.dataUrl || item.fileUrl) link.download = item.fileName || item.name || 'material-projektu';
      else {
        try {
          const parsed = new URL(url, window.location.href);
          if (parsed.protocol !== 'https:' && parsed.origin !== window.location.origin) return;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        } catch (error) { return; }
      }
      const extension = String(item.fileName || item.name || '').split('.').pop().slice(0, 4).toLocaleUpperCase('pl-PL');
      const icon = createElement('span', 'project-attachment-row__icon', extension || 'FILE');
      const copy = createElement('span', 'project-attachment-row__copy');
      copy.append(createElement('strong', '', item.title || item.name || item.fileName || 'Materiał do pobrania'));
      copy.append(createElement('small', '', item.fileName || item.type || 'Plik projektu'));
      link.append(icon, copy, createElement('span', 'project-attachment-row__action', 'Pobierz ↓'));
      rootNode.append(link);
    });
    attachments.hidden = rootNode.childElementCount === 0;
  }

  function renderPartners() {
    const partners = store.readPartners().filter((partner) => (project.partnerIds || []).includes(partner.id));
    if (!partners.length) return;
    const list = createElement('div', 'project-detail-partners__list');
    partners.forEach((partner) => list.append(createElement('span', 'project-detail-partners__item', partner.name)));
    partnersRoot.append(list);
    partnersRoot.hidden = false;
  }

  category.textContent = categoryLabels[project.category] || 'Projekt';
  category.dataset.accent = categoryAccents[project.category] || 'green';
  status.textContent = project.isDemo ? 'Przykład demonstracyjny' : (store.projectStatuses[project.status] || 'Status do uzupełnienia');
  status.dataset.status = project.isDemo ? 'demo' : (project.status || 'review');
  title.textContent = project.title;
  summary.textContent = project.summary || '';
  breadcrumb.textContent = project.title;
  document.title = `${project.title} — Projekty i partnerzy — ZST Tarnowo Podgórne`;
  root.hidden = false;
  if (project.isDemo) $('#project-detail-demo-notice').hidden = false;

  if (project.externalLink) {
    try {
      const safeUrl = new URL(project.externalLink);
      if (safeUrl.protocol === 'https:') {
        externalLink.href = safeUrl.href;
        externalLink.hidden = false;
      }
    } catch (error) { externalLink.hidden = true; }
  }

  renderCover();
  addParagraphs(description, project.description || 'Opis zostanie uzupełniony.');
  if (project.category === 'school') renderSchoolDetails();
  if (project.category === 'student') renderStudentDetails();
  if (project.category === 'erasmus') renderErasmusDetails();
  renderGallery();
  renderAttachments();
  renderPartners();
})();
