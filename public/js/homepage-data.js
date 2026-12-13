/* Homepage hero settings shared by the public homepage and its local editor. */
(function initializeHomepageStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.homepage.v1';
  const DEFAULT_SETTINGS = Object.freeze({
    displayMs: 5500,
    transitionMs: 1100,
    slides: [
      { id: 'hero-building', image: 'assets/images/school/school-building-03.webp', alt: 'Budynek Zespołu Szkół Technicznych w Tarnowie Podgórnym — widok z lotu ptaka.' },
      { id: 'hero-mechatronics', image: 'assets/images/school/students-mechatronics-lab-01.webp', alt: 'Uczniowie podczas pracy przy stanowisku w pracowni mechatronicznej.' },
      { id: 'hero-it', image: 'assets/images/school/students-computer-lab-01.webp', alt: 'Uczniowie podczas zajęć w pracowni informatycznej.' },
      { id: 'hero-cnc', image: 'assets/images/school/cnc-workshop-01.webp', alt: 'Wyposażenie pracowni obróbki CNC w Zespole Szkół Technicznych.' }
    ]
  });

  const clone = (value) => JSON.parse(JSON.stringify(value));

  function normalize(settings) {
    const source = settings && typeof settings === 'object' ? settings : {};
    const slides = Array.isArray(source.slides) ? source.slides : clone(DEFAULT_SETTINGS.slides);
    return {
      displayMs: Math.min(30000, Math.max(2000, Number(source.displayMs) || DEFAULT_SETTINGS.displayMs)),
      transitionMs: Math.min(4000, Math.max(250, Number(source.transitionMs) || DEFAULT_SETTINGS.transitionMs)),
      slides: slides
        .filter((slide) => slide && typeof slide.id === 'string')
        .map((slide) => ({
          id: slide.id,
          image: typeof slide.image === 'string' ? slide.image : '',
          imageId: typeof slide.imageId === 'string' ? slide.imageId : '',
          alt: typeof slide.alt === 'string' ? slide.alt : ''
        }))
    };
  }

  function read() {
    if (window.ZSTServerBridge?.enabled) {
      return normalize(window.ZSTServerBridge.read('homepage', clone(DEFAULT_SETTINGS)));
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === null) return clone(DEFAULT_SETTINGS);
      return normalize(JSON.parse(stored));
    } catch (error) {
      console.warn('Homepage settings could not be read.', error);
      return clone(DEFAULT_SETTINGS);
    }
  }

  function save(settings) {
    const normalized = normalize(settings);
    if (normalized.slides.length < 1) throw new Error('Dodaj co najmniej jedno zdjęcie do nagłówka.');
    if (normalized.slides.length > 10) throw new Error('Nagłówek może zawierać maksymalnie 10 zdjęć.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('homepage', normalized);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('zst:homepage-updated'));
    return normalized;
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return `hero-${window.crypto.randomUUID()}`;
    return `hero-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }

  window.ZSTHomepageStore = Object.freeze({
    storageKey: STORAGE_KEY,
    defaults: clone(DEFAULT_SETTINGS),
    read,
    save,
    createId
  });
})(window);
