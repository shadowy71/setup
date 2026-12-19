import { describe, expect, it } from 'vitest';
import { wrappedData, chapters, groupedReferrers } from '@/lib/wrapped/data';
import { shareCardData } from '@/components/wrapped/share';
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
  it('generates share copy from verified data, including the monthly cohort', () => {
    expect(shareCardData('community').lines.join(' ')).toContain('November · 161');
    expect(shareCardData('community').lines.join(' ')).toContain('December is partial');
    expect(shareCardData('timetable').title).toBe('826');
    expect(shareCardData('traffic').title).toBe('2,726');
    expect(shareCardData('traffic').lines.join(' ')).not.toMatch(/bounce/i);
  });
});
