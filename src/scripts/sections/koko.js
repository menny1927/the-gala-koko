// src/scripts/sections/koko.js
export function initKoko() {
  const koko = document.querySelector(".koko");
  if (!koko) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    koko.classList.add("is-static");
    return;
  }

  const mapEl = koko.querySelector("[data-koko-map]");
  if (mapEl) {
    return import("./kokoLiveMap.js")
      .then(({ initKokoLiveMap }) => initKokoLiveMap(koko, mapEl))
      .catch((error) => {
        koko.classList.add("is-static", "is-map-fallback");
        const status = koko.querySelector("[data-koko-map-status] p");
        if (status) status.textContent = "Showing location information";
        console.warn(`[koko-map] ${error?.message ?? "Map initialization failed"}`);
      });
  }

  // No API key: keep the information available on a clean black background.
  koko.classList.add("is-static");
}
