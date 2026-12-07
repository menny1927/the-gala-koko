#!/usr/bin/env node
/**
 * Ingest award photos from the shared Dropbox folder.
 *
 * The originals are full-res camera JPEGs (6-25 MB each, ~470 MB per couple,
 * ~5.5 GB in total) and the machine this runs on has far less free disk than
 * that, so nothing is ever staged in full:
 *
 *   download one couple's zip -> stream each entry out of it through
 *   ImageMagick -> write the web-sized copy -> delete the zip -> next couple
 *
 * Peak disk use is therefore one zip (~0.5 GB), not the whole library. The
 * full-resolution files stay in Dropbox; the award page links to them.
 *
 * Usage:
 *   node scripts/ingest-awards.mjs              # every couple
 *   node scripts/ingest-awards.mjs angela-kirill mary-daniel
 *   FORCE=1 node scripts/ingest-awards.mjs ...  # redo ones already done
 */

import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { awards } from "../src/data/awards.js";

/** Longest edge for gallery images. Big enough for a retina lightbox. */
const DISPLAY_EDGE = 2000;
const DISPLAY_QUALITY = 82;
/** The hero is shown full-bleed behind the curtains, so it gets more pixels. */
const HERO_EDGE = 2600;
const HERO_QUALITY = 80;

const ROOT = path.resolve(import.meta.dirname, "..");
/**
 * Fixed, not a mkdtemp: a 470 MB download is expensive enough that an
 * interrupted run should be able to pick the zip back up instead of refetching.
 */
const WORK = path.join(os.tmpdir(), "gala-award-ingest");
fs.mkdirSync(WORK, { recursive: true });

const only = process.argv.slice(2);
const force = process.env.FORCE === "1";

