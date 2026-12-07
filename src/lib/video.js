import { dropboxLink } from "./dropbox.js";

/**
 * Film links for award pages.
 *
 * `videoUrl` in awards.js takes whatever link the film lives at, and this turns
 * it into what the page needs. Two kinds come back:
 *
 *   - "drive": a Google Drive share link, played in Drive's own preview iframe.
 *   - "file":  anything that serves the MP4 itself — a Dropbox share link, or a
 *              direct URL (e.g. Vercel Blob) — played in a native <video>.
 */

/**
 * @typedef {{ kind: "drive", shareUrl: string, previewUrl: string,
 *             autoplayUrl: string, downloadUrl: string }} DriveVideo
 * @typedef {{ kind: "file", streamUrl: string, downloadUrl: string }} FileVideo
 */

const DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com"]);
const DROPBOX_HOSTS = new Set(["dropbox.com", "dl.dropboxusercontent.com"]);
const VIDEO_PATH = /\.(mp4|m4v|mov|webm)$/i;

/** @returns {DriveVideo | null} */
function parseDrive(parsed) {
  const fromPath = parsed.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
  const fileId = fromPath ? fromPath[1] : parsed.searchParams.get("id") || "";

  if (!/^[A-Za-z0-9_-]{10,}$/.test(fileId)) return null;

  const id = encodeURIComponent(fileId);
  const base = `https://drive.google.com/file/d/${id}`;

  return {
    kind: "drive",
    shareUrl: `${base}/view?usp=sharing`,
    previewUrl: `${base}/preview`,
    autoplayUrl: `${base}/preview?autoplay=1`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
  };
}

/**
 * Dropbox links are rewritten to stream (`raw=1`) and download (`dl=1`).
 *
 * @returns {FileVideo | null}
 */
function parseDropbox(parsed) {
  if (!VIDEO_PATH.test(decodeURIComponent(parsed.pathname))) return null;

  return {
    kind: "file",
    streamUrl: dropboxLink(parsed, "raw"),
    downloadUrl: dropboxLink(parsed, "dl"),
  };
}

/** @returns {DriveVideo | FileVideo | null} */
export function parseVideoUrl(url) {
  const raw = String(url || "").trim();

  if (!raw) return null;

  let parsed;

  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

  if (DRIVE_HOSTS.has(host)) return parseDrive(parsed);
  if (DROPBOX_HOSTS.has(host)) return parseDropbox(parsed);

  // Any other https URL that points straight at a video file.
  if (VIDEO_PATH.test(parsed.pathname)) {
    return { kind: "file", streamUrl: parsed.toString(), downloadUrl: parsed.toString() };
  }

  return null;
}
