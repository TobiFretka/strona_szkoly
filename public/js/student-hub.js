/* Render student council cards and support information from the shared store. */
(function initializeStudentHubPage() {
  'use strict';
  const store = window.ZSTStudentHubStore;
  if (!store) return;

  const data = store.read();
  const councilYear = document.getElementById('student-council-year');
  const councilList = document.getElementById('student-council-list');
  const councilNote = document.getElementById('student-council-note');
  const supportList = document.getElementById('student-support-list');
  const guidance = document.getElementById('career-guidance-description');
  if (councilYear) councilYear.textContent = data.schoolYear || 'Do uzupełnienia';

  const make = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = value || '';
    return element;
  };

  function createCouncilCard(member, index) {
    const card = make('article', 'staff-card');
    card.dataset.staffCard = '';
    card.dataset.staffId = member.id;
    card.dataset.staffCategory = 'studentCouncil';
    card.dataset.accent = ['green', 'red', 'yellow'][index % 3];

    const media = make('div', 'staff-card__media');
    const image = document.createElement('img');
    image.className = 'staff-card__image';
    image.src = member.photo || store.councilPlaceholders[index % store.councilPlaceholders.length];
    image.alt = member.photo && !member.photo.includes('staff-placeholder-')
      ? `Zdjęcie: ${member.firstName || ''} ${member.lastName || ''}`.trim()
      : 'Zdjęcie zastępcze członka samorządu uczniowskiego';
    image.loading = 'lazy';
    image.width = 640;
    image.height = 760;
    media.append(image);

    if (!member.photo || member.photo.includes('staff-placeholder-')) {
      media.append(make('span', 'staff-card__image-note', 'Zdjęcie zastępcze'));
    }

    const body = make('div', 'staff-card__body');
    if (member.isDemo || member.status === 'review') {
      body.append(make('span', 'staff-card__label staff-card__label--partial', 'Dane do uzupełnienia'));
    }

    const fullName = `${member.firstName || ''} ${member.lastName || ''}`.trim();
    body.append(make('h3', 'staff-card__name', fullName || 'Imię i nazwisko do uzupełnienia'));
    body.append(make('span', 'staff-card__position', member.position || 'Funkcja do uzupełnienia'));
    body.append(make('p', 'staff-card__description', member.description || 'Opis zostanie uzupełniony.'));
    card.append(media, body);
    return card;
  }

  if (councilList) {
    const members = data.council || [];
    councilList.replaceChildren(...members.map(createCouncilCard));
    if (councilNote) {
      councilNote.textContent = members.some((member) => member.isDemo || member.status === 'review')
        ? 'Część informacji i zdjęć ma charakter demonstracyjny i wymaga potwierdzenia przed publikacją.'
        : 'Skład samorządu na wskazany rok szkolny.';
    }
    councilList.hidden = members.length === 0;
    const empty = document.getElementById('student-council-empty');
    if (empty) empty.hidden = members.length > 0;
  }

  if (supportList) {
    supportList.replaceChildren(...data.supportPeople.map((person) => {
      const card = make('article', 'student-support-card');
      const icon = make('span', 'student-support-card__icon', person.position.toLowerCase().includes('psycholog') ? '♡' : '＋');
      icon.setAttribute('aria-hidden', 'true');
      const body = make('div', 'student-support-card__body');
      body.append(make('p', 'eyebrow', person.position), make('h3', '', person.name || 'Dane do uzupełnienia'), make('p', 'student-support-card__location', person.location || 'Kontakt do uzupełnienia'), make('p', 'student-support-card__description', person.description || 'Opis i sposób kontaktu zostaną uzupełnione.'));
      const status = make('span', 'student-review-label', 'Do potwierdzenia');
      card.append(icon, body, status);
      return card;
    }));
  }

  if (guidance) guidance.textContent = data.careerGuidance?.description || 'Informacje zostaną uzupełnione po potwierdzeniu przez szkołę.';
  window.addEventListener('zst:student-hub-updated', () => window.location.reload());
  window.addEventListener('storage', (event) => {
    if (event.key === store.storageKey) window.location.reload();
  });
})();
