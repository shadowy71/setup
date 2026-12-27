'use client';
import { useRef, useState, useTransition } from 'react';
import { Button, Field, Input, Notice, Select, Textarea } from '@/components/ui';
import { useFormAction } from '@/lib/forms';
import { TicketPriceBreakdown } from '@/components/events/TicketRegistrationSummary';
import { GhostTicketForm } from '@/components/events/GhostTicketForm';
import { SlideToConfirmButton } from '@/components/events/SlideToConfirmButton';
import { previewTicketPrice, registerEventTicket, updateTicketAnswers } from '@/lib/actions/event-tickets';

export function TicketRegistrationForm({ layout = 'classic', ...props }) {
  return layout === 'ghost' ? <GhostTicketForm {...props} /> : <ClassicTicketForm {...props} />;
}

export function ClassicTicketForm({ eventId, ticket = null, profile = null, pricePaise = 0, questions = [], demo = false }) {
  const saved = ticket?.registration_answers;
  const [name, setName] = useState(saved?.name || profile?.display_name || '');
  const [college, setCollege] = useState(saved?.college || profile?.visitor_college_name || (profile?.account_type === 'student' ? 'PCCOE' : ''));
  const [note, setNote] = useState(saved?.note || '');
  const [custom, setCustom] = useState(ticket?.custom_answers || {});
  const [code, setCode] = useState('');
  const [review, setReview] = useState(false);
  const [editing, setEditing] = useState(!ticket);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [customError, setCustomError] = useState('');
  const [checking, startChecking] = useTransition();
  const version = useRef(0);
  const formRef = useRef(null);
  const [demoConfirmed, setDemoConfirmed] = useState(false);
  const { run, pending, error, success } = useFormAction(ticket ? updateTicketAnswers : registerEventTicket);
  // The commit step for a brand-new registration is a slide-to-confirm gesture
  // instead of a plain tap, so a mis-tap can never spend a ticket place.
  const slideConfirm = review && !ticket;
  function check() {
    const request = ++version.current;
    setPreview(null); setPreviewError('');
    if (!code.trim()) { setPreviewError('Enter a coupon code first.'); return; }
    startChecking(async () => {
      const result = await previewTicketPrice(eventId, code);
      if (request !== version.current) return;
      if (result.ok) setPreview(result.preview); else setPreviewError(result.error || 'Unable to preview price.');
    });
  }
  if (!editing) return <div className="rounded-xl border border-line p-4 text-sm"><p className="font-semibold">Your registration details</p><p className="mt-1 text-muted">{saved ? `${saved.name} · ${saved.college}` : 'No questionnaire answers saved yet.'}</p><button type="button" className="mt-2 underline" onClick={() => setEditing(true)}>Edit registration details</button></div>;
  return <form ref={formRef} id="ticket-registration-form" className="flex flex-col gap-4 rounded-xl border border-line p-4" onSubmit={(event) => { event.preventDefault(); if (!ticket && code.trim() && !preview) { setPreviewError('Apply the coupon before continuing, or clear it.'); return; } if (questions.some((q) => q.required && (q.type === 'multiple' ? !custom[q.id]?.length : !String(custom[q.id] || '').trim()))) { setCustomError('Please answer all required questions.'); setReview(false); return; } setCustomError(''); if (!review) { setReview(true); return; } run(new FormData(event.currentTarget)); }}>
    <input type="hidden" name="event_id" value={eventId} />
    {ticket ? <input type="hidden" name="ticket_id" value={ticket.id} /> : null}
    <input type="hidden" name="custom_answers" value={JSON.stringify(custom)} />
    <div><p className="text-2xs font-semibold uppercase tracking-wider text-muted">Registration questionnaire</p><h3 className="mt-1 font-semibold">Your details for the organizer</h3><p className="mt-1 text-sm text-muted">Edit these answers for this event. They won’t change your Campus+ profile or your verified eligibility.</p></div>
    <Field label="Name" htmlFor={`ticket-name-${eventId}`} required hint="The name you want the organizer to see."><Input id={`ticket-name-${eventId}`} name="name" required maxLength={100} value={name} onChange={(e) => { setName(e.target.value); setReview(false); }} /></Field>
    <Field label="College or organization" htmlFor={`ticket-college-${eventId}`} required><Input id={`ticket-college-${eventId}`} name="college" required maxLength={120} value={college} onChange={(e) => { setCollege(e.target.value); setReview(false); }} /></Field>
    <Field label="Anything the organizer should know? (optional)" htmlFor={`ticket-note-${eventId}`} hint="Please avoid sensitive information."><Textarea id={`ticket-note-${eventId}`} name="note" maxLength={500} rows={3} value={note} onChange={(e) => { setNote(e.target.value); setReview(false); }} /></Field>
    {questions.map((question) => {
      const current = custom[question.id] ?? (question.type === 'multiple' ? [] : '');
      const setValue = (value) => { setCustom((old) => ({ ...old, [question.id]: value })); setCustomError(''); setReview(false); };
      const inputId = `custom-${question.id}`;
      if (question.type === 'multiple' || question.type === 'single') return <fieldset key={question.id} className="flex flex-col gap-2"><legend className="field-label">{question.label}{question.required ? ' *' : ''}</legend>{question.options.map((option) => <label key={option} className="flex items-center gap-2 text-sm">{question.type === 'multiple' ? <input type="checkbox" value={option} checked={current.includes(option)} onChange={(e) => setValue(e.target.checked ? [...current, option] : current.filter((value) => value !== option))} /> : <input type="radio" name={`choice-${question.id}`} value={option} checked={current === option} required={question.required} onChange={() => setValue(option)} />}{option}</label>)}</fieldset>;
      return <Field key={question.id} label={question.label} htmlFor={inputId} required={question.required}>
        {question.type === 'short' ? <Input id={inputId} value={current} required={question.required} minLength={question.min_length} maxLength={question.max_length} onChange={(e) => setValue(e.target.value)} /> :
          question.type === 'paragraph' ? <Textarea id={inputId} value={current} required={question.required} minLength={question.min_length} maxLength={question.max_length} rows={3} onChange={(e) => setValue(e.target.value)} /> :
          <Select id={inputId} value={current} required={question.required} onChange={(e) => setValue(e.target.value)}><option value="">Choose…</option>{question.options.map((option) => <option key={option} value={option}>{option}</option>)}</Select>}
      </Field>;
    })}
    {!ticket ? <><Field label="Referral code (optional)" htmlFor={`ticket-referral-${eventId}`}><Input id={`ticket-referral-${eventId}`} name="referral" maxLength={32} value={code} onChange={(e) => { version.current += 1; setCode(e.target.value); setReview(false); setPreview(null); setPreviewError(''); }} /></Field>
      <div><Button type="button" variant="secondary" disabled={checking} onClick={check}>{checking ? 'Applying…' : 'Apply Coupon'}</Button></div>
      {previewError ? <Notice tone="warning">{previewError}</Notice> : null}
      {preview ? <p className="text-sm text-muted" role="status">Coupon preview does not reserve a place or code use; price and eligibility are rechecked when registering.</p> : null}</> : null}
    {review ? <div className="rounded-lg bg-surface p-3 text-sm" role="region" aria-label="Review registration details"><p className="font-semibold">Review what is shared</p><dl className="mt-2 space-y-1"><div><dt className="inline font-medium">Name: </dt><dd className="inline">{name}</dd></div><div><dt className="inline font-medium">College or organization: </dt><dd className="inline">{college}</dd></div><div><dt className="inline font-medium">Note: </dt><dd className="inline whitespace-pre-wrap">{note || 'None'}</dd></div></dl>{questions.map((q) => <p key={q.id} className="mt-1"><strong>{q.label}:</strong> {Array.isArray(custom[q.id]) ? custom[q.id].join(', ') || 'None' : custom[q.id] || 'None'}</p>)}<p className="mt-2 text-muted">The event owner, Super Admins and explicitly authorized participant viewers can see these answers, your linked Campus+ identity, ticket status and registration time. Check-in and payment access alone do not grant access to your answers.</p></div> : null}
    {customError ? <Notice tone="warning">{customError}</Notice> : null}
    {error ? <Notice tone="warning">{error}</Notice> : null}
    {success ? <Notice tone="success">Registration details saved.</Notice> : null}
    {demo && demoConfirmed ? <Notice tone="success" role="status">Demo complete — the slide gesture committed the registration. In the live flow a ticket is issued here.</Notice> : null}
    {!ticket ? <TicketPriceBreakdown original={preview?.original_price_paise ?? pricePaise} discount={preview?.discount_paise ?? 0} payable={preview?.final_price_paise ?? pricePaise} /> : null}
    <div className="flex flex-wrap items-center gap-3">{slideConfirm ? <div className="w-full sm:w-72"><SlideToConfirmButton key={error ? `retry-${error}` : 'confirm'} label="Slide to confirm" confirmedLabel="Registered" className="w-full" onConfirm={() => { if (pending) return; if (demo) { setDemoConfirmed(true); return; } if (formRef.current) formRef.current.requestSubmit(); }} /></div> : <Button type="submit" disabled={pending}>{pending ? 'Saving…' : review ? (ticket ? 'Save details' : 'Confirm registration') : 'Review details'}</Button>}{review ? <Button type="button" variant="secondary" onClick={() => setReview(false)}>Keep editing</Button> : null}{ticket ? <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Close</Button> : null}</div>
  </form>;
}
