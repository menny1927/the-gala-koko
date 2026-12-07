import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const playVisibleVideos = (hero, reduceMotion) => {
  const videos = [...hero.querySelectorAll("[data-hero-video]")];
  if (!videos.length || reduceMotion) {
    videos.forEach((video) => video.pause());
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!(target instanceof HTMLVideoElement)) return;
        if (isIntersecting) {
          target.play().catch(() => {});
        } else {
          target.pause();
        }
      });
    },
    { rootMargin: "20% 0px", threshold: 0.08 }
  );

  videos.forEach((video) => observer.observe(video));
  return () => observer.disconnect();
};

const revealConcept = (concept, scrollTrigger, extra = {}) => {
  const copy = concept.querySelector("[data-hero-copy]");
  const media = concept.querySelector("[data-hero-media]");
  const items = concept.querySelector("[data-hero-items]");

  const timeline = gsap.timeline({
    defaults: { duration: 1.05, ease: "power3.out" },
    scrollTrigger,
  });

  if (copy) timeline.fromTo(copy, { y: 72, autoAlpha: 0 }, { y: 0, autoAlpha: 1 }, 0);
  if (media) {
    timeline.fromTo(
      media,
      { clipPath: "inset(12% 12% 12% 12%)", scale: 0.94, autoAlpha: 0 },
      { clipPath: "inset(0% 0% 0% 0%)", scale: 1, autoAlpha: 1 },
      0.13
    );
  }
  if (items) timeline.fromTo(items, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1 }, 0.28);
  if (extra.onTimeline) extra.onTimeline(timeline);

  return timeline;
};

const initVerticalStory = (hero) => {
  const cinematic = hero.querySelector('[data-hero-concept="cinematic"]');
  if (cinematic) {
    const backdrop = cinematic.querySelector("[data-hero-parallax]");
    if (backdrop) {
      gsap.to(backdrop, {
        yPercent: 7,
        scale: 1.15,
        ease: "none",
        scrollTrigger: {
          trigger: cinematic,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }
  }

  const editorial = hero.querySelector('[data-hero-concept="editorial"]');
  if (editorial) {
    revealConcept(editorial, {
      trigger: editorial,
      start: "top 72%",
      toggleActions: "play none none reverse",
    });
  }

  const clash = hero.querySelector('[data-hero-concept="clash"]');
  if (clash) {
    const titleTop = clash.querySelector(".heroClash__titleTop");
    const titleBottom = clash.querySelector(".heroClash__titleBottom");
    const copy = clash.querySelector("[data-hero-copy]");
    const left = clash.querySelector("[data-hero-left]");
    const right = clash.querySelector("[data-hero-right]");

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: clash,
        start: "top 72%",
        toggleActions: "play none none reverse",
      },
    });

    if (left) {
      timeline.fromTo(
        left,
        { x: -90, rotate: -10, autoAlpha: 0 },
        { x: 0, rotate: -4, autoAlpha: 1, duration: 1.05, ease: "power3.out" },
        0
      );
    }
    if (right) {
      timeline.fromTo(
        right,
        { x: 90, rotate: 10, autoAlpha: 0 },
        { x: 0, rotate: 4, autoAlpha: 1, duration: 1.05, ease: "power3.out" },
        0
      );
    }
    if (titleTop) timeline.fromTo(titleTop, { xPercent: -14, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.9, ease: "power4.out" }, 0.12);
    if (titleBottom) timeline.fromTo(titleBottom, { xPercent: 14, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.9, ease: "power4.out" }, 0.12);
    if (copy) {
      timeline.fromTo(
        copy.querySelectorAll(":scope > :not(h2)"),
        { y: 22, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.75 },
        0.42
      );
    }

    const orbit = clash.querySelector("[data-hero-orbit]");
    if (orbit) {
      gsap.to(orbit, {
        rotation: 28,
        ease: "none",
        scrollTrigger: { trigger: clash, start: "top bottom", end: "bottom top", scrub: 0.75 },
      });
    }
  }

  const stage = hero.querySelector('[data-hero-concept="stage"]');
  if (stage) {
    revealConcept(stage, {
      trigger: stage,
      start: "top 72%",
      toggleActions: "play none none reverse",
    });

    const stageImage = stage.querySelector(".heroStage__window img");
    if (stageImage) {
      gsap.fromTo(
        stageImage,
        { scale: 1 },
        {
          scale: 1.28,
          ease: "none",
          scrollTrigger: {
            trigger: stage,
            start: "top 65%",
            end: "bottom 35%",
            scrub: 0.75,
          },
        }
      );
    }
  }
};

const initInvitation = (hero) => {
  const invitation = hero.querySelector('[data-hero-concept="invitation"]');
  if (!invitation) return;

  const copy = invitation.querySelector("[data-hero-copy]");
  const date = invitation.querySelector("[data-hero-date]");
  const timeline = gsap.timeline({
    scrollTrigger: { trigger: invitation, start: "top 70%", toggleActions: "play none none reverse" },
  });

  if (copy) {
    timeline.fromTo(
      copy,
      { scale: 0.9, autoAlpha: 0, filter: "blur(14px)" },
      { scale: 1, autoAlpha: 1, filter: "blur(0px)", duration: 1.25, ease: "power3.out" },
      0
    );
  }
  if (date) {
    timeline.fromTo(
      date.children,
      { xPercent: 35, autoAlpha: 0 },
      { xPercent: 0, autoAlpha: 1, stagger: 0.1, duration: 1.1, ease: "power3.out" },
      0.18
    );
  }

  const spotlight = invitation.querySelector("[data-hero-spotlight]");
  if (spotlight) {
    gsap.to(spotlight, {
      scale: 1.3,
      opacity: 0.55,
      ease: "none",
      scrollTrigger: { trigger: invitation, start: "top bottom", end: "bottom top", scrub: true },
    });
  }

  const backdrop = invitation.querySelector("[data-hero-parallax]");
  if (backdrop) {
    gsap.to(backdrop, {
      yPercent: 9,
      scale: 1.14,
      ease: "none",
      scrollTrigger: { trigger: invitation, start: "top bottom", end: "bottom top", scrub: true },
    });
  }
};

export function initHero() {
  const hero = document.querySelector("#hero");
  if (!hero) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stopVideos = playVisibleVideos(hero, reduceMotion);

  if (reduceMotion) {
    hero.classList.add("is-reduced");
    return stopVideos;
  }

  const context = gsap.context(() => {
    initVerticalStory(hero);
    initInvitation(hero);
  }, hero);

  // The knock gate locks scrolling while the hero pin is measured, so recompute
  // the pinned trigger once scrolling is handed back.
  const onGateUnlocked = () => ScrollTrigger.refresh();
  window.addEventListener("site:gate-unlocked", onGateUnlocked);

  return () => {
    stopVideos();
    window.removeEventListener("site:gate-unlocked", onGateUnlocked);
    context.revert();
  };
}
