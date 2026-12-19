// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import SaSchedule from '@/components/timetable/SaSchedule';
import { SA_NOTICE, SA_BRANCHES, SA_COURSES, SA_SLOTS, saRows, formatExamDate, formatExamTime } from '@/lib/timetable/sa-2026-27-sem1';
import { isKnownRoute } from '@/lib/auth/proxy-routes';
import { isPublicPath } from '../proxy';

let root;
afterEach(async () => { if (root) await act(async () => root.unmount()); root = null; document.body.innerHTML = ''; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
async function change(element, value) { await act(async () => { element.value = value; element.dispatchEvent(new Event('change', { bubbles: true })); }); }

describe('FY summative assessment schedule', () => {
  it('retains the nine branches, 63 courses and ten correctly timed slots', () => {
    expect(Object.keys(SA_BRANCHES)).toHaveLength(9);
    expect(Object.keys(SA_COURSES)).toHaveLength(63);
    expect(Object.keys(SA_SLOTS)).toHaveLength(10);
    expect(SA_NOTICE).toMatchObject({ examName: 'Summative Assessment', timezone: 'Asia/Kolkata', referenceNumber: 'PCCOE/Exam/Circular/17', publishedDate: '2026-12-02' });
    for (const slot of Object.values(SA_SLOTS)) {
      const [endHour, endMinute] = slot.endTime.split(':').map(Number);
      const [startHour, startMinute] = slot.startTime.split(':').map(Number);
      expect(endHour * 60 + endMinute - startHour * 60 - startMinute).toBe(slot.durationMinutes);
      expect(new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${slot.date}T00:00:00Z`))).toBe(slot.day);
    }
    for (const [branchId, branch] of Object.entries(SA_BRANCHES)) for (const [year, codes] of Object.entries(branch.regulations)) {
      const rows = saRows(branchId, year);
      expect(rows).toHaveLength(codes.length);
      expect(rows.map((r) => r.date)).toEqual(rows.map((r) => r.date).sort());
      for (const row of rows) { expect(row.regulation).toBe(Number(year)); expect(SA_SLOTS[row.slot]).toBeDefined(); }
    }
    expect(saRows('IT', '2023').find((row) => row.code === 'BIT21B01')).toMatchObject({ date: '2027-01-04', endTime: '12:00', marks: 60 });
    expect(saRows('MECH', '2026').find((row) => row.code === 'BME31PC01')).toMatchObject({ date: '2027-01-06', endTime: '11:30', marks: 30 });
    expect(saRows('VLSI', '2023')).toEqual([]);
    expect(formatExamDate('2027-01-06')).toBe('6 Jan 2027');
    expect(formatExamTime('12:00')).toBe('12:00 PM');
  });
  it('is public and keeps the old link as a redirect', async () => {
    expect(isKnownRoute('/timetable/sa')).toBe(true);
    expect(isPublicPath('/timetable/sa')).toBe(true);
    expect(isPublicPath('/timetable/fa-ii')).toBe(true);
  });
  it('shows only the chosen branch and regulation without guessing AEC choices', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
    await act(async () => root.render(React.createElement(SaSchedule)));
    const [branch, regulation] = container.querySelectorAll('select');
    expect(regulation.disabled).toBe(true);
    await change(branch, 'IT');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(0);
    await change(regulation, '2026');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(4);
    expect(container.textContent).toContain('BIT31ES02');
    expect(container.textContent).not.toContain('BIT21B01');
    await change(regulation, '2023');
    expect(container.textContent).toContain('BIT21B01');
    expect(container.textContent).toContain('AEC choice');
    expect(container.textContent).toContain('not exams everyone takes');
    await change(branch, 'VLSI');
    expect(regulation.value).toBe('');
    expect([...regulation.options].map((o) => o.value)).toEqual(['', '2026']);
    await change(regulation, '2026');
    expect(container.textContent).toContain('BEE31ES01');
    expect(container.textContent).not.toContain('BIT21B01');
  });
});
