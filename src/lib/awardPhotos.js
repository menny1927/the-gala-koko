/**
 * Build-time photo discovery for award pages.
 *
 * Photos live in public/awards/<slug>/photos/ so they are served as-is (the
 * client-side ZIP download refetches them same-origin). The folder is read at
 * build time, which means adding a couple's gallery is a file copy — no code
 * change — while the generated page stays fully static.
 */

import fs from "node:fs";
import path from "node:path";

const PHOTO_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function readAwardPhotos(slug) {
  const dir = path.join(process.cwd(), "public", "awards", slug, "photos");

  let entries;

  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  return entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .filter((name) => PHOTO_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort(collator.compare)
    .map((name) => `/awards/${slug}/photos/${name}`);
}

export function readAwardHeroImage(slug) {
  const dir = path.join(process.cwd(), "public", "awards", slug);

  for (const name of ["hero.jpg", "hero.jpeg", "hero.png", "hero.webp"]) {
    if (fs.existsSync(path.join(dir, name))) {
      return `/awards/${slug}/${name}`;
    }
  }

  return "";
}

/** Short muted clip cut from the film for the hero (scripts/make-hero-loops.mjs). */
export function readAwardHeroLoop(slug) {
  const file = path.join(process.cwd(), "public", "awards", slug, "hero-loop.mp4");

  return fs.existsSync(file) ? `/awards/${slug}/hero-loop.mp4` : "";
}

/**
 * The couple's original camera files, [{ name, url, bytes }] in the
 * photographer's order — see src/data/originals/. Empty when not harvested.
 *
 * @returns {{ name: string, url: string, bytes: number }[]}
 */
export function readAwardOriginals(slug) {
  const file = path.join(process.cwd(), "src", "data", "originals", `${slug}.json`);

  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
}
