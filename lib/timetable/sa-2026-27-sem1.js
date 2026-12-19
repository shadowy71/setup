import data from './sa-2026-27-sem1.json';

/** Supplied FY summative assessment notice; not a recurring class timetable. */
export const SA_NOTICE = data.metadata;
export const SA_BRANCHES = data.branches;
export const SA_COURSES = data.courses;
export const SA_SLOTS = data.examSlots;

export function saRows(branchId, regulation) {
  const codes = SA_BRANCHES[branchId]?.regulations?.[String(regulation)];
  if (!codes) return [];
  return codes.map((code) => {
    const course = SA_COURSES[code];
    return { code, ...course, ...SA_SLOTS[course.slot] };
  }).sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.code.localeCompare(b.code));
}

/** Use a fixed timezone so server and browser render the same calendar date. */
export function formatExamDate(date) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00Z`));
}

export function formatExamTime(time) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
