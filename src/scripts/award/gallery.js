/**
 * Photo selection, downloads, and the mobile "show more" batching.
 *
 * Downloads are the photographer's full-resolution originals, served from
 * Dropbox. The whole set uses Dropbox's own folder ZIP; a selection is fetched
 * file by file and zipped in the browser with JSZip (loaded from a CDN only on
 * demand). If the originals can't be reached, the 2000px gallery copies are
 * zipped instead so the guest still gets their photos.
 */

const JSZIP_URL = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";

const MOBILE_QUERY = "(max-width: 767px)";
const INITIAL_MOBILE_PHOTOS = 6;
const MOBILE_BATCH = 6;

function loadJsZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);

  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${JSZIP_URL}"]`);

    if (existing) {
      existing.addEventListener("load", () => resolve(window.JSZip), { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = JSZIP_URL;
    script.async = true;
    script.onload = () => (window.JSZip ? resolve(window.JSZip) : reject(new Error("JSZip missing")));
    script.onerror = () => reject(new Error("JSZip failed to load"));
    document.head.appendChild(script);
  });
}

function extensionOf(src) {
  const match = String(src).split("?")[0].match(/\.([a-z0-9]+)$/i);

  return match ? match[1].toLowerCase() : "jpg";
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function downloadIndividually(entries, status) {
  for (const [index, entry] of entries.entries()) {
    status.textContent = `Saving photo ${index + 1} of ${entries.length}…`;

    const response = await fetch(entry.src);

    if (!response.ok) continue;

    saveBlob(await response.blob(), entry.filename);
    await new Promise((resolve) => window.setTimeout(resolve, 350));
  }

  status.textContent = `Saved ${entries.length} photos.`;
}

/**
 * Above this many bytes, bundling originals into one ZIP inside the tab risks
 * running out of memory (the files and the ZIP are both held at once). Phones
 * get a much lower ceiling than desktops.
 */
const BUNDLE_LIMIT_BYTES =
  (window.matchMedia?.("(pointer: coarse)").matches ? 250 : 800) * 1024 * 1024;

function formatSize(bytes) {
  const mb = bytes / 1048576;
  return mb >= 1000 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.max(1, Math.round(mb))} MB`;
}

/**
 * Fetch one camera original. A throttled Dropbox link answers with a normal
 * HTML page rather than an error status, so check what actually came back.
 */
async function fetchOriginal(original) {
  const response = await fetch(original.url);
  const type = response.headers.get("content-type") || "";

  if (!response.ok || !type.startsWith("image/")) {
    throw new Error("original unavailable");
  }

  return response.blob();
}

export function initAwardGallery(root) {
  const gallery = root.querySelector("[data-award-gallery]");

  if (!gallery) return;

  const checkboxes = Array.from(
    gallery.querySelectorAll("[data-award-photo-select]"),
  );

  if (!checkboxes.length) return;

  const selectAll = gallery.querySelector("[data-award-select-all]");
  const selectedButton = gallery.querySelector('[data-award-download="selected"]');
  const selectedLabel = gallery.querySelector("[data-award-selected-label]");
  const allButton = gallery.querySelector('[data-award-download="all"]');
  const count = gallery.querySelector("[data-award-count]");
  const status = gallery.querySelector("[data-award-status]");
  const total = checkboxes.length;

  const slug = gallery.dataset.awardSlug || "the-gala";
  const pad = Number(gallery.dataset.awardPad) || 2;
  const allUrl = gallery.dataset.awardAllUrl || "";
  const allBytes = Number(gallery.dataset.awardAllBytes) || 0;

  const say = (text) => {
    if (status) status.textContent = text;
  };

  function filenameFor(index, src) {
    return `${slug}-${String(index + 1).padStart(pad, "0")}.${extensionOf(src)}`;
  }

  const allEntries = checkboxes.map((checkbox, index) => ({
    src: checkbox.value,
    filename: filenameFor(index, checkbox.value),
    original: checkbox.dataset.originalUrl
      ? {
          url: checkbox.dataset.originalUrl,
          name: checkbox.dataset.originalName || filenameFor(index, checkbox.value),
          bytes: Number(checkbox.dataset.originalBytes) || 0,
        }
      : null,
  }));

  // Full resolution everywhere, or not at all — never a mix inside one ZIP.
  const fullRes = allEntries.every((entry) => entry.original);
  const bytesOf = (entries) => entries.reduce((sum, entry) => sum + entry.original.bytes, 0);
  const selectedEntries = () => allEntries.filter((_, index) => checkboxes[index].checked);

  function updateSelection() {
    const chosen = selectedEntries();
    const selected = chosen.length;

    if (count) count.textContent = `${selected} of ${total} selected`;
    if (selectedButton) selectedButton.disabled = selected < 1;

    if (selectedLabel) {
      selectedLabel.textContent =
        fullRes && selected
          ? `Download selected (${selected} · ${formatSize(bytesOf(chosen))})`
          : "Download selected";
    }

    if (selectAll) {
      selectAll.checked = selected === total;
      selectAll.indeterminate = selected > 0 && selected < total;
    }
  }

  checkboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      say("");
      updateSelection();
    });
  });

  if (selectAll) {
    selectAll.addEventListener("change", () => {
      checkboxes.forEach((checkbox) => {
        checkbox.checked = selectAll.checked;
      });
      say("");
      updateSelection();
    });
  }

  /**
   * The whole set comes from Dropbox's own folder ZIP: it builds the archive
   * and serves it as an attachment, so the browser saves it and the page stays
   * where it is — no gigabyte held in the tab.
   */
  function downloadEverything(reason = "") {
    say(`${reason}Your full-resolution download (${formatSize(allBytes)} ZIP) is starting…`);
    window.location.href = allUrl;
  }

  /** Selected originals: one photo saves as itself, several as one ZIP. */
  async function bundleOriginals(entries) {
    const totalBytes = bytesOf(entries);
    let done = 0;

    const progress = (index) =>
      say(
        `Downloading photo ${index + 1} of ${entries.length} · ` +
          `${formatSize(done)} of ${formatSize(totalBytes)}…`,
      );

    if (entries.length === 1) {
      progress(0);
      const [entry] = entries;
      saveBlob(await fetchOriginal(entry.original), entry.original.name);
      say(`Downloaded ${entry.original.name} (${formatSize(totalBytes)}).`);
      return;
    }

    const JSZip = await loadJsZip();
    const zip = new JSZip();

    for (const [index, entry] of entries.entries()) {
      progress(index);
      const blob = await fetchOriginal(entry.original);
      done += entry.original.bytes;
      // The photographer's file names keep their credit; JPEGs are already
      // compressed, so STORE keeps the ZIP quick to build.
      zip.file(entry.original.name, blob, { compression: "STORE" });
    }

    say("Building your ZIP…");
    saveBlob(await zip.generateAsync({ type: "blob" }), `${slug}-photos.zip`);
    say(`Downloaded ${entries.length} full-resolution photos (${formatSize(totalBytes)}).`);
  }

  /** The 2000px gallery copies — the fallback when originals can't be reached. */
  async function bundleWebCopies(entries, note = "") {
    try {
      const JSZip = await loadJsZip();
      const zip = new JSZip();

      for (const [index, entry] of entries.entries()) {
        say(`Adding photo ${index + 1} of ${entries.length}…`);
        const response = await fetch(entry.src);
        if (!response.ok) continue;
        zip.file(entry.filename, await response.blob(), { compression: "STORE" });
      }

      say("Building your ZIP…");
      saveBlob(await zip.generateAsync({ type: "blob" }), `${slug}-photos.zip`);
      say(`Downloaded ${entries.length} ${entries.length === 1 ? "photo" : "photos"}.${note}`);
    } catch {
      say("ZIP unavailable — saving the photos one by one…");
      await downloadIndividually(entries, status);
    }
  }

  let busy = false;

  async function download(mode) {
    if (busy) return;

    const entries = mode === "all" ? allEntries : selectedEntries();

    if (!entries.length) {
      say("Select at least one photo first.");
      return;
    }

    if (fullRes && allUrl && entries.length === total) {
      downloadEverything();
      return;
    }

    if (fullRes && allUrl && bytesOf(entries) > BUNDLE_LIMIT_BYTES) {
      downloadEverything(
        `That selection is ${formatSize(bytesOf(entries))} — more than a browser can bundle safely, so you'll get the complete set. `,
      );
      return;
    }

    busy = true;
    if (selectedButton) selectedButton.disabled = true;
    if (allButton) allButton.disabled = true;
    say("Preparing your download…");

    try {
      if (fullRes) {
        try {
          await bundleOriginals(entries);
        } catch {
          await bundleWebCopies(
            entries,
            " The full-resolution files couldn't be reached just now, so these are the web-quality copies — try again later for the originals.",
          );
        }
      } else {
        await bundleWebCopies(entries);
      }
    } catch {
      say("The download could not be completed. Please try again.");
    } finally {
      busy = false;
      if (allButton) allButton.disabled = false;
      updateSelection();
    }
  }

  selectedButton?.addEventListener("click", () => download("selected"));
  allButton?.addEventListener("click", () => download("all"));

  updateSelection();
  initShowMore(gallery);
}

/** On phones the grid starts short and grows in batches. */
function initShowMore(gallery) {
  if (!window.matchMedia(MOBILE_QUERY).matches) return;

  const items = Array.from(gallery.querySelectorAll(".award__photo"));
  const wrap = gallery.querySelector("[data-award-show-more-wrap]");
  const button = gallery.querySelector("[data-award-show-more]");
  const label = button?.querySelector("span");

  if (!wrap || !button || !label || items.length <= INITIAL_MOBILE_PHOTOS) return;

  items.forEach((item, index) => {
    if (index >= INITIAL_MOBILE_PHOTOS) item.classList.add("is-hidden");
  });

  wrap.classList.add("is-active");

  function update() {
    const hidden = items.filter((item) => item.classList.contains("is-hidden"));

    if (!hidden.length) {
      wrap.classList.remove("is-active");
      return;
    }

    const next = Math.min(MOBILE_BATCH, hidden.length);
    label.textContent = `Show ${next} more ${next === 1 ? "photo" : "photos"}`;
  }

  button.addEventListener("click", () => {
    items
      .filter((item) => item.classList.contains("is-hidden"))
      .slice(0, MOBILE_BATCH)
      .forEach((item) => item.classList.remove("is-hidden"));

    update();
  });

  update();
}
