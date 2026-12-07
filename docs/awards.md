# Award pages

Private, per-couple media pages for the gala. One page per couple at
`/award/<couple-slug>` — e.g. `/award/angela-kirill`.

The layout is the Fabulous Cup award template (curtain hero → photo gallery with
ZIP download → film → lightbox), rebuilt on The Gala brand kit: ink `#070706`,
gold `#ffbc54`, cream `#f5efe4`, Didot display, Avenir Next body.

## The 12 gala pages

| Page | Dropbox folder |
|---|---|
| `/award/angela-kirill` | Angela - Kirill |
| `/award/linda-carlos-kamil` | Linda - Carlos - Kamil |
| `/award/mary-daniel` | Mary - Daniel |
| `/award/sabrina-fabrizio-magda` | Sabrina - Fabrizio - Magda |
| `/award/sophia-victor` | Sophia - Victor |
| `/award/tinatai-bob` | Tinatai - Bob |
| `/award/titan-matthew` | Titan Matthew |
| `/award/titan-maurizio` | Titan Maurizio |
| `/award/titan-victor` | Titan Victor |
| `/award/vera-victor-denis` | Vera - Victor - Denis |
| `/award/winnie-yury` | Winnie - Yury |
| `/award/yumi-nikita` | Yumi - Nikita |

`/award` lists them all for sending links out.

## How the media is hosted

The source library is about 13 GB — roughly 5.5 GB of full-resolution JPEGs
(6–25 MB each) and 7 GB of video (530–715 MB per film). None of that can live in
this repo, so it is split three ways:

| | Where it lives | Why |
|---|---|---|
| Gallery photos | `public/awards/<slug>/photos/` — 2000px, ~150 KB each | Fast to browse, small enough for the in-browser ZIP |
| Full-res originals | Stay in Dropbox; every download on the page fetches them from there | 5.5 GB is not deployable, and guests get the real camera files |
| Films | Stay in Dropbox; the page streams them | A 530 MB MP4 is not a static asset |
| Hero loops | `public/awards/<slug>/hero-loop.mp4` — 8 s, ~700 KB | Plays for every visitor, so it must not touch Dropbox |

## Photos: running the ingest

[`scripts/ingest-awards.mjs`](../scripts/ingest-awards.mjs) pulls each couple's
`PHOTOS_…` folder from Dropbox, writes web-sized copies into
`public/awards/<slug>/photos/`, and picks a hero.

```bash
node scripts/ingest-awards.mjs                    # every couple that has none yet
node scripts/ingest-awards.mjs angela-kirill      # just one
FORCE=1 node scripts/ingest-awards.mjs            # redo everything
```

When a couple has a manifest it downloads their photos **one at a time** and
converts each before fetching the next (one photo of disk). Without one it falls
back to the folder ZIP, one couple at a time (peak ~1 GB). Either way, if Dropbox
answers with its "Link Temporarily Disabled" page the script stops at once
rather than keep pulling.

Two things worth knowing:

- **The hero is the brightest frame, not the first.** Shows open on a near-black
  stage, so photo 1 is usually a silhouette — a poor full-bleed background. The
  script scores every converted frame by mean luminance and promotes the
  brightest. To override, set `heroImage` for that couple in `awards.js`.
- **Ordering follows the photographer's numbering** (`…-1.JPG`, `…-2.JPG`, …),
  sorted naturally, and is renumbered to `01.jpg`, `02.jpg`, … on disk.

## Films

Each couple's `videoUrl` in [`src/data/awards.js`](../src/data/awards.js) is the
Dropbox share link to their MP4. The page rewrites it as needed:

- **Player** — `raw=1`, which makes Dropbox serve the file itself with range
  support, so a native `<video>` can start immediately and seek. The MP4s are
  faststart (index at the front), which is what makes that instant.
- **Download full film** — `dl=1`, which saves the file instead of opening
  Dropbox's preview page.

The player is `preload="none"` with the hero photo as its poster: nothing is
fetched until a guest presses play.

A Google Drive share link works in `videoUrl` too (it plays in Drive's preview
iframe instead), as does any direct `https://…/file.mp4`, e.g. Vercel Blob.

### The bandwidth cap — read this before sharing widely

**This has already happened once.** During the photo ingest (about 7 GB of
folder ZIPs in 90 minutes, plus size requests on all 12 ZIPs at once) Dropbox
answered with **"Link Temporarily Disabled"**. It lifted by itself within about
15 minutes, but while it lasts, every film, photo and download on every award
page — and the share link itself, for anyone it was sent to — stops working.

