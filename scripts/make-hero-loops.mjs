#!/usr/bin/env node
/**
 * Cut a short, silent hero loop from each award film.
 *
 * The films are 500-700 MB (~20 Mbps). Autoplaying one behind the curtains for
 * every visitor would stream tens of MB per visit from the Dropbox share link
 * and trip its bandwidth cap. Instead this cuts a few seconds, re-encoded small,
 * and hosts it with the site as public/awards/<slug>/hero-loop.mp4.
 *
 * ffmpeg seeks into the remote file with HTTP range requests, so only the
 * sampled frames and the clip itself are downloaded — never the whole film.
 *
 * Usage:
 *   node scripts/make-hero-loops.mjs                 # every award with a film
 *   node scripts/make-hero-loops.mjs angela-kirill
 *   FORCE=1 node scripts/make-hero-loops.mjs ...      # redo existing loops
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { awards } from "../src/data/awards.js";
import { parseVideoUrl } from "../src/lib/video.js";

const CLIP_SECONDS = 8;
const CLIP_WIDTH = 1280;
/** Higher is smaller. The loop sits under a dark gradient, so it can be soft. */
const CLIP_CRF = 28;
/** Where in the film to look for the clip, as fractions of its length. */
const SAMPLE_POINTS = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8];

const ROOT = path.resolve(import.meta.dirname, "..");
const only = process.argv.slice(2);
const force = process.env.FORCE === "1";

function duration(url) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", url],
    { encoding: "utf8" },
  );
  return Number(out.trim());
}

/** Mean luminance (0-1) of the single frame at `seconds`. */
function frameLuma(url, seconds) {
  const gray = execFileSync(
    "ffmpeg",
    [
      "-v", "error",
      "-ss", seconds.toFixed(2),
      "-i", url,
      "-frames:v", "1",
      "-vf", "scale=160:-2,format=gray",
      "-f", "rawvideo",
      "-",
    ],
    { maxBuffer: 8 * 1024 * 1024 },
  );

  let sum = 0;
  for (const value of gray) sum += value;
  return gray.length ? sum / gray.length / 255 : 0;
}

function makeLoop(award) {
  const video = parseVideoUrl(award.videoUrl);
  const out = path.join(ROOT, "public", "awards", award.slug, "hero-loop.mp4");

  if (!video) {
    console.log(`· ${award.slug}: no film link, skipped`);
    return;
  }

  if (!force && fs.existsSync(out)) {
    console.log(`· ${award.slug}: loop exists, skipped (FORCE=1 to redo)`);
    return;
  }

  // Drive's preview pages can't be read by ffmpeg; only direct files can.
  if (video.kind !== "file") {
    console.log(`· ${award.slug}: film is on Drive, the hero uses Drive's preview instead`);
    return;
  }

  const url = video.streamUrl;
  const length = duration(url);

  // Like the photos, the opening is usually a near-black stage. Sample a few
  // points and start the clip at the brightest one.
  let best = { at: length * 0.44, luma: -1 };

  for (const fraction of SAMPLE_POINTS) {
    const at = length * fraction;
    const luma = frameLuma(url, at);
    if (luma > best.luma) best = { at, luma };
  }

  const start = Math.max(0, Math.min(best.at, length - CLIP_SECONDS - 1));

  fs.mkdirSync(path.dirname(out), { recursive: true });

  execFileSync("ffmpeg", [
    "-v", "error",
    "-y",
    "-ss", start.toFixed(2),
    "-i", url,
    "-t", String(CLIP_SECONDS),
    "-an",
    "-vf", `scale=${CLIP_WIDTH}:-2,fps=30`,
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", String(CLIP_CRF),
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    out,
  ]);

  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(
    `✓ ${award.slug}: ${CLIP_SECONDS}s from ${start.toFixed(0)}s of ${length.toFixed(0)}s ` +
      `(luma ${best.luma.toFixed(2)}), ${kb} KB`,
  );
}

const queue = only.length ? awards.filter((a) => only.includes(a.slug)) : awards;

if (!queue.length) {
  console.error("No matching awards. Known slugs:", awards.map((a) => a.slug).join(", "));
  process.exit(1);
}

for (const award of queue) {
  try {
    makeLoop(award);
  } catch (error) {
    console.log(`✗ ${award.slug}: ${String(error.message || error).split("\n")[0]}`);
  }
}