function human(bytes) {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 && unit > 0 ? 1 : 0)} ${units[unit]}`;
}

function freeBytes() {
  const out = execSync(`df -k ${JSON.stringify(ROOT)} | tail -1`).toString();
  return Number(out.trim().split(/\s+/)[3]) * 1024;
}

/** Entries inside the zip, in the order the photographer numbered them. */
function listZipPhotos(zipPath) {
  const listing = execFileSync("unzip", ["-Z1", zipPath], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });

  return listing
    .split("\n")
    .map((line) => line.trim())
    .filter((name) => /\.(jpe?g|png|webp)$/i.test(name))
    .filter((name) => !path.basename(name).startsWith("."))
    .filter((name) => !name.includes("__MACOSX"))
    .sort(new Intl.Collator("en", { numeric: true, sensitivity: "base" }).compare);
}

/**
 * Pull one entry out of the zip and resize it.
 *
 * The obvious version of this pipes `unzip -p` into `magick -`, but feeding a
 * 25 MB buffer to ImageMagick over stdin deadlocks: it blocks mid-read while
 * Node is still writing. Staging the entry as a real file costs one photo's
 * worth of disk and never hangs.
 */
function convertFromZip(zipPath, entry, outPath, edge, quality) {
  const staged = path.join(WORK, `staged${path.extname(entry) || ".jpg"}`);

  fs.rmSync(staged, { force: true });

  // -p writes the entry to stdout; redirect it to the staging file. `entry` is
  // passed through execFileSync (no shell), so spaces and @ in the
  // photographer's filenames are safe.
  const data = execFileSync("unzip", ["-p", zipPath, entry], {
    maxBuffer: 128 * 1024 * 1024,
  });
  fs.writeFileSync(staged, data);

  try {
    execFileSync("magick", [
      staged,
      "-auto-orient",
      "-resize", `${edge}x${edge}>`,
      "-strip",
      "-interlace", "Plane",
      "-sampling-factor", "4:2:0",
      "-quality", String(quality),
      outPath,
    ]);
  } finally {
    fs.rmSync(staged, { force: true });
  }
}

/** Mean luminance of a converted frame, 0 (black) to 1 (white). */
function meanLuma(file) {
  const out = execFileSync(
    "magick",
    [file, "-colorspace", "Gray", "-format", "%[fx:mean]", "info:"],
    { encoding: "utf8" },
  );

  const value = Number(out.trim());
  return Number.isFinite(value) ? value : 0;
}

/** Index of the brightest converted frame, for use as the hero. */
function brightestIndex(photoDir, pad) {
  const files = fs
    .readdirSync(photoDir)
    .filter((name) => name.endsWith(".jpg"))
    .sort();

  let best = 0;
  let bestLuma = -1;

  for (const name of files) {
    const luma = meanLuma(path.join(photoDir, name));

    if (luma > bestLuma) {
      bestLuma = luma;
      best = Number(name.slice(0, pad)) - 1;
    }
  }

  return best;
}

/**
 * Manifest of the couple's original files (src/data/originals/<slug>.json):
 * [{ name, url, bytes }], in the photographer's order. When present, photos
 * are fetched one by one instead of as a folder ZIP — gentler on the share
 * link's bandwidth, one photo of disk at a time, and the gallery order is
 * pinned to the manifest, which the full-res download relies on.
 */
function readManifest(slug) {
  const file = path.join(ROOT, "src", "data", "originals", `${slug}.json`);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
}

/**
 * Download one Dropbox file. Dropbox answers a throttled link with a normal
 * 200 HTML page ("Link Temporarily Disabled"), not an error status — so check
 * what actually arrived, and stop the whole run rather than keep hammering it.
 */
function fetchOriginal(url, dest) {
  const out = execFileSync(
    "curl",
    ["-sL", "--fail", "--max-time", "300", "-o", dest, "-w", "%{content_type}", `${url}&raw=1`],
    { encoding: "utf8" },
  );

  if (!/^image\//i.test(out.trim())) {
    const head = fs.readFileSync(dest, "utf8").slice(0, 4000);
    fs.rmSync(dest, { force: true });
    if (/Temporarily Disabled/i.test(head)) {
      throw new Error("Dropbox has temporarily disabled the shared link (bandwidth limit). Stopping — try again later.");
    }
    throw new Error(`expected an image, got ${out.trim() || "nothing"}`);
  }
}

function ingestFromManifest(award, manifest, photoDir) {
  const pad = Math.max(2, String(manifest.length).length);
  const staged = path.join(WORK, "staged.jpg");

  fs.rmSync(photoDir, { recursive: true, force: true });
  fs.mkdirSync(photoDir, { recursive: true });

  manifest.forEach((file, index) => {
    fetchOriginal(file.url, staged);
    execFileSync("magick", [
      staged, "-auto-orient", "-resize", `${DISPLAY_EDGE}x${DISPLAY_EDGE}>`, "-strip",
      "-interlace", "Plane", "-sampling-factor", "4:2:0", "-quality", String(DISPLAY_QUALITY),
      path.join(photoDir, `${String(index + 1).padStart(pad, "0")}.jpg`),
    ]);
    fs.rmSync(staged, { force: true });
    process.stdout.write(`\r  converting ${index + 1}/${manifest.length}`);
  });

  const heroIndex = brightestIndex(photoDir, pad);
  fetchOriginal(manifest[heroIndex].url, staged);
  execFileSync("magick", [
    staged, "-auto-orient", "-resize", `${HERO_EDGE}x${HERO_EDGE}>`, "-strip",
    "-interlace", "Plane", "-sampling-factor", "4:2:0", "-quality", String(HERO_QUALITY),
    path.join(ROOT, "public", "awards", award.slug, "hero.jpg"),
  ]);
  fs.rmSync(staged, { force: true });

  console.log(`\r  ✓ ${manifest.length} photos one by one, hero: photo ${heroIndex + 1}`);
}

function ingest(award) {
  const { slug, originalsUrl } = award;

  if (!originalsUrl) {
    console.log(`· ${slug}: no originalsUrl, skipped`);
    return;
  }

  const photoDir = path.join(ROOT, "public", "awards", slug, "photos");

  if (!force && fs.existsSync(photoDir) && fs.readdirSync(photoDir).length) {
    console.log(`· ${slug}: already ingested, skipped (FORCE=1 to redo)`);
    return;
  }

  const manifest = readManifest(slug);

  if (manifest?.length) {
    console.log(`\n→ ${slug} (from manifest, ${manifest.length} files)`);
    ingestFromManifest(award, manifest, photoDir);
    return;
  }

  const zipPath = path.join(WORK, `${slug}.zip`);
  const downloadUrl = originalsUrl.replace(/dl=0/, "dl=1");

  console.log(`\n→ ${slug}`);

  if (fs.existsSync(zipPath) && fs.statSync(zipPath).size > 0) {
    console.log(`  reusing zip already downloaded (${human(fs.statSync(zipPath).size)})`);
  } else {
    console.log(`  downloading… (free disk: ${human(freeBytes())})`);
    execFileSync("curl", ["-sL", "--fail", "--max-time", "1800", "-o", zipPath, downloadUrl], {
      stdio: ["ignore", "inherit", "inherit"],
    });
  }

  // A throttled link returns an HTML page with status 200; curl --fail won't
  // catch that, so check for the ZIP signature before trusting the file.
  const signature = Buffer.alloc(4);
  const fd = fs.openSync(zipPath, "r");
  fs.readSync(fd, signature, 0, 4, 0);
  fs.closeSync(fd);

  if (signature.toString("binary") !== "PK\x03\x04") {
    const head = fs.readFileSync(zipPath, "utf8").slice(0, 4000);
    fs.rmSync(zipPath, { force: true });
    throw new Error(
      /Temporarily Disabled/i.test(head)
        ? "Dropbox has temporarily disabled the shared link (bandwidth limit). Stopping — try again later."
        : "Dropbox did not return a ZIP archive",
    );
  }

  const zipSize = fs.statSync(zipPath).size;
  const entries = listZipPhotos(zipPath);
  console.log(`  ${human(zipSize)} zip, ${entries.length} photos`);

  fs.rmSync(photoDir, { recursive: true, force: true });
  fs.mkdirSync(photoDir, { recursive: true });

  const pad = Math.max(2, String(entries.length).length);
  let written = 0;

  entries.forEach((entry, index) => {
    const name = `${String(index + 1).padStart(pad, "0")}.jpg`;
    convertFromZip(zipPath, entry, path.join(photoDir, name), DISPLAY_EDGE, DISPLAY_QUALITY);
    written += 1;
    process.stdout.write(`\r  converting ${written}/${entries.length}`);
  });

  // The hero is shown full-bleed behind the curtains, so it needs a lit frame.
  // Shows open on a near-black stage, so the first photo is usually the worst
  // possible choice — pick the brightest frame instead. Set `heroImage` in
  // awards.js to override this per couple.
  if (entries.length) {
    const heroIndex = brightestIndex(photoDir, pad);

    convertFromZip(
      zipPath,
      entries[heroIndex],
      path.join(ROOT, "public", "awards", slug, "hero.jpg"),
      HERO_EDGE,
      HERO_QUALITY,
    );

    console.log(`\r  hero: photo ${heroIndex + 1} of ${entries.length}`);
  }

  fs.rmSync(zipPath, { force: true });

  const total = fs
    .readdirSync(photoDir)
    .reduce((sum, name) => sum + fs.statSync(path.join(photoDir, name)).size, 0);

  console.log(
    `\r  ✓ ${written} photos, ${human(total)} on disk ` +
      `(was ${human(zipSize)} — ${Math.round((1 - total / zipSize) * 100)}% smaller)`,
  );
}

const queue = only.length
  ? awards.filter((award) => only.includes(award.slug))
  : awards;

if (!queue.length) {
  console.error("No matching awards. Known slugs:", awards.map((a) => a.slug).join(", "));
  process.exit(1);
}

try {
  for (const award of queue) {
    try {
      ingest(award);
    } catch (error) {
      const message = String(error.message || error).split("\n")[0];
      console.log(`\n✗ ${award.slug}: ${message}`);
      if (/temporarily disabled/i.test(message)) process.exit(2);
    }
  }
  console.log(`\nDone. ${queue.length} award(s) processed.`);
} finally {
  // Leave WORK itself in place; each couple's zip is removed as it completes.
  fs.rmSync(path.join(WORK, "staged.jpg"), { force: true });
  fs.rmSync(path.join(WORK, "staged.JPG"), { force: true });
}
