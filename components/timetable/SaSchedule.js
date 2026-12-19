'use client';

import { useState } from 'react';
import { SA_BRANCHES, saRows, formatExamDate, formatExamTime } from '@/lib/timetable/sa-2026-27-sem1';

export default function SaSchedule() {
  const [branch, setBranch] = useState('');
  const [regulation, setRegulation] = useState('');
  const selectedBranch = SA_BRANCHES[branch];
  const rows = saRows(branch, regulation);
  return <section className="fa-island mt-8" aria-labelledby="sa-schedule-heading">
    <div className="fa-island__heading"><div>
      <p className="fa-island__eyebrow">SUMMATIVE ASSESSMENT · SEM-I 2026–27</p>
      <h2 id="sa-schedule-heading" className="fa-island__title">Exam schedule</h2>
      <p className="fa-island__description">Choose your branch and regulation to see the supplied course schedule.</p>
    </div><span className="fa-island__date">29 DEC — 06 JAN</span></div>
    <div className="fa-filters mt-4">
      <label>Branch<select value={branch} onChange={(event) => { setBranch(event.target.value); setRegulation(''); }}>
        <option value="">Choose a branch</option>
        {Object.entries(SA_BRANCHES).map(([id, value]) => <option key={id} value={id}>{value.name}</option>)}
      </select></label>
      <label>Regulation<select value={regulation} disabled={!selectedBranch} onChange={(event) => setRegulation(event.target.value)}>
        <option value="">Choose a regulation</option>
        {selectedBranch && Object.keys(selectedBranch.regulations).sort((a, b) => Number(b) - Number(a)).map((value) => <option key={value} value={value}>{value} regulation</option>)}
      </select></label>
    </div>
    {rows.length ? <>
      <p className="mt-4 text-sm text-muted">Match your exact course codes and registered AEC choice. Rows with the same date and time may be alternatives, not exams everyone takes. All times are in India Standard Time (IST).</p>
      <div className="fa-table-wrap mt-6"><table className="fa-table">
        <caption>{selectedBranch.name} · {regulation} regulation · source page {selectedBranch.sourcePage}</caption>
        <thead><tr><th scope="col">Course name</th><th scope="col">Course code</th><th scope="col">Date &amp; day</th><th scope="col">Time (IST)</th><th scope="col">Duration</th><th scope="col">Marks</th></tr></thead>
        <tbody>{rows.map((entry) => <tr key={entry.code}>
          <td data-label="Course name">{entry.name}{entry.group === 'AEC' ? ' (AEC choice)' : ''}</td>
          <td data-label="Course code">{entry.code}</td>
          <td data-label="Date & day"><time dateTime={entry.date}>{formatExamDate(entry.date)} · {entry.day}</time></td>
          <td data-label="Time (IST)">{formatExamTime(entry.startTime)}–{formatExamTime(entry.endTime)}</td>
          <td data-label="Duration">{entry.durationMinutes} min</td><td data-label="Marks">{entry.marks}</td>
        </tr>)}</tbody>
      </table></div>
    </> : <p className="fa-empty mt-6">Choose a branch and regulation to see its assessments.</p>}
  </section>;
}
