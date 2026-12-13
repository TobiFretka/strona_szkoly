/* Render library opening hours, librarian information and curated resources. */
(function initializeLibraryPage() {
  'use strict';
  const store = window.ZSTLibraryStore;
  if (!store) return;
  const data = store.read();
  const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value || 'Do uzupełnienia'; };
  setText('library-intro', data.intro);
  setText('library-location', data.location);
  setText('library-contact', data.contact);
  setText('library-librarian-name', data.librarianName);
  setText('library-librarian-role', data.librarianRole);
  setText('library-librarian-note', data.librarianNote);

  const hoursList = document.getElementById('library-opening-hours');
  if (hoursList) {
    hoursList.replaceChildren(...data.openingHours.map((entry) => {
      const row = document.createElement('div');
      row.className = 'library-hours-row';
      const day = document.createElement('span'); day.textContent = entry.day || '';
      const hours = document.createElement('strong'); hours.textContent = entry.hours || 'Do uzupełnienia';
      row.append(day, hours);
      return row;
    }));
  }

  const resourcesList = document.getElementById('library-resource-list');
  if (resourcesList) {
    const resources = data.resources.filter((resource) => resource.visible !== false);
    resourcesList.replaceChildren(...resources.map((resource, index) => {
      const card = document.createElement('article');
      card.className = 'library-resource-card';
      const number = document.createElement('span'); number.className = 'library-resource-card__number'; number.textContent = String(index + 1).padStart(2, '0');
      const category = document.createElement('span'); category.className = 'library-resource-card__category'; category.textContent = resource.category || 'Zasób biblioteczny';
      const title = document.createElement('h3'); title.textContent = resource.title || 'Materiał biblioteczny';
      const description = document.createElement('p'); description.textContent = resource.description || '';
      const note = document.createElement('span'); note.className = 'library-resource-card__note'; note.textContent = 'Odnośnik do obecnej strony — do przeniesienia';
      let safeUrl = '';
      try {
        const parsedUrl = new URL(String(resource.url || ''), window.location.href);
        if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') safeUrl = parsedUrl.href;
      } catch (error) {
        console.warn('Library resource URL is invalid.', error);
      }
      card.append(number, category, title, description, note);
      if (safeUrl) {
        const link = document.createElement('a'); link.className = 'library-resource-card__link'; link.href = safeUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Otwórz materiał ↗';
        card.append(link);
      }
      return card;
    }));
  }
  window.addEventListener('zst:library-updated', () => window.location.reload());
  window.addEventListener('storage', (event) => {
    if (event.key === store.storageKey) window.location.reload();
  });
})();
