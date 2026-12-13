/* Homepage hero editor. Server mode persists optimized images in the Node.js storage directory. */
(function initializeHomepageEditor() {
  'use strict';

  const store = window.ZSTHomepageStore;
  const media = window.ZSTSiteMedia;
  const serverMode = Boolean(window.ZSTServerBridge?.enabled);
  if (!store || (!media && !serverMode)) return;

  const elements = {
    display: document.getElementById('hero-display-time'),
    transition: document.getElementById('hero-transition-time'),
    input: document.getElementById('hero-image-input'),
    list: document.getElementById('homepage-slide-list'),
    limit: document.getElementById('homepage-slide-limit'),
    save: document.getElementById('homepage-save-button'),
    reset: document.getElementById('homepage-reset-button'),
    toast: document.getElementById('homepage-editor-toast')
  };

  let settings = store.read();
  let originalImageIds = new Set(settings.slides.map((slide) => slide.imageId).filter(Boolean));
  let stagedImageIds = new Set();
  let toastTimer = null;
  let renderToken = 0;

  function notify(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.dataset.type = type;
    elements.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { elements.toast.hidden = true; }, 3600);
  }

  function resolveAdminImage(slide) {
    if (slide.imageId && media) return media.getObjectURL(slide.imageId);
    if (!slide.image) return Promise.resolve('');
    return Promise.resolve(/^(assets\/|\.\.\/|\.\/)/i.test(slide.image) ? `../${slide.image.replace(/^\.\//, '')}` : slide.image);
  }

  function createText(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    return node;
  }

  async function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Nie udało się przygotować obrazu do wysłania na serwer.'));
      reader.readAsDataURL(blob);
    });
  }

  async function optimizeImage(file) {
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('Wybierz zdjęcie JPG, PNG lub WEBP.');
    }
    if (file.size > 12 * 1024 * 1024) throw new Error(`Plik „${file.name}” przekracza limit 12 MB.`);

    const sourceUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error(`Nie udało się odczytać obrazu „${file.name}”.`));
        image.src = sourceUrl;
      });
      const scale = Math.min(1, 1600 / image.width, 1200 / image.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Przeglądarka nie obsługuje optymalizacji zdjęć.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Nie udało się przygotować zdjęcia.')), 'image/webp', 0.82);
      });
      return blob;
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  }

  async function render() {
    const token = ++renderToken;
    elements.list.replaceChildren();
    elements.limit.textContent = `${settings.slides.length} / 10 zdjęć`;

    for (let index = 0; index < settings.slides.length; index += 1) {
      const slide = settings.slides[index];
      const card = createText('article', 'homepage-slide-card', '');
      const imageWrap = createText('div', 'homepage-slide-card__image', '');
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      imageWrap.append(image);

      const body = createText('div', 'homepage-slide-card__body', '');
      const label = createText('label', '', `Slajd ${index + 1} · tekst alternatywny`);
      const altInput = document.createElement('input');
      altInput.className = 'admin-input';
      altInput.type = 'text';
      altInput.maxLength = 220;
      altInput.value = slide.alt || '';
      altInput.placeholder = 'Opisz krótko, co przedstawia zdjęcie';
      altInput.addEventListener('input', () => { slide.alt = altInput.value; });
      label.append(altInput);
      const fileNote = createText('span', 'homepage-slide-card__file', slide.imageId ? 'Własne zdjęcie zapisane w przeglądarce' : (serverMode && String(slide.image || '').startsWith('/media/') ? 'Własne zdjęcie zapisane na serwerze' : 'Zdjęcie z zasobów projektu'));
      body.append(label, fileNote);

      const actions = createText('div', 'homepage-slide-card__actions', '');
      const up = createText('button', '', '↑');
      up.type = 'button'; up.title = 'Przesuń wyżej'; up.setAttribute('aria-label', `Przesuń slajd ${index + 1} wyżej`); up.disabled = index === 0;
      up.addEventListener('click', () => moveSlide(index, -1));
      const down = createText('button', '', '↓');
      down.type = 'button'; down.title = 'Przesuń niżej'; down.setAttribute('aria-label', `Przesuń slajd ${index + 1} niżej`); down.disabled = index === settings.slides.length - 1;
      down.addEventListener('click', () => moveSlide(index, 1));
      const replace = createText('button', '', '✎');
      replace.type = 'button'; replace.title = 'Zmień zdjęcie'; replace.setAttribute('aria-label', `Zmień zdjęcie slajdu ${index + 1}`);
      replace.addEventListener('click', () => chooseReplacement(slide));
      const remove = createText('button', 'is-danger', '×');
      remove.type = 'button'; remove.title = 'Usuń slajd'; remove.setAttribute('aria-label', `Usuń slajd ${index + 1}`);
      remove.addEventListener('click', () => removeSlide(index));
      actions.append(up, down, replace, remove);
      card.append(imageWrap, body, actions);
      elements.list.append(card);

      try {
        const source = await resolveAdminImage(slide);
        if (token !== renderToken) return;
        image.src = source;
        image.onerror = () => { image.removeAttribute('src'); imageWrap.textContent = 'Podgląd niedostępny'; };
      } catch (error) {
        imageWrap.textContent = 'Nie udało się wczytać podglądu';
      }
    }
  }

  function moveSlide(index, offset) {
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= settings.slides.length) return;
    [settings.slides[index], settings.slides[nextIndex]] = [settings.slides[nextIndex], settings.slides[index]];
    render();
  }

  async function removeSlide(index) {
    if (settings.slides.length <= 1) {
      notify('Karuzela musi zawierać co najmniej jedno zdjęcie.', 'error');
      return;
    }
    const [removed] = settings.slides.splice(index, 1);
    if (!serverMode && removed?.imageId && stagedImageIds.has(removed.imageId)) {
      await media.deleteImage(removed.imageId);
      stagedImageIds.delete(removed.imageId);
    }
    render();
  }

  function chooseReplacement(slide) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const blob = await optimizeImage(file);
        const imageId = store.createId();
        if (serverMode) {
          slide.image = await blobToDataUrl(blob);
          slide.imageId = '';
        } else {
          await media.saveImage(imageId, blob, file.name);
          if (slide.imageId && stagedImageIds.has(slide.imageId)) {
            await media.deleteImage(slide.imageId);
            stagedImageIds.delete(slide.imageId);
          }
          stagedImageIds.add(imageId);
          slide.image = '';
          slide.imageId = imageId;
        }
        render();
        notify(`Zdjęcie „${file.name}” zostało przygotowane. Zapisz ustawienia, aby je opublikować.`);
      } catch (error) {
        notify(error.message || 'Nie udało się przygotować zdjęcia.', 'error');
      }
    }, { once: true });
    input.click();
  }

  elements.input.addEventListener('change', async () => {
    const files = Array.from(elements.input.files || []);
    elements.input.value = '';
    if (!files.length) return;
    if (settings.slides.length + files.length > 10) {
      notify(`Możesz dodać jeszcze maksymalnie ${10 - settings.slides.length} zdjęć.`, 'error');
      return;
    }
    let added = 0;
    for (const file of files) {
      try {
        const blob = await optimizeImage(file);
        const id = store.createId();
        if (serverMode) {
          settings.slides.push({ id, imageId: '', image: await blobToDataUrl(blob), alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') });
        } else {
          await media.saveImage(id, blob, file.name);
          stagedImageIds.add(id);
          settings.slides.push({ id, imageId: id, image: '', alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') });
        }
        added += 1;
      } catch (error) {
        notify(error.message || `Nie udało się dodać pliku ${file.name}.`, 'error');
      }
    }
    await render();
    if (added) notify(`Dodano ${added} zdjęć. Zapisz ustawienia, aby opublikować zmiany.`);
  });

  elements.save.addEventListener('click', async () => {
    const displaySeconds = Number(elements.display.value);
    const transitionSeconds = Number(elements.transition.value);
    if (!Number.isFinite(displaySeconds) || displaySeconds < 2 || displaySeconds > 30) {
      notify('Czas wyświetlania musi wynosić od 2 do 30 sekund.', 'error');
      elements.display.focus();
      return;
    }
    if (!Number.isFinite(transitionSeconds) || transitionSeconds < 0.25 || transitionSeconds > 4) {
      notify('Czas przesunięcia musi wynosić od 0,25 do 4 sekund.', 'error');
      elements.transition.focus();
      return;
    }

    try {
      settings = store.save({
        displayMs: Math.round(displaySeconds * 1000),
        transitionMs: Math.round(transitionSeconds * 1000),
        slides: settings.slides
      });
      const keptIds = new Set(settings.slides.map((slide) => slide.imageId).filter(Boolean));
      if (!serverMode) {
        for (const oldId of originalImageIds) {
          if (!keptIds.has(oldId)) await media.deleteImage(oldId);
        }
        for (const stagedId of stagedImageIds) {
          if (!keptIds.has(stagedId)) await media.deleteImage(stagedId);
        }
      }
      originalImageIds = keptIds;
      stagedImageIds = new Set();
      await render();
      notify('Ustawienia nagłówka zostały zapisane. Odświeżona strona główna pokaże nowe zdjęcia.');
    } catch (error) {
      notify(error.message || 'Nie udało się zapisać ustawień.', 'error');
    }
  });

  elements.reset.addEventListener('click', async () => {
    if (!window.confirm('Przywrócić domyślne zdjęcia i ustawienia karuzeli?')) return;
    settings = store.save(store.defaults);
    if (!serverMode) {
      for (const oldId of originalImageIds) await media.deleteImage(oldId);
      for (const stagedId of stagedImageIds) await media.deleteImage(stagedId);
    }
    originalImageIds = new Set();
    stagedImageIds = new Set();
    elements.display.value = (settings.displayMs / 1000).toString();
    elements.transition.value = (settings.transitionMs / 1000).toString();
    await render();
    notify('Przywrócono domyślne ustawienia nagłówka.');
  });

  elements.display.value = String(settings.displayMs / 1000);
  elements.transition.value = String(settings.transitionMs / 1000);
  render();
})();
