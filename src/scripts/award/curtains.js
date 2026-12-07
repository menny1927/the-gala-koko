/**
 * Hero curtains.
 *
 * The hero is pinned while the two velvet panels part on scroll, the title
 * fades, and the film fades up behind them. Everything is scrubbed, so the
 * guest controls the reveal.
 */

import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * How far the theatre is pushed in behind the closed curtain. It eases back to
 * 1 by HERO_ZOOM_END, just after the curtains finish, so the room seems to open
 * up as they part. Set to 1 to switch the effect off.
 */
const HERO_ZOOM_FROM = 1.32;
const HERO_ZOOM_END = 0.52;

function curtainDistance() {
  const viewport = window.innerHeight || 800;

  // Room for four beats: curtains part, the name fades up, it holds, the film
  // takes the stage.
  return Math.max(1250, Math.min(1750, Math.round(viewport * 1.6)));
}

function stageMedia(stage) {
  return stage?.querySelector("[data-award-stage-src]") || null;
}

/** Load the stage media on first use; a <video> also has to be told to play. */
function activateStageVideo(stage) {
  const media = stageMedia(stage);

  if (!media) return;

  if (media.dataset.awardStageActive !== "1") {
    const src = media.getAttribute("data-award-stage-src");

    if (!src) return;

    media.dataset.awardStageActive = "1";
    media.src = src;
  }

  if (media instanceof HTMLVideoElement) {
    // Muted + playsinline is what lets this autoplay; if a browser still
    // refuses, the hero photo simply stays visible underneath.
    media.play().catch(() => {});
  }
}

/** Stop streaming the hero loop while it is off-screen. */
function pauseOffscreen(hero, stage) {
  const media = stageMedia(stage);

  if (!(media instanceof HTMLVideoElement) || !("IntersectionObserver" in window)) return;

  new IntersectionObserver(([entry]) => {
    if (media.dataset.awardStageActive !== "1") return;

    if (entry.isIntersecting) media.play().catch(() => {});
    else media.pause();
  }).observe(hero);
}

export function initAwardCurtains(root) {
  const hero = root.querySelector("[data-award-hero]");
  const heroInner = root.querySelector("[data-award-hero-inner]");
  const stage = root.querySelector("[data-award-stage]");
  const heroBg = root.querySelector("[data-award-hero-bg]");
  const left = root.querySelector('[data-award-curtain="left"]');
  const right = root.querySelector('[data-award-curtain="right"]');

  if (!hero || !left || !right) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (reduceMotion) {
    gsap.set(left, { xPercent: -100 });
    gsap.set(right, { xPercent: 100 });
    if (heroBg) gsap.set(heroBg, { scale: 1 });

    // Don't autoplay a moving loop for someone who asked for less motion; the
    // still hero photo stays, and the full film is a click away below.
    if (stageMedia(stage) instanceof HTMLVideoElement) {
      gsap.set(stage, { opacity: 0 });
    } else {
      gsap.set(stage, { opacity: 1, scale: 1 });
      activateStageVideo(stage);
    }
    return;
  }

  gsap.set([left, right], { xPercent: 0, transformOrigin: "center center" });
  gsap.set(stage, { opacity: 0, scale: 1.03, transformOrigin: "center center" });

  // The name waits behind the velvet rather than sitting on it.
  if (heroInner) gsap.set(heroInner, { opacity: 0, y: 22 });

  if (heroBg) {
    gsap.set(heroBg, { scale: HERO_ZOOM_FROM, transformOrigin: "center center" });
  }

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: hero,
      start: "top top",
      end: () => `+=${curtainDistance()}`,
      scrub: 0.65,
      pin: true,
      pinSpacing: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  timeline
    .to(left, { xPercent: -100, ease: "none", duration: 0.4 }, 0)
    .to(right, { xPercent: 100, ease: "none", duration: 0.4 }, 0);

  // The theatre pulls back across the whole opening and keeps easing a beat
  // past it, so the room still settles once the curtains are clear.
  if (heroBg) {
    timeline.fromTo(
      heroBg,
      { scale: HERO_ZOOM_FROM },
      { scale: 1, ease: "none", duration: HERO_ZOOM_END },
      0,
    );
  }

  if (heroInner) {
    // Fade the name up through the opening gap, once the curtains have cleared
    // the centre of the stage rather than while they still cross it.
    timeline.fromTo(
      heroInner,
      { opacity: 0, y: 22 },
      { opacity: 1, y: 0, ease: "none", duration: 0.18, immediateRender: false },
      0.28,
    );

    // It holds through 0.46–0.66, then clears the stage for the film.
    timeline.to(
      heroInner,
      { opacity: 0, y: -28, ease: "none", duration: 0.14 },
      0.66,
    );
  }

  if (stage) {
    // Start loading Drive while the curtains still move, but keep the frame
    // invisible until the name has almost cleared.
    timeline.call(() => activateStageVideo(stage), null, 0.18);

    timeline
      .fromTo(
        stage,
        { opacity: 0, scale: 1.03 },
        { opacity: 1, scale: 1, ease: "none", duration: 0.16 },
        0.74,
      )
      .to(stage, { opacity: 1, scale: 1, ease: "none", duration: 0.1 }, 0.9);
  }

  pauseOffscreen(hero, stage);

  ScrollTrigger.refresh();

  let refreshTimer = 0;

  window.addEventListener("resize", () => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 160);
  });
}
