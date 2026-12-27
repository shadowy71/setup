/**
 * A parser-executed (pre-hydration) script that hard-navigates documents whose
 * URL path starts with doubled slashes.
 *
 * A proxied preview host can serve the app under a doubled-slash path (for
 * example `https://host//pass-preview`). The server normalizes the path, so
 * the page renders — but the browser's document URL keeps the double slash,
 * and the router's history sync then resolves to a foreign origin
 * (`https://pass-preview/`), crashing with a SecurityError before the app is
 * interactive. Replacing the URL before hydration keeps the document on the
 * app's own origin. A no-op for every normal URL.
 */
export const DOUBLE_SLASH_NORMALIZE_SCRIPT = `(function () {
  var p = window.location.pathname;
  if (p.length > 1 && p.charAt(1) === '/') {
    while (p.length > 1 && p.charAt(1) === '/') p = p.slice(1);
    window.location.replace(p + window.location.search + window.location.hash);
  }
})();`;
