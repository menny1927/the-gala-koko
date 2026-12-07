import gsap from "gsap";
import { interiors } from "../../data/interiors.js";

const mobileQuery = "(max-width: 767px)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function initRadialGallery() {
  const cursor = document.querySelector(".rg__cursor");
  const gallery = document.querySelector(".rg__gallery");
  if (!cursor || !gallery) return;

  let previewVersion = 0;

  const items = interiors.map((interior) => {
    const item = document.createElement("button");
    item.className = "rg__item";
    item.type = "button";
    item.setAttribute("aria-label", `Preview ${interior.name}`);

    const thumb = document.createElement("img");
    thumb.className = "rg__thumb";
    thumb.src = interior.image;
    thumb.alt = "";
    thumb.loading = "lazy";
    thumb.decoding = "async";

    const label = document.createElement("span");
    label.className = "rg__label";
    label.textContent = interior.name;

    item.append(thumb, label);
    gallery.appendChild(item);

    const showPreview = () => {
      if (isStaticMode()) return;
      previewVersion += 1;
      cursor.replaceChildren();
      cursor.classList.add("is-visible");

      const image = document.createElement("img");
      image.src = interior.image;
      image.alt = "";
      cursor.appendChild(image);
      gsap.fromTo(
        image,
        { clipPath: "inset(100% 0 0 0)" },
        { clipPath: "inset(0 0 0 0)", duration: 0.45, ease: "power3.out" }
      );
    };

    const hidePreview = () => {
      const image = cursor.querySelector("img");
      if (!image) return;
      const versionAtExit = previewVersion;
      gsap.to(image, {
        clipPath: "inset(0 0 100% 0)",
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          if (versionAtExit !== previewVersion || !cursor.contains(image)) return;
          image.remove();
          cursor.classList.remove("is-visible");
        },
      });
    };

    item.addEventListener("mouseenter", showPreview);
    item.addEventListener("focus", showPreview);
    item.addEventListener("mouseleave", hidePreview);
    item.addEventListener("blur", hidePreview);

    return item;
  });

  let frame = 0;
  let scrollRotation = 0;

  function isStaticMode() {
    return (
      window.matchMedia(mobileQuery).matches ||
      window.matchMedia(reducedMotionQuery).matches
    );
  }

  function layoutItems() {
    const staticMode = isStaticMode();
    gallery.classList.toggle("is-static", staticMode);
    cursor.hidden = staticMode;

    if (staticMode) {
      items.forEach((item) => gsap.set(item, { clearProps: "x,y,rotation" }));
      return;
    }

    // The circle's centre sits just beyond the left edge, leaving a clean,
    // centred half-wheel visible in the viewport.
    const centerX = window.innerWidth * 0.02;
    const centerY = window.innerHeight / 2;
    const radius = Math.min(window.innerWidth * 0.62, window.innerHeight * 0.88);
    const increment = (Math.PI * 2) / items.length;

    items.forEach((item, index) => {
      const angle = index * increment + scrollRotation;
      gsap.set(item, {
        xPercent: -50,
        yPercent: -50,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
        rotation: 0,
      });
    });
  }

  function requestLayout() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRotation = (window.scrollY / maxScroll) * Math.PI * 2;
      layoutItems();
    });
  }

  function moveCursor(event) {
    if (isStaticMode()) return;
    const gap = 22;
    const edge = 16;
    const width = cursor.offsetWidth;
    const height = cursor.offsetHeight;
    let x = event.clientX + gap;
    if (x + width > window.innerWidth - edge) x = event.clientX - width - gap;
    x = Math.max(edge, Math.min(window.innerWidth - width - edge, x));
    const y = Math.max(edge, Math.min(window.innerHeight - height - edge, event.clientY - height / 2));

    gsap.to(cursor, {
      x,
      y,
      duration: 0.5,
      ease: "power3.out",
      overwrite: "auto",
    });
  }

  requestLayout();
  window.addEventListener("scroll", requestLayout, { passive: true });
  window.addEventListener("resize", requestLayout, { passive: true });
  window.addEventListener("pointermove", moveCursor, { passive: true });

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", requestLayout);
    window.removeEventListener("resize", requestLayout);
    window.removeEventListener("pointermove", moveCursor);
  };
}
