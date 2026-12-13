/* Render and filter the public education directions page. */
(function initializeDirectionsPage() {
  'use strict';

  const store = window.ZSTDirectionStore;
  const imageStore = window.ZSTSiteMedia;
  const searchInput = document.getElementById('direction-search');
  const filterButtons = document.getElementById('direction-filter-buttons');
  const resultsStatus = document.getElementById('direction-results-status');
  const emptyState = document.getElementById('direction-empty-state');
  const groups = {
    technikum: {
      section: document.getElementById('directions-technikum-section'),
      container: document.getElementById('directions-technikum-list')
    },
    vocational: {
      section: document.getElementById('directions-vocational-section'),
      container: document.getElementById('directions-vocational-list')
    }
  };

  if (!store || !searchInput || !filterButtons) return;

  let activeLevel = 'all';
  let records = store.readAll();

  function addText(parent, tagName, className, value) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value;
    parent.append(element);
    return element;
  }

  function appendList(parent, title, values) {
    if (!Array.isArray(values) || values.length === 0) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'direction-card__detail-group';
    addText(wrapper, 'h4', 'direction-card__detail-title', title);
    const list = document.createElement('ul');
    list.className = 'direction-card__detail-list';
    values.forEach((value) => addText(list, 'li', '', value));
    wrapper.append(list);
    parent.append(wrapper);
  }

  function createCard(record) {
    const card = document.createElement('article');
    card.className = 'direction-card';
    card.dataset.directionItem = '';
    card.dataset.directionId = record.id;
    card.dataset.level = record.level;

    if ((record.image && /^(\/media\/|assets\/|\.\.\/|\.\/)/i.test(record.image)) || record.imageId) {
      const mediaWrap = document.createElement('div');
      mediaWrap.className = 'direction-card__media';
      const image = document.createElement('img');
      image.alt = `Przestrzeń szkolna związana z kierunkiem: ${record.name}`;
      image.onerror = () => mediaWrap.remove();
      if (record.imageId && imageStore) {
        imageStore.getObjectURL(record.imageId).then((source) => { if (source) image.src = source; else mediaWrap.remove(); }).catch(() => mediaWrap.remove());
      } else {
        image.src = record.image;
      }
      image.loading = 'lazy';
      image.decoding = 'async';
      mediaWrap.append(image);
      card.append(mediaWrap);
    }

    const top = document.createElement('div');
    top.className = 'direction-card__top';

    const code = addText(top, 'span', 'direction-card__code', record.code || 'ZST');
    code.setAttribute('aria-hidden', 'true');

    const badges = document.createElement('div');
    badges.className = 'direction-card__badges';
    addText(badges, 'span', 'direction-card__level', store.getLevelLabel(record.level));
    const verification = addText(
      badges,
      'span',
      `direction-card__verification${record.verificationStatus === 'verified' ? ' direction-card__verification--verified' : ''}`,
      record.verificationStatus === 'verified' ? 'Potwierdzony' : 'Do potwierdzenia'
    );
    verification.dataset.status = record.verificationStatus || 'review';
    top.append(badges);
    card.append(top);

    addText(card, 'h3', 'direction-card__title', record.name || 'Nieznany kierunek');
    const summary = record.summary || 'Opis kierunku i szczegóły kształcenia zostaną uzupełnione po potwierdzeniu aktualnej oferty.';
    addText(card, 'p', 'direction-card__summary', summary);

    const hasRecruitmentThreshold = record.recruitmentPoints !== null && record.recruitmentPoints !== undefined &&
      Number.isFinite(Number(record.recruitmentPoints)) && Number(record.recruitmentPoints) >= 0 &&
      Boolean(String(record.recruitmentYear || '').trim());
    if (hasRecruitmentThreshold) {
      const threshold = document.createElement('div');
      threshold.className = 'direction-card__recruitment';
      threshold.dataset.recruitmentYear = record.recruitmentYear;
      const thresholdLabel = record.verificationStatus === 'verified'
        ? 'Próg z poprzedniej rekrutacji'
        : 'Próg z poprzedniej rekrutacji · do weryfikacji';
      threshold.classList.toggle('direction-card__recruitment--review', record.verificationStatus !== 'verified');
      addText(threshold, 'span', 'direction-card__recruitment-label', thresholdLabel);
      addText(threshold, 'strong', 'direction-card__recruitment-points', `${Number(record.recruitmentPoints).toLocaleString('pl-PL')} pkt`);
      addText(threshold, 'span', 'direction-card__recruitment-year', `Rok rekrutacji: ${record.recruitmentYear}`);
      addText(threshold, 'span', 'direction-card__recruitment-note', 'Wynik z poprzedniego naboru — nie jest gwarancją przyjęcia w kolejnym roku.');
      card.append(threshold);
    }

    const detailsId = `direction-details-${String(record.id).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
    const toggle = document.createElement('button');
    toggle.className = 'direction-card__toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', detailsId);
    toggle.textContent = 'Szczegóły kierunku';
    card.append(toggle);

    const details = document.createElement('div');
    details.className = 'direction-card__details';
    details.id = detailsId;
    details.hidden = true;

    if (record.description) addText(details, 'p', 'direction-card__description', record.description);
    appendList(details, 'Kwalifikacje', record.qualifications);
    appendList(details, 'Obszary nauki', record.learningAreas);
    appendList(details, 'Możliwe ścieżki zawodowe', record.careerPaths);

    const hasDetails = Boolean(
      record.description ||
      (record.qualifications && record.qualifications.length) ||
      (record.learningAreas && record.learningAreas.length) ||
      (record.careerPaths && record.careerPaths.length)
    );
    if (!hasDetails) {
      addText(details, 'p', 'direction-card__details-empty', 'Szczegółowy opis, kwalifikacje i informacje o programie zostaną dodane po weryfikacji danych kierunku.');
    }

    card.append(details);
    toggle.addEventListener('click', () => {
      const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isExpanded));
      details.hidden = isExpanded;
      toggle.textContent = isExpanded ? 'Szczegóły kierunku' : 'Zwiń szczegóły';
      card.classList.toggle('is-expanded', !isExpanded);
    });

    return card;
  }

  function matches(record, query) {
    const searchable = [
      record.name,
      record.summary,
      record.description,
      record.recruitmentYear,
      record.recruitmentPoints === null || record.recruitmentPoints === undefined ? '' : String(record.recruitmentPoints),
      ...(record.qualifications || []),
      ...(record.learningAreas || []),
      ...(record.careerPaths || [])
    ].join(' ').toLocaleLowerCase('pl');
    return searchable.includes(query);
  }

  function render() {
    groups.technikum.container.replaceChildren();
    groups.vocational.container.replaceChildren();

    const query = searchInput.value.trim().toLocaleLowerCase('pl');
    const visibleRecords = records.filter((record) => record.visible !== false);
    const filteredRecords = visibleRecords.filter((record) => {
      const levelMatches = activeLevel === 'all' || record.level === activeLevel;
      return levelMatches && matches(record, query);
    });

    filteredRecords.forEach((record) => {
      const group = groups[record.level];
      if (group) group.container.append(createCard(record));
    });

    Object.entries(groups).forEach(([level, group]) => {
      const hasItems = filteredRecords.some((record) => record.level === level);
      group.section.hidden = !hasItems;
    });

    emptyState.hidden = filteredRecords.length > 0;
    resultsStatus.textContent = `Wyświetlono ${filteredRecords.length} z ${visibleRecords.length} kierunków.`;

    filterButtons.querySelectorAll('[data-level-filter]').forEach((button) => {
      const isActive = button.dataset.levelFilter === activeLevel;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  }

  searchInput.addEventListener('input', render);
  filterButtons.addEventListener('click', (event) => {
    const button = event.target.closest('[data-level-filter]');
    if (!button) return;
    activeLevel = button.dataset.levelFilter;
    render();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== store.storageKey) return;
    records = store.readAll();
    render();
  });

  render();
})();
