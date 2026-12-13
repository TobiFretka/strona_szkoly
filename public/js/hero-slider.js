/* Homepage hero slider, using locally managed slide settings when available. */
(async function initializeHeroSlider() {
  'use strict';

  const heroSlider = document.querySelector('[data-component="hero-slider"]');
  const heroTrack = heroSlider?.querySelector('[data-hero-track]');
  if (!heroSlider || !heroTrack) return;

  const fallbackSlides = Array.from(heroTrack.querySelectorAll('[data-hero-slide]')).map((slide) => ({
    image: slide.querySelector('img')?.getAttribute('src') || '',
    alt: slide.querySelector('img')?.alt || ''
  }));

  let slideRecords = fallbackSlides;
  let displayMs = 5500;
  let transitionMs = 1100;

  try {
    if (window.ZSTHomepageStore) {
      const settings = window.ZSTHomepageStore.read();
      if (Array.isArray(settings.slides) && settings.slides.length) {
        const resolved = [];
        for (const slide of settings.slides) {
          let src = slide.image || '';
          if (slide.imageId && window.ZSTSiteMedia) {
            src = await window.ZSTSiteMedia.getObjectURL(slide.imageId);
          }
          if (src) resolved.push({ image: src, alt: slide.alt || '' });
        }
        if (resolved.length) slideRecords = resolved;
        displayMs = settings.displayMs || displayMs;
        transitionMs = settings.transitionMs || transitionMs;
      }
    }
  } catch (error) {
    console.warn('Homepage hero settings could not be loaded; built-in slides will be used.', error);
  }

  if (slideRecords.length) {
    const slides = slideRecords.map((record, index) => {
      const slide = document.createElement('div');
      slide.className = 'home-hero__slide';
      slide.dataset.heroSlide = '';
      const image = document.createElement('img');
      image.src = record.image;
      image.alt = record.alt;
      image.width = 1600;
      image.height = 1200;
      image.loading = index === 0 ? 'eager' : 'lazy';
      image.decoding = 'async';
      if (index === 0) image.fetchPriority = 'high';
      slide.append(image);
      return slide;
    });
    heroTrack.replaceChildren(...slides);
  }

  const slides = Array.from(heroTrack.querySelectorAll('[data-hero-slide]'));
  const slideCount = slides.length;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = 0;
  let timerId = null;
  let isAnimating = false;

  heroTrack.style.setProperty('--hero-transition-duration', `${transitionMs}ms`);
  heroSlider.dataset.slideDelay = String(displayMs);

  const getSlideWidth = () => slides[0]?.getBoundingClientRect().width || heroSlider.getBoundingClientRect().width;
  const setTrackPosition = (index) => heroTrack.style.transform = `translate3d(-${index * getSlideWidth()}px, 0, 0)`;
  const updateAccessibleSlides = (visibleIndex) => {
    slides.forEach((slide, index) => slide.setAttribute('aria-hidden', String(index !== visibleIndex)));
  };
  const clearTimer = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };
  const scheduleNextSlide = () => {
    clearTimer();
    if (document.hidden || reducedMotion.matches || slideCount < 2) return;
    timerId = window.setTimeout(() => {
      if (isAnimating) return;
      isAnimating = true;
      activeIndex += 1;
      setTrackPosition(activeIndex);
      updateAccessibleSlides(activeIndex < slideCount ? activeIndex : -1);
    }, displayMs);
  };

  updateAccessibleSlides(0);
  if (slideCount > 1 && !reducedMotion.matches) {
    const firstClone = slides[0].cloneNode(true);
    firstClone.setAttribute('aria-hidden', 'true');
    firstClone.removeAttribute('data-hero-slide');
    firstClone.querySelectorAll('img').forEach((image) => {
      image.alt = '';
      image.removeAttribute('fetchpriority');
      image.removeAttribute('loading');
    });
    heroTrack.append(firstClone);
    heroTrack.classList.add('is-sliding');
    scheduleNextSlide();

    heroTrack.addEventListener('transitionend', (event) => {
      if (event.propertyName !== 'transform' || !isAnimating) return;
      if (activeIndex === slideCount) {
        heroTrack.classList.remove('is-sliding');
        activeIndex = 0;
        setTrackPosition(0);
        updateAccessibleSlides(0);
        void heroTrack.offsetWidth;
        window.requestAnimationFrame(() => {
          heroTrack.classList.add('is-sliding');
          isAnimating = false;
          scheduleNextSlide();
        });
        return;
      }
      isAnimating = false;
      scheduleNextSlide();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimer();
      else scheduleNextSlide();
    });
    window.addEventListener('resize', () => {
      if (!isAnimating) setTrackPosition(activeIndex);
    });
    reducedMotion.addEventListener?.('change', (event) => {
      if (event.matches) {
        clearTimer();
        isAnimating = false;
        heroTrack.classList.remove('is-sliding');
        activeIndex = 0;
        setTrackPosition(0);
        updateAccessibleSlides(0);
      } else {
        heroTrack.classList.add('is-sliding');
        scheduleNextSlide();
      }
    });
  }
})();
