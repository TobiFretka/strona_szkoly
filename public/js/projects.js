/* Public project archive with separate presentations for school, student and Erasmus projects. */
(function initializeProjectsPage() {
  'use strict';

  const store = window.ZSTProjectStore;
  if (!store) return;

  const search = document.getElementById('project-search');
  const status = document.getElementById('project-results-status');
  const schoolRoot = document.getElementById('school-project-list');
  const studentRoot = document.getElementById('student-project-grid');
  const erasmusRoot = document.getElementById('erasmus-project-list');
  const partnerTrack = document.getElementById('projects-partner-track');
  const partnerViewport = document.getElementById('projects-partner-viewport');

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function makeProjectLink(project, text = 'Zobacz projekt') {
    const link = createElement('a', 'project-card__link', `${text} →`);
    link.href = `project-detail.html?slug=${encodeURIComponent(project.slug)}`;
    return link;
  }

  function searchableText(project) {
    const fields = [project.title, project.summary, project.description, project.sourceNote];
    const details = project[`${project.category}Details`] || {};
    Object.values(details).forEach((value) => {
      if (typeof value === 'string') fields.push(value);
      if (Array.isArray(value)) value.forEach((item) => {
        if (typeof item === 'string') fields.push(item);
        else if (item && typeof item === 'object') fields.push(item.title, item.body);
      });
    });
    return fields.filter(Boolean).join(' ').toLocaleLowerCase('pl-PL');
  }

  function getFilteredProjects(category) {
    const query = (search?.value || '').trim().toLocaleLowerCase('pl-PL');
    return store.readProjects().filter((project) => project.category === category && searchableText(project).includes(query));
  }

  function createStatus(project) {
    const label = store.projectStatuses[project.status] || 'Status do uzupełnienia';
    const badge = createElement('span', 'project-status-badge', label);
    badge.dataset.status = project.status || 'review';
    return badge;
  }

  function createSchoolProject(project, index) {
    const item = createElement('article', 'school-project-row');
    item.dataset.projectId = project.id;
    const number = createElement('span', 'school-project-row__number', String(index + 1).padStart(2, '0'));
    const icon = createElement('span', 'school-project-row__icon', '▤');
    icon.setAttribute('aria-hidden', 'true');
    const copy = createElement('div', 'school-project-row__copy');
    const meta = createElement('div', 'school-project-row__meta');
    meta.append(createElement('span', 'project-category-tag project-category-tag--school', 'Projekt szkolny'), createStatus(project));
    copy.append(meta, createElement('h3', '', project.title), createElement('p', '', project.summary || 'Opis zostanie uzupełniony.'));

    const materials = project.schoolDetails?.materialGroups || [];
    if (materials.length) {
      const materialLine = createElement('div', 'school-project-row__materials');
      materialLine.append(createElement('span', '', 'W dokumentacji:'), createElement('strong', '', materials.join(' · ')));
      copy.append(materialLine);
    }

    const action = makeProjectLink(project, 'O projekcie i dokumentach');
    item.append(number, icon, copy, action);
    return item;
  }

  function createStudentProject(project) {
    const card = createElement('article', 'student-project-card');
    card.dataset.projectId = project.id;
    const media = createElement('div', 'student-project-card__media');
    if (project.coverImage) {
      const image = document.createElement('img');
      image.src = project.coverImage;
      image.alt = `Zdjęcie projektu: ${project.title}`;
      image.loading = 'lazy';
      media.append(image);
    } else {
      const visual = createElement('div', 'student-project-card__visual');
      visual.append(createElement('span', '', '✳'), createElement('small', '', 'Miejsce na zdjęcie inicjatywy'));
      media.append(visual);
    }

    const body = createElement('div', 'student-project-card__body');
    const meta = createElement('div', 'project-card__meta');
    meta.append(createElement('span', 'project-category-tag project-category-tag--student', 'Projekt uczniowski'), createStatus(project));
    body.append(meta, createElement('h3', '', project.title), createElement('p', 'student-project-card__summary', project.summary || 'Opis projektu zostanie uzupełniony.'));

    const details = project.studentDetails || {};
    const detailLine = createElement('div', 'student-project-card__details');
    if (details.period) detailLine.append(createElement('span', '', details.period));
    if (details.achievement) detailLine.append(createElement('span', 'student-project-card__achievement', details.achievement));
    if (detailLine.childElementCount) body.append(detailLine);
    if (details.impact) body.append(createElement('p', 'student-project-card__impact', details.impact));
    body.append(makeProjectLink(project, 'Poznaj inicjatywę'));
    card.append(media, body);
    return card;
  }

  function createErasmusProject(project) {
    const card = createElement('article', 'erasmus-project-card');
    card.dataset.projectId = project.id;
    const details = project.erasmusDetails || {};
    const visual = createElement('div', 'erasmus-project-card__visual');
    visual.dataset.country = (details.country || 'mobility').toLocaleLowerCase('pl-PL');
    visual.append(createElement('span', 'erasmus-project-card__visual-kicker', 'Mobilność zawodowa'), createElement('strong', 'erasmus-project-card__country', details.country || 'Erasmus+'), createElement('span', 'erasmus-project-card__period', details.location ? `${details.location} · ${details.period || ''}` : (details.period || 'Szczegóły do uzupełnienia')));

    const body = createElement('div', 'erasmus-project-card__body');
    const meta = createElement('div', 'project-card__meta');
    meta.append(createElement('span', 'project-category-tag project-category-tag--erasmus', 'Erasmus+ i mobilności'), createStatus(project));
    body.append(meta, createElement('h3', '', project.title), createElement('p', '', project.summary || 'Opis mobilności zostanie uzupełniony.'));

    if (details.vocationalGroups?.length) {
      const groups = createElement('div', 'erasmus-project-card__groups');
      details.vocationalGroups.forEach((name) => groups.append(createElement('span', '', name)));
      body.append(groups);
    }
    const footer = createElement('div', 'erasmus-project-card__footer');
    const journalCount = details.journal?.length || 0;
    const materialCount = project.attachments?.length || 0;
    footer.append(createElement('span', '', journalCount ? `${journalCount} części relacji` : 'Relacja do uzupełnienia'));
    if (materialCount) footer.append(createElement('span', '', `${materialCount} materiałów`));
    footer.append(makeProjectLink(project, 'Otwórz relację'));
    body.append(footer);
    card.append(visual, body);
    return card;
  }

  function renderProjects() {
    const school = getFilteredProjects('school');
    const student = getFilteredProjects('student');
    const erasmus = getFilteredProjects('erasmus');
    if (schoolRoot) schoolRoot.replaceChildren(...school.map(createSchoolProject));
    if (studentRoot) studentRoot.replaceChildren(...student.map(createStudentProject));
    if (erasmusRoot) erasmusRoot.replaceChildren(...erasmus.map(createErasmusProject));

    document.getElementById('school-projects-empty').hidden = school.length > 0;
    document.getElementById('student-projects-empty').hidden = student.length > 0;
    document.getElementById('erasmus-projects-empty').hidden = erasmus.length > 0;
    document.getElementById('projects-school').hidden = school.length === 0;
    document.getElementById('projects-student').hidden = student.length === 0;
    document.getElementById('projects-erasmus').hidden = erasmus.length === 0;
    if (status) {
      const total = school.length + student.length + erasmus.length;
      status.textContent = search?.value.trim()
        ? `Znaleziono ${total} ${total === 1 ? 'pasujący projekt' : 'pasujące projekty'}.`
        : `W katalogu: ${school.length} projektów szkolnych, ${student.length} uczniowskich i ${erasmus.length} mobilności.`;
    }
  }

  function renderPartners() {
    if (!partnerTrack) return;
    const partners = store.readPartners();
    const group = createElement('div', 'projects-partner-track__group');
    partners.forEach((partner) => {
      let destination = '';
      try {
        const parsed = new URL(String(partner.website || '').trim());
        if (['https:', 'http:'].includes(parsed.protocol)) destination = parsed.href;
      } catch (error) {
        destination = '';
      }

      const item = document.createElement(destination ? 'a' : 'article');
      item.className = 'projects-partner-card';
      item.dataset.partnerId = partner.id;
      if (destination) {
        item.href = destination;
        item.target = '_blank';
        item.rel = 'noopener noreferrer';
        item.setAttribute('aria-label', `${partner.name} — otwórz stronę internetową`);
      }
      if (partner.logo) {
        const image = document.createElement('img');
        image.src = partner.logo;
        image.alt = `Logo: ${partner.name}`;
        image.loading = 'lazy';
        item.append(image);
      } else {
        item.append(createElement('span', 'projects-partner-card__name', partner.name));
      }
      if (partner.verificationStatus !== 'verified') item.append(createElement('span', 'projects-partner-card__status', 'Do weryfikacji'));
      group.append(item);
    });
    partnerTrack.replaceChildren(group);
    if (partnerViewport) partnerViewport.hidden = partners.length === 0;
  }

  search?.addEventListener('input', renderProjects);
  document.querySelectorAll('[data-partner-scroll]').forEach((button) => {
    button.addEventListener('click', () => {
      const direction = button.dataset.partnerScroll === 'next' ? 1 : -1;
      partnerViewport?.scrollBy({ left: direction * Math.max(220, partnerViewport.clientWidth * 0.75), behavior: 'smooth' });
    });
  });

  window.addEventListener('storage', (event) => {
    if (event.key === store.projectsKey) renderProjects();
    if (event.key === store.partnersKey) renderPartners();
  });

  renderProjects();
  renderPartners();
})();
