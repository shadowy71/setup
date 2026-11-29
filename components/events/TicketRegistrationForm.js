'use client';
import { useRef, useState, useTransition } from 'react';
import { Button, Field, Input, Notice, Textarea } from '@/components/ui';
import { useFormAction } from '@/lib/forms';
import { TicketPriceCard } from '@/components/events/TicketPriceCard';
import { previewTicketPrice, registerEventTicket, updateTicketAnswers } from '@/lib/actions/event-tickets';

const money = (paise) => `₹${(paise / 100).toFixed(2)}`;
export function TicketRegistrationForm({ eventId, ticket = null, profile = null, pricePaise = 0 }) {
  const saved = ticket?.registration_answers;
  const [name, setName] = useState(saved?.name || profile?.display_name || '');
  const [college, setCollege] = useState(saved?.college || profile?.visitor_college_name || (profile?.account_type === 'student' ? 'PCCOE' : ''));
  const [note, setNote] = useState(saved?.note || '');
  const [code, setCode] = useState('');
  const [review, setReview] = useState(false);
  const [editing, setEditing] = useState(!ticket);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [checking, startChecking] = useTransition();
  const version = useRef(0);
  const { run, pending, error, success } = useFormAction(ticket ? updateTicketAnswers : registerEventTicket);
  function check() {
    const request = ++version.current;
    setPreview(null); setPreviewError('');
    startChecking(async () => {
      const result = await previewTicketPrice(eventId, code);
      if (request !== version.current) return;
      if (result.ok) setPreview(result.preview); else setPreviewError(result.error || 'Unable to preview price.');
    });
  }
  if (!editing) return <div className="rounded-xl border border-line p-4 text-sm"><p className="font-semibold">Your registration details</p><p className="mt-1 text-muted">{saved ? `${saved.name} · ${saved.college}` : 'No questionnaire answers saved yet.'}</p><button type="button" className="mt-2 underline" onClick={() => setEditing(true)}>Edit registration details</button></div>;
  return <form id="ticket-registration-form" className="flex flex-col gap-4 rounded-xl border border-line p-4" onSubmit={(event) => { event.preventDefault(); if (!review) { setReview(true); return; } run(new FormData(event.currentTarget)); }}>
    <input type="hidden" name="event_id" value={eventId} />
    {ticket ? <input type="hidden" name="ticket_id" value={ticket.id} /> : null}
    <div><p className="text-2xs font-semibold uppercase tracking-wider text-muted">Registration questionnaire</p><h3 className="mt-1 font-semibold">Your details for the organizer</h3><p className="mt-1 text-sm text-muted">Edit these answers for this event. They won’t change your Campus+ profile or your verified eligibility.</p></div>
    <Field label="Name" htmlFor={`ticket-name-${eventId}`} required hint="The name you want the organizer to see."><Input id={`ticket-name-${eventId}`} name="name" required maxLength={100} value={name} onChange={(e) => { setName(e.target.value); setReview(false); }} /></Field>
    <Field label="College or organization" htmlFor={`ticket-college-${eventId}`} required><Input id={`ticket-college-${eventId}`} name="college" required maxLength={120} value={college} onChange={(e) => { setCollege(e.target.value); setReview(false); }} /></Field>
    <Field label="Anything the organizer should know? (optional)" htmlFor={`ticket-note-${eventId}`} hint="Please avoid sensitive information."><Textarea id={`ticket-note-${eventId}`} name="note" maxLength={500} rows={3} value={note} onChange={(e) => { setNote(e.target.value); setReview(false); }} /></Field>
    {!ticket ? <><Field label="Referral code (optional)" htmlFor={`ticket-referral-${eventId}`}><Input id={`ticket-referral-${eventId}`} name="referral" maxLength={32} value={code} onChange={(e) => { version.current += 1; setCode(e.target.value); setReview(false); setPreview(null); setPreviewError(''); }} /></Field>
      <div><Button type="button" variant="secondary" disabled={checking} onClick={check}>{checking ? 'Checking…' : 'Preview price'}</Button></div>
      {previewError ? <Notice tone="warning">{previewError}</Notice> : null}
      {preview ? <div className="text-sm" role="status"><p>Original {money(preview.original_price_paise)} · Discount {money(preview.discount_paise)} · Payable {money(preview.final_price_paise)}</p><p>Preview does not reserve a place or code use; price and eligibility are rechecked when registering.</p></div> : null}</> : null}
    {review ? <div className="rounded-lg bg-surface p-3 text-sm" role="region" aria-label="Review registration details"><p className="font-semibold">Review what is shared</p><dl className="mt-2 space-y-1"><div><dt className="inline font-medium">Name: </dt><dd className="inline">{name}</dd></div><div><dt className="inline font-medium">College or organization: </dt><dd className="inline">{college}</dd></div><div><dt className="inline font-medium">Note: </dt><dd className="inline whitespace-pre-wrap">{note || 'None'}</dd></div></dl><p className="mt-2 text-muted">The event owner, Super Admins and explicitly authorized RSVP viewers can see these answers, your linked Campus+ identity, ticket status and registration time. Check-in and payment access alone do not grant access to your answers.</p></div> : null}
    {error ? <Notice tone="warning">{error}</Notice> : null}
    {success ? <Notice tone="success">Registration details saved.</Notice> : null}
    {!ticket ? <TicketPriceCard pricePaise={preview ? preview.final_price_paise : pricePaise} isPreview={Boolean(preview)} /> : null}
    <div className="flex flex-wrap gap-2"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : review ? (ticket ? 'Save details' : 'Confirm registration') : 'Review details'}</Button>{review ? <Button type="button" variant="secondary" onClick={() => setReview(false)}>Keep editing</Button> : null}{ticket ? <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Close</Button> : null}</div>
  </form>;
}
