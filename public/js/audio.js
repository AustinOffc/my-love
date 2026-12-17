(() => {
  const audio = document.getElementById("bg-music");
  if (!audio) return;

  let started = false;

  function removeListeners() {
    audio.removeEventListener("canplay", tryPlay);
    window.removeEventListener("click", tryPlay);
    window.removeEventListener("touchend", tryPlay);
    window.removeEventListener("pointerdown", tryPlay);
    window.removeEventListener("keydown", tryPlay);
  }

  async function tryPlay() {
    if (started && !audio.paused) return;
    try {
      audio.muted = false;
      audio.volume = 1;
      await audio.play();
      started = true;
      removeListeners();
    } catch {
      // Browser blocked unmuted autoplay until user gesture
    }
  }

  audio.addEventListener("canplay", tryPlay);
  window.addEventListener("click", tryPlay, { passive: true });
  window.addEventListener("touchend", tryPlay, { passive: true });
  window.addEventListener("pointerdown", tryPlay, { passive: true });
  window.addEventListener("keydown", tryPlay);

  tryPlay();
})();
