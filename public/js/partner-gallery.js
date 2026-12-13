/* Controls the partner-name marquee on the homepage. */
(() => {
  const gallery = document.querySelector("#home-partners-gallery");
  const toggleButton = document.querySelector("#partner-gallery-toggle");

  if (!gallery || !toggleButton) {
    return;
  }

  const updateGalleryState = (isPaused) => {
    gallery.classList.toggle("is-paused", isPaused);
    toggleButton.setAttribute("aria-pressed", String(isPaused));
    toggleButton.textContent = isPaused
      ? "Wznów przewijanie"
      : "Wstrzymaj przewijanie";
  };

  toggleButton.addEventListener("click", () => {
    const isPaused = gallery.classList.contains("is-paused");
    updateGalleryState(!isPaused);
  });
})();