Dropbox caps the daily bandwidth of share links, with the size of the cap set by
the plan of the account that shared them. The films are about 20 Mbps — a full
watch is ~550 MB — and if the cap is exceeded Dropbox **temporarily disables the
links**, which takes every film offline at once.

The pages are built to spend as little of it as possible (nothing loads until
play; the hero never touches Dropbox — see below), but a dozen families each
watching a few times on the first day is real traffic. If films start failing
to load, move them to Google Drive or Vercel Blob and change `videoUrl` — that
is the only edit needed.

### Hero loops

The original design plays the film behind the curtains. Streaming the real file
there would autoplay ~20 Mbps to every visitor from the capped Dropbox link, so
[`scripts/make-hero-loops.mjs`](../scripts/make-hero-loops.mjs) cuts an 8-second
silent 720p clip from each film instead, hosted with the site.

```bash
node scripts/make-hero-loops.mjs                  # every film without a loop
node scripts/make-hero-loops.mjs angela-kirill
FORCE=1 node scripts/make-hero-loops.mjs          # redo all
```

ffmpeg seeks into the Dropbox file with range requests, so it downloads only the
frames it samples and the clip itself, never the whole film. Like the photo hero,
it avoids the dark opening: it samples six points across the film and starts the
clip at the brightest. The loop pauses whenever the hero is off-screen, and does
not autoplay for visitors who have reduced motion turned on.

## Adding a couple later

1. Add an entry in [`src/data/awards.js`](../src/data/awards.js) with `slug`,
   `title`, and `originalsUrl` (their Dropbox photo folder link).
2. Run `node scripts/ingest-awards.mjs <slug>`.
3. Paste the film's Dropbox link into `videoUrl`.
4. Run `node scripts/make-hero-loops.mjs <slug>`.

## Access

The pages are open: anyone with a couple's link can view it, no password. They
are marked `noindex, nofollow`, so search engines won't list them, but the links
are not secret — anyone a link is forwarded to can open it.

## Photo downloads

**Every download is the photographer's full-resolution file** (7952 × 5304,
6–35 MB each). The 2000px copies in the repo are only for browsing.

| Guest does | What happens |
|---|---|
| Ticks one photo → Download selected | That JPEG is saved directly, under the photographer's file name |
| Ticks several → Download selected | The originals are fetched one by one and zipped in the browser (`<slug>-photos.zip`) |
| Download all, or ticks every photo | Dropbox's own folder ZIP — built by Dropbox, saved as an attachment, nothing held in the tab |
| Selection too big to bundle (over 250 MB on phones, 800 MB on desktop) | Falls back to the full folder ZIP, with a message saying so |
| Dropbox unreachable (e.g. throttled) | Zips the web copies instead and tells the guest to try again later for the originals |

Buttons show the size up front, e.g. **Download selected (3 · 51 MB)** and
**Download all (30 · 470 MB)**.

### Why the photos come from `dl.dropboxusercontent.com`

A web page can't `fetch()` a `www.dropbox.com` link: Dropbox answers with a
redirect that carries no CORS headers, so the browser blocks it.
`dl.dropboxusercontent.com` serves the same file directly with
`Access-Control-Allow-Origin: *`. [`dropboxDirect()`](../src/lib/dropbox.js)
rewrites the host at build time.

### The originals manifests

Each Dropbox file has its own link token, so the page needs a list of them:
[`src/data/originals/<slug>.json`](../src/data/originals/) —
`[{ name, url, bytes }]` in the photographer's order. **Gallery photo N is
original N**: the photo ingest reads this same list, and the page refuses to
offer full-res selection (falling back to web copies, with a build warning) if
the counts ever differ. Spot-checked by pixel comparison on three couples.

There's no Dropbox API key, so the manifests were collected from the shared
folder pages in a browser. For a new couple, open their `PHOTOS_…` folder,
switch Dropbox to **List** view, scroll to the bottom so every row loads, and
collect each file link's token and name (photos 17+ only load on a real scroll).

## Curtains

The velvet is drawn in CSS (`.award__curtain--left` / `--right` in
[`src/styles/award.css`](../src/styles/award.css)) so the pages carry no external
art. To use real curtain panels instead, set a `background-image` on those two
rules — each panel covers half the hero and slides outward.

## Domain

Currently built as part of this site, so the pages live at `<site>/award/<slug>`.
For `https://gala.fabulouscup.com/award/<slug>`, point that subdomain at this
Vercel project (Project → Settings → Domains) — the paths already match, so
nothing in the code changes.
