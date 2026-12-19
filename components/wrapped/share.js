import { SITE_URL } from '@/lib/canonical';

export const WRAPPED_SHARE_URL = `${SITE_URL}/wrapped`;
export const WRAPPED_SHARE_TITLE = 'Campus+ Wrapped — The First Chapter';

// Always share the canonical page, so messaging apps can fetch its social preview.
// A blocked clipboard falls back to displaying the link for manual copying.
export async function shareWrappedLink(browser) {
  if (typeof browser.share === 'function') {
    try {
      await browser.share({ title: WRAPPED_SHARE_TITLE, url: WRAPPED_SHARE_URL });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    if (typeof browser.clipboard?.writeText !== 'function') return 'manual';
    await browser.clipboard.writeText(WRAPPED_SHARE_URL);
    return 'copied';
  } catch {
    return 'manual';
  }
}
