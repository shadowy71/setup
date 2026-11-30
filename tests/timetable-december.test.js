import { describe, expect, it } from 'vitest';
import { DIVISIONS } from '@/lib/constants';
import { getDivisionTimetable, resolveActiveWeek } from '@/lib/timetable';
import { getTimetableSourceForDate } from '@/lib/timetable/meta';
import { MASTER_TIMETABLE_2026_12_01 as MASTER } from '@/lib/timetable/master-timetable-2026-12-01';

const before = new Date('2026-11-30T18:29:59Z');
const after = new Date('2026-11-30T18:30:00Z');

describe('master timetable effective 1 December 2026', () => {
  it('switches at midnight campus time, keeping the earlier timetable before then', () => {
    expect(getTimetableSourceForDate(before).fileTitle).toBe('Updated Final MTT SEM I 26-27 (1).pdf');
    expect(getTimetableSourceForDate(after).fileTitle).toBe('Timetable w.e.f 1st December 2026.pdf');
    expect(resolveActiveWeek(before).days).not.toBe(MASTER.days);
    expect(resolveActiveWeek(after).days).toBe(MASTER.days);
  });
  it('covers all divisions and weekdays without overlapping periods', () => {
    expect(Object.keys(MASTER.days)).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
    for (const [day, divisions] of Object.entries(MASTER.days)) {
      expect(Object.keys(divisions)).toEqual(DIVISIONS);
      for (const division of DIVISIONS) {
        const row = divisions[division];
        expect(row.raw_cells, `${day} ${division}`).toHaveLength(9);
        let last = -1;
        for (const [start, end, lines] of row.events) {
          expect(start, `${day} ${division}`).toBeGreaterThan(last);
          expect(end).toBeLessThan(9);
          expect(end).toBeGreaterThanOrEqual(start);
          expect(lines.length).toBeGreaterThan(0);
          last = end;
        }
      }
    }
  });
  it('preserves changed rooms, two-period practicals and source anomalies', () => {
    const monday = getDivisionTimetable('E', { at: after }).days[0];
    expect(monday.events.find((event) => event.start === 4)).toMatchObject({ end: 5, lines: ['PPS-1/FEE-2/ENG-3', '[PNM/KSP/SPG]', '[IOTL/6507L/6504L]'] });
    const l = getDivisionTimetable('L', { at: after });
    expect(l.flagged).toEqual(expect.arrayContaining([expect.objectContaining({ day: 'Monday', start: 2, lines: ['WDL-1/LAUC-2/WDL-3', '[RS/SUP/IJ]]', '[6517L/6518L/5308L]'] })]));
    expect(getDivisionTimetable('M', { at: after }).flagged).toEqual(expect.arrayContaining([expect.objectContaining({ day: 'Monday', start: 2 })]));
    expect(getDivisionTimetable('G', { at: after }).flagged).toEqual(expect.arrayContaining([expect.objectContaining({ day: 'Friday', start: 5 })]));
  });
});
