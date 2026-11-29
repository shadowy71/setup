'use client';
import { useState } from 'react';
import { Button, Field, Input, Notice, Select, Textarea } from '@/components/ui';
import { useFormAction } from '@/lib/forms';
import { saveEventQuestions } from '@/lib/actions/event-tickets';

const presets = [
  { label: 'Phone number', type: 'short', min_length: 0, max_length: 30 },
  { label: 'Department or branch', type: 'short', min_length: 0, max_length: 100 },
  { label: 'Year of study', type: 'dropdown', options: ['First year', 'Second year', 'Third year', 'Fourth year', 'Other'] },
  { label: 'How did you hear about this event?', type: 'short', min_length: 0, max_length: 150 },
];
const id = () => `q_${crypto.randomUUID().replaceAll('-', '')}`;
export function EventQuestionsEditor({ eventId, initialQuestions = [], locked = false, unavailable = false }) {
  const [questions, setQuestions] = useState(initialQuestions);
  const { run, pending, error, success } = useFormAction(saveEventQuestions);
  function add(base) { setQuestions((old) => [...old, { ...base, id: id(), required: false }]); }
  function change(index, patch) { setQuestions((old) => old.map((q, i) => i === index ? { ...q, ...patch } : q)); }
  function changeType(index, type) {
    setQuestions((old) => old.map((q, i) => i !== index ? q : { id: q.id, label: q.label, required: q.required, type, ...(type === 'short' || type === 'paragraph' ? { min_length: 0, max_length: type === 'short' ? 100 : 500 } : { options: ['Option 1', 'Option 2'] }) }));
  }
  return <section className="card flex flex-col gap-4 p-4 sm:p-5"><div><h2 className="font-semibold">Registration questions</h2><p className="mt-1 text-sm text-muted">Name and college are always collected. Add up to 20 questions; answers are private to authorized participant viewers. Questions lock after the first ticket registration, including cancelled tickets. Avoid collecting sensitive information.</p></div>
    {unavailable ? <Notice tone="warning">Save ticket settings before adding questions, or try again if settings could not be loaded.</Notice> : locked ? <Notice tone="neutral">Questions are locked because registrations already exist.</Notice> : null}
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); const data = new FormData(); data.set('event_id', eventId); data.set('questions', JSON.stringify(questions)); run(data); }}>
      {questions.map((q, index) => <fieldset key={q.id} disabled={locked || unavailable || pending} className="flex flex-col gap-3 rounded-xl border border-line p-4"><legend className="px-1 text-sm font-semibold">Question {index + 1}</legend>
        <Field label="Question" htmlFor={`question-${q.id}`} required><Input id={`question-${q.id}`} value={q.label} maxLength={140} required onChange={(e) => change(index, { label: e.target.value })} /></Field>
        <Field label="Answer type" htmlFor={`type-${q.id}`}><Select id={`type-${q.id}`} value={q.type} onChange={(e) => changeType(index, e.target.value)}><option value="short">Short answer</option><option value="paragraph">Paragraph</option><option value="single">Single choice</option><option value="multiple">Multiple choice</option><option value="dropdown">Dropdown</option></Select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={q.required} onChange={(e) => change(index, { required: e.target.checked })} /> Required</label>
        {q.type === 'short' || q.type === 'paragraph' ? <div className="grid gap-3 sm:grid-cols-2"><Field label="Minimum characters" htmlFor={`min-${q.id}`}><Input type="number" id={`min-${q.id}`} min={0} max={500} required value={q.min_length} onChange={(e) => change(index, { min_length: Number(e.target.value) })} /></Field><Field label="Maximum characters" htmlFor={`max-${q.id}`}><Input type="number" id={`max-${q.id}`} min={1} max={500} required value={q.max_length} onChange={(e) => change(index, { max_length: Number(e.target.value) })} /></Field></div> : <Field label="Choices, one per line" htmlFor={`options-${q.id}`} hint="2 to 20 distinct choices"><Textarea id={`options-${q.id}`} rows={4} value={q.options.join('\n')} onChange={(e) => change(index, { options: e.target.value.split('\n') })} /></Field>}
        <div><Button type="button" variant="secondary" size="sm" onClick={() => setQuestions((old) => old.filter((_, i) => i !== index))}>Remove question</Button></div>
      </fieldset>)}
      {!locked && !unavailable ? <><div className="flex flex-wrap gap-2"><Button type="button" variant="secondary" size="sm" disabled={questions.length >= 20} onClick={() => add({ label: '', type: 'short', min_length: 0, max_length: 100 })}>Add question</Button>{presets.map((preset) => <Button type="button" variant="secondary" size="sm" key={preset.label} disabled={questions.length >= 20} onClick={() => add(preset)}>+ {preset.label}</Button>)}</div><p className="text-2xs text-muted">Only the event owner or a Super Admin can save questions.</p><div><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save questions'}</Button></div></> : null}
      {error ? <Notice tone="warning">{error}</Notice> : null}{success ? <Notice tone="success">Questions saved.</Notice> : null}
    </form>
  </section>;
}
