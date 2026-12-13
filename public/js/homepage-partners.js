/* Render the homepage partner marquee from the shared partner data store. */
(function initializeHomepagePartners() {
  'use strict';
  const store = window.ZSTProjectStore;
  const track = document.getElementById('home-partners-track');
  if (!store || !track) return;

  function safePartnerUrl(value) {
    try {
      const url = new URL(String(value || '').trim());
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function createGroup(partners, hidden) {
    const group = document.createElement('ul');
    group.className = 'partner-marquee__group';
    if (hidden) {
      group.setAttribute('aria-hidden', 'true');
      group.inert = true;
    }
    partners.forEach((partner) => {
      const item = document.createElement('li');
      item.className = 'partner-card';
      const website = safePartnerUrl(partner.website);
      const content = website ? document.createElement('a') : item;
      if (website) {
        content.className = 'partner-card__link';
        content.href = website;
        content.target = '_blank';
        content.rel = 'noopener noreferrer';
        content.setAttribute('aria-label', `${partner.name} — otwórz stronę internetową`);
      }
      if (partner.logo && (/^(\/media\/|assets\/|\.\.\/|\.\/)/i.test(partner.logo.trim()) || /^data:image\/(png|jpeg|webp|svg\+xml);base64,/i.test(partner.logo))) {
        const image = document.createElement('img');
        image.className = 'partner-card__logo';
        image.src = partner.logo;
        image.alt = partner.name;
        image.loading = 'lazy';
        image.decoding = 'async';
        content.append(image);
      } else {
        const name = document.createElement('span');
        name.className = 'partner-card__name';
        name.textContent = partner.name;
        content.append(name);
      }
      if (website) item.append(content);
      group.append(item);
    });
    return group;
  }

  function render() {
    const partners = store.readPartners();
    track.replaceChildren(createGroup(partners, false), createGroup(partners, true));
  }

  window.addEventListener('storage', (event) => {
    if (event.key === store.partnersKey) render();
  });
  render();
})();
