/**
 * Dropbox share links open a preview page by default. Two query flags change
 * what the same link serves, while keeping the `rlkey` that authorises it:
 *
 *   dl=1   download — a file as-is, a folder as a ZIP built on the fly
 *   raw=1  the file inline, with range support, so a <video> can stream it
 */
export function dropboxLink(url, mode) {
  const link = new URL(url);

  link.searchParams.delete("dl");
  link.searchParams.delete("raw");
  link.searchParams.delete("st");
  link.searchParams.set(mode, "1");

  return link.toString();
}

/**
 * The same file, addressed on Dropbox's content host.
 *
 * A page can't fetch() a www.dropbox.com link: it answers with a redirect that
 * carries no CORS headers, so the browser blocks it before the file arrives.
 * dl.dropboxusercontent.com serves the bytes directly with
 * `Access-Control-Allow-Origin: *`, which is what lets the award page pull
 * full-resolution photos into a ZIP in the browser.
 */
export function dropboxDirect(url) {
  const link = new URL(url);

  link.hostname = "dl.dropboxusercontent.com";
  link.searchParams.delete("dl");
  link.searchParams.delete("raw");
  link.searchParams.delete("st");

  return link.toString();
}
