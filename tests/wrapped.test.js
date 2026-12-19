import { describe, expect, it, vi } from 'vitest';
import { wrappedData, chapters, groupedReferrers } from '@/lib/wrapped/data';
import { shareWrappedLink, WRAPPED_SHARE_URL, WRAPPED_SHARE_TITLE } from '@/components/wrapped/share';
import { isPublicPath } from '../proxy';
import { isKnownRoute } from '@/lib/auth/proxy-routes';

describe('Campus+ Wrapped data and routing', () => {
  it('keeps the signup cohort complete and December partial', () => {
    expect(wrappedData.signup.months.map((m) => m.value)).toEqual([54, 161, 27]);
    expect(wrappedData.signup.months.reduce((sum, m) => sum + m.value, 0)).toBe(wrappedData.signup.total.value);
    expect(wrappedData.signup.total.period).toContain('partial');
    expect(wrappedData.signup.total.source).toContain('Asia/Kolkata');
  });
  it('keeps the screenshot and separate extract clearly distinct', () => {
    expect(wrappedData.traffic.visitors.value).toBe(2726);
    expect(wrappedData.traffic.views.value).toBe(8718);
    expect(wrappedData.traffic.bounce.value).toBe(47);
    expect(wrappedData.screenshotRoutes.map((r) => r.value)).toEqual([826, 554, 313, 447, 352, 182, 182]);
    expect(wrappedData.timetableExport[0].visitors.value).toBe(624);
    expect(wrappedData.timetableExport[0].views.value).toBe(985);
    expect(wrappedData.timetableExport.slice(1).map((entry) => entry.label)).toEqual([...Array.from({ length: 18 }, (_, i) => `Division ${String.fromCharCode(65 + i)}`), 'FA-II']);
    expect(wrappedData.timetableExport.find((entry) => entry.label === 'Division O').visitors.value).toBe(523);
    expect(wrappedData.timetableExport.find((entry) => entry.label === 'Division P').visitors.value).toBe(287);
    expect(wrappedData.timetableExport.find((entry) => entry.label === 'Division I').share.value).toBe('<0.5');
    expect(wrappedData.routeExport.find((r) => r.label === 'Events').views.value).toBe(210);
    expect(wrappedData.routeExport[0].visitors.period).toContain('not supplied');
    expect(wrappedData.referrers.map((r) => r.value)).toEqual([140, 71, 60, 59, 51, 38, 7]);
    expect(groupedReferrers.map(({ label, value }) => [label, value])).toEqual([['Google Accounts', 140], ['Reddit', 109], ['Instagram', 67], ['Android Quick Search', 59], ['Google Search', 51]]);
    expect(JSON.stringify(wrappedData)).not.toMatch(/\/admin|\/profile|\/chat\/|[0-9a-f]{8}-[0-9a-f]{4}-/i);
  });
  it('exposes only the intended public route and social preview', () => {
    expect(isPublicPath('/wrapped')).toBe(true);
    expect(isPublicPath('/wrapped/opengraph-image')).toBe(true);
    expect(isPublicPath('/wrapped/private')).toBe(false);
    expect(isKnownRoute('/wrapped')).toBe(true);
    expect(chapters).toHaveLength(9);
    expect(chapters[0].duration).toBe(Math.round(8500 / 1.5));
    expect(chapters[8].duration).toBe(0);
  });
  it('shares the canonical URL with the native share sheet instead of a file', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareWrappedLink({ share })).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: WRAPPED_SHARE_TITLE, url: 'https://pccoe.in/wrapped' });
    expect(share.mock.calls[0][0]).not.toHaveProperty('files');
  });
  it('copies the link when the share sheet is unavailable, and offers manual copy on failure', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareWrappedLink({ clipboard: { writeText } })).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(WRAPPED_SHARE_URL);
    expect(await shareWrappedLink({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('blocked')) } })).toBe('manual');
    expect(await shareWrappedLink({})).toBe('manual');
    expect(await shareWrappedLink({ share: vi.fn().mockRejectedValue(new Error('not supported')), clipboard: { writeText } })).toBe('copied');
    expect(await shareWrappedLink({ share: vi.fn().mockRejectedValue({ name: 'AbortError' }) })).toBe('cancelled');
  });
});
