/** Sections lift into place the first time they enter the viewport. */

export function initAwardReveal(root) {
  const items = Array.from(root.querySelectorAll(".award__reveal"));

  if (!items.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-in-view"));
    return;
  }

  root.classList.add("is-enhanced");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-in-view");
        observer.unobserve(entry.target);
      });
    },
    // Reveal as soon as any part enters view — a percentage threshold can never
    // be reached by a very tall photo gallery.
    { rootMargin: "0px 0px -4% 0px", threshold: 0 },
  );

  items.forEach((item) => observer.observe(item));
}
