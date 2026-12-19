import { THEME_PALETTES } from '@/lib/theme';
// Raster exports use the same fixed dark-theme colors as the browser chrome.
const { background, section, accent, text } = THEME_PALETTES.dark;
export const wrappedPalette = {
  background, middle: section, deep: background, socialEnd: section,
  white: text, ice: accent, title: text, accent,
  pale: text, subtitle: accent, copy: text, muted: text,
};
