/**
 * Award page entry point.
 */

import { initAwardCurtains } from "./curtains.js";
import { initAwardGallery } from "./gallery.js";
import { initAwardLightbox } from "./lightbox.js";
import { initAwardReveal } from "./reveal.js";

function startAwardPage() {
  const root = document.querySelector("[data-award-page]");

  if (!root) return;

  initAwardReveal(root);
  initAwardLightbox(root);
  initAwardGallery(root);
  initAwardCurtains(root);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startAwardPage, { once: true });
} else {
  startAwardPage();
}
