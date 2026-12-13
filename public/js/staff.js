/* Render the public staff directory from the shared prototype data store. */
(function initializeStaffDirectory() {
  'use strict';

  const store = window.ZSTStaffStore;
  if (!store) return;

  const searchInput = document.getElementById('staff-search');
  const resultsStatus = document.getElementById('staff-results-status');
  const emptyState = document.getElementById('staff-empty-state');
  const sections = {
    management: document.getElementById('staff-management-section'),
    teachers: document.getElementById('staff-teachers-section'),
    trainingManager: document.getElementById('staff-training-manager-section')
  };
  const containers = {
    management: document.getElementById('staff-management-list'),
    teachers: document.getElementById('staff-teachers-list'),
    trainingManager: document.getElementById('staff-training-manager-list')
  };

  const accents = {
    management: 'green',
    teachers: 'red',
    trainingManager: 'yellow'
  };

  const managementRoleLabels = {
    director: 'Dyrektor',
    deputyDirector: 'Wicedyrektor'
  };

  function createStaffCard(person) {
    const card = document.createElement('article');
    card.className = 'staff-card';
    card.dataset.staffCard = '';
    card.dataset.staffId = person.id;
    card.dataset.staffCategory = person.category;
    card.dataset.accent = accents[person.category] || 'green';

    const media = document.createElement('div');
    media.className = 'staff-card__media';

    const image = document.createElement('img');
    image.className = 'staff-card__image';
    image.src = person.photo || 'assets/images/staff/staff-placeholder-green.svg';
    image.alt = `Zdjęcie: ${person.firstName} ${person.lastName}`;
    image.loading = 'lazy';
    image.width = 640;
    image.height = 760;
    media.append(image);

    if (!person.photo || person.photo.includes('staff-placeholder')) {
      const imageNote = document.createElement('span');
      imageNote.className = 'staff-card__image-note';
      imageNote.textContent = 'Zdjęcie zastępcze';
      media.append(imageNote);
    }

    const body = document.createElement('div');
    body.className = 'staff-card__body';

    if (person.isDemo) {
      const label = document.createElement('span');
      label.className = 'staff-card__label';
      label.textContent = 'Dane demonstracyjne';
      body.append(label);
    } else if (person.isPartial) {
      const label = document.createElement('span');
      label.className = 'staff-card__label staff-card__label--partial';
      label.textContent = 'Informacje częściowe';
      body.append(label);
    }

    const name = document.createElement('h3');
    name.className = 'staff-card__name';
    name.textContent = `${person.firstName} ${person.lastName}`.trim();

    let position = null;
    if (person.category === 'management' && managementRoleLabels[person.managementRole]) {
      position = document.createElement('span');
      position.className = 'staff-card__position';
      position.textContent = managementRoleLabels[person.managementRole];
    }

    const description = document.createElement('p');
    description.className = 'staff-card__description';
    description.textContent = person.description || 'Opis zostanie uzupełniony.';

    body.append(name);
    if (position) body.append(position);
    body.append(description);
    card.append(media, body);
    return card;
  }

  function render() {
    const records = store.readAll();
    const query = (searchInput?.value || '').trim().toLocaleLowerCase('pl-PL');
    let totalVisible = 0;

    Object.keys(containers).forEach((category) => {
      const container = containers[category];
      const section = sections[category];
      if (!container || !section) return;

      const matching = records
        .filter((person) => person.category === category)
        .filter((person) => `${person.firstName} ${person.lastName} ${person.description}`.toLocaleLowerCase('pl-PL').includes(query))
        .sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'pl'));

      container.replaceChildren(...matching.map(createStaffCard));
      section.hidden = matching.length === 0;
      totalVisible += matching.length;
    });

    if (emptyState) emptyState.hidden = totalVisible > 0;
    if (resultsStatus) {
      resultsStatus.textContent = query
        ? `Znaleziono ${totalVisible} ${totalVisible === 1 ? 'osobę' : 'osób'}.`
        : `Wyświetlono ${totalVisible} ${totalVisible === 1 ? 'osobę' : 'osób'} w katalogu demonstracyjnym.`;
    }
  }

  searchInput?.addEventListener('input', render);
  window.addEventListener('storage', (event) => {
    if (event.key === store.storageKey) render();
  });

  render();
})();
