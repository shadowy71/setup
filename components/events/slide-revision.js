/**
 * Build fingerprint for the slide-to-confirm chunk.
 *
 * Turbopack dev chunk names are stable across content changes, so a caching
 * layer keyed on URL (the browser or the preview proxy) can keep serving a
 * stale copy of this chunk even though the HTML is fresh. Importing this file
 * changes the module graph, which gives the chunk a new name and busts any
 * URL-keyed cache. Bump the number after changing the slide component.
 */
export const SLIDE_REVISION = 3;
