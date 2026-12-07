/**
 * Full-screen photo viewer with keyboard and arrow navigation.
 * Hidden photos (the mobile "show more" batches) are skipped.
 */

export function initAwardLightbox(root) {
  const lightbox = root.querySelector("[data-award-lightbox]");
  const allTriggers = Array.from(
    root.querySelectorAll("[data-award-lightbox-trigger]"),
  );

  if (!lightbox || !allTriggers.length) return;

  const image = lightbox.querySelector("[data-award-lightbox-image]");
  const caption = lightbox.querySelector("[data-award-lightbox-caption]");
  const closeButton = lightbox.querySelector("[data-award-lightbox-close]");
  const prevButton = lightbox.querySelector("[data-award-lightbox-prev]");
  const nextButton = lightbox.querySelector("[data-award-lightbox-next]");

  let visible = allTriggers;
  let index = 0;

  function refreshVisible() {
    visible = allTriggers.filter(
      (trigger) => !trigger.closest(".award__photo")?.classList.contains("is-hidden"),
    );

    if (!visible.length) visible = allTriggers;
  }

  function render(next) {
    const trigger = visible[next];

    if (!trigger || !image) return;

    index = next;
    image.src = trigger.getAttribute("data-award-full") || "";
    image.alt = trigger.getAttribute("data-award-caption") || "";

    if (caption) {
      caption.textContent = trigger.getAttribute("data-award-caption") || "";
    }

    const single = visible.length < 2;
    if (prevButton) prevButton.hidden = single;
    if (nextButton) nextButton.hidden = single;
  }

  function open(trigger) {
    refreshVisible();
    render(Math.max(0, visible.indexOf(trigger)));
    lightbox.hidden = false;
    document.body.classList.add("award-lightbox-open");
    closeButton?.focus({ preventScroll: true });
  }

  function close() {
    lightbox.hidden = true;
    document.body.classList.remove("award-lightbox-open");
    image?.removeAttribute("src");
    visible[index]?.focus({ preventScroll: true });
  }

  const previous = () => render((index - 1 + visible.length) % visible.length);
  const next = () => render((index + 1) % visible.length);

  allTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => open(trigger));
  });

  prevButton?.addEventListener("click", previous);
  nextButton?.addEventListener("click", next);

  lightbox.addEventListener("click", (event) => {
    if (event.target.closest("[data-award-lightbox-close]")) {
      event.preventDefault();
      close();
      return;
    }

    if (event.target === lightbox) close();
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;

    if (event.key === "Escape") close();
    else if (event.key === "ArrowLeft") previous();
    else if (event.key === "ArrowRight") next();
  });
}
