/**
 * Select the published timetable for a date in Asia/Kolkata. The special
 * 23–27 November week overrides Monday, Wednesday and Friday of the earlier
 * master. From 1 December 2026, the newly published master replaces it.
 * This selection also feeds the offline snapshot and reminders.
 */

import { getTimetableSourceForDate, SPECIAL_WEEK_WINDOW, TIMETABLE_EFFECTIVE_DATE } from '@/lib/timetable/meta';
import { MASTER_TIMETABLE_2026_27_SEM1 } from '@/lib/timetable/master-timetable-2026-27-sem1';
import { MASTER_TIMETABLE_2026_12_01 } from '@/lib/timetable/master-timetable-2026-12-01';
import { getCampusTime } from '@/lib/timetable/clock';
import { SPECIAL_TIMETABLE_2026_11_23_TO_27 } from '@/lib/timetable/special-timetable-2026-11-23-to-27';

/** Days the special sheet reprints. Other days use the earlier master. */
export const SPECIAL_WEEK_REPLACED_DAYS = Object.freeze(['Monday', 'Wednesday', 'Friday']);

/**
 * The week in effect for `at` (defaults to now), as a single payload:
 *
 *   {
 *     period_columns,   // identical across the published weeks
 *     days,             // all five weekdays; special replaces Mon/Wed/Fri in-window
 *     source,           // { title, department, academicYear, semester, fileTitle }
 *     specialWeek,      // true inside the window
 *     weekLabel,        // '23–27 November 2026' inside the window, else null
 *     replacedDays,     // days coming from the special sheet (empty outside the window)
 *   }
 *
 * The returned `days` maps the same shape the master uses, so every view
 * model, snapshot, test and renderer works unchanged against either week.
 */
export function resolveActiveWeek(at = new Date()) {
  const source = getTimetableSourceForDate(at);
  const specialWeek = source.specialWeek;
  const days = specialWeek
    ? {
        ...MASTER_TIMETABLE_2026_27_SEM1.days,
        Monday: SPECIAL_TIMETABLE_2026_11_23_TO_27.days.Monday,
        Wednesday: SPECIAL_TIMETABLE_2026_11_23_TO_27.days.Wednesday,
        Friday: SPECIAL_TIMETABLE_2026_11_23_TO_27.days.Friday,
      }
    : getCampusTime(at).dateKey >= TIMETABLE_EFFECTIVE_DATE
      ? MASTER_TIMETABLE_2026_12_01.days
      : MASTER_TIMETABLE_2026_27_SEM1.days;

  return {
    period_columns: MASTER_TIMETABLE_2026_27_SEM1.period_columns,
    days,
    source: {
      title: source.title,
      department: source.department,
      academicYear: source.academicYear,
      semester: source.semester,
      fileTitle: source.fileTitle,
    },
    specialWeek,
    weekLabel: specialWeek ? SPECIAL_WEEK_WINDOW.label : null,
    replacedDays: specialWeek ? [...SPECIAL_WEEK_REPLACED_DAYS] : [],
  };
}

export { SPECIAL_WEEK_WINDOW };
