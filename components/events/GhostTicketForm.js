'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Button, IconButton, Notice } from '@/components/ui';
import { TicketPriceBreakdown } from '@/components/events/TicketRegistrationSummary';
import { SlideToConfirmButton } from '@/components/events/SlideToConfirmButton';
import { previewTicketPrice, registerEventTicket, updateTicketAnswers } from '@/lib/actions/event-tickets';
import { useFormAction } from '@/lib/forms';
import styles from './GhostTicketForm.module.css';

/** A different presentation of the same registration contract, not a second identity flow. */
export function GhostTicketForm({ eventId, ticket = null, profile = null, pricePaise = 0, questions = [], demo = false }) {
  const saved = ticket?.registration_answers;
  const [name, setName] = useState(saved?.name || profile?.display_name || '');
  const [college, setCollege] = useState(saved?.college || profile?.visitor_college_name || (profile?.account_type === 'student' ? 'PCCOE' : ''));
  const [note, setNote] = useState(saved?.note || '');
  const [answers, setAnswers] = useState(ticket?.custom_answers || {});
  const [editing, setEditing] = useState(!ticket);
  const [step, setStep] = useState(0);
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [checking, startChecking] = useTransition();
  const version = useRef(0);
  const heading = useRef(null);
  const firstRender = useRef(true);
  const formRef = useRef(null);
  const [demoConfirmed, setDemoConfirmed] = useState(false);
  const { run, pending, error, success } = useFormAction(ticket ? updateTicketAnswers : registerEventTicket);
  const steps = [
    { key: 'name', title: 'What should the organizer call you?', required: true },
    { key: 'college', title: 'Which college or organization?', required: true },
    { key: 'note', title: 'Anything else to share?' },
    ...questions.map((question) => ({ key: question.id, title: question.label, required: question.required, question })),
    ...(!ticket ? [{ key: 'coupon', title: 'Have a coupon code?' }] : []),
    { key: 'review', title: 'Ready to review?' },
  ];
  const current = steps[step];
  // The guided flow's final commit (a brand-new registration) is the same
  // slide-to-confirm gesture as the classic form, so both layouts agree.
  const slideConfirm = current.key === 'review' && !ticket;
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    heading.current?.focus();
  }, [step]);
  function changeStep(next) { setMessage(''); setStep(next); }
  function applyCoupon() {
    const request = ++version.current; setPreview(null); setMessage('');
    if (!code.trim()) { setMessage('Enter a coupon code first.'); return; }
    if (demo) { setMessage('Coupons are unavailable in this sample preview. Clear the code to continue.'); return; }
    startChecking(async () => {
      const result = await previewTicketPrice(eventId, code);
      if (request !== version.current) return;
      if (result.ok) setPreview(result.preview); else setMessage(result.error || 'Unable to apply the coupon.');
    });
  }
  function validateStep() {
    if (current.key === 'name' && (!name.trim() || name.trim().length > 100)) return 'Enter a name of up to 100 characters.';
    if (current.key === 'college' && (!college.trim() || college.trim().length > 120)) return 'Enter a college or organization of up to 120 characters.';
    const q = current.question;
    if (q) {
      const value = answers[q.id];
      const present = Array.isArray(value) ? value.length > 0 : typeof value === 'string' && Boolean(value.trim());
      if (!present && q.required) return 'Please answer this required question.';
      if (present && (q.type === 'short' || q.type === 'paragraph') && (value.trim().length < q.min_length || value.length > q.max_length)) return `Use between ${q.min_length} and ${q.max_length} characters.`;
    }
    if (current.key === 'coupon' && code.trim() && !preview) return 'Apply the coupon before continuing, or clear it.';
    return '';
  }
  function submit(event) {
    event.preventDefault();
    const problem = validateStep(); if (problem) { setMessage(problem); return; }
    if (current.key !== 'review') { changeStep(step + 1); return; }
    if (demo) { setMessage('Preview only: no registration has been submitted.'); return; }
    const data = new FormData(); data.set('event_id', eventId); if (ticket) data.set('ticket_id', ticket.id);
    data.set('name', name); data.set('college', college); data.set('note', note); data.set('custom_answers', JSON.stringify(answers));
    if (!ticket) data.set('referral', code);
    run(data);
  }
  if (!editing) return <div className="rounded-xl border border-line p-4 text-sm"><p className="font-semibold">Your registration details</p><p className="mt-1 text-muted">{saved ? `${saved.name} · ${saved.college}` : 'No questionnaire answers saved yet.'}</p><button type="button" className="mt-2 underline" onClick={() => { setStep(0); setEditing(true); }}>Edit registration details</button></div>;
  const q = current.question;
  const value = q ? answers[q.id] ?? (q.type === 'multiple' ? [] : '') : '';
  const setAnswer = (next) => { setAnswers((old) => ({ ...old, [q.id]: next })); setMessage(''); };
  return <form ref={formRef} className={styles.stage} onSubmit={submit} noValidate>
    <div className={styles.content}>
      <div className={styles.topline}><span>EVENT REGISTRATION</span><span>STEP {step + 1} OF {steps.length}</span></div>
      <div className={styles.progress} role="progressbar" aria-label="Registration progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      <p className={styles.eyebrow}>{current.key === 'review' ? 'One last look' : current.required ? 'Required' : 'Your event details'}</p>
      <h3 ref={heading} tabIndex={-1} className={styles.heading}>{current.title}</h3>
      <p className={styles.copy}>{current.key === 'review' ? 'Check your answers before sharing them with the organizer.' : current.key === 'note' ? 'Optional. Please avoid sensitive information.' : current.key === 'college' ? 'This answer does not change your verified eligibility or profile.' : current.key === 'coupon' ? 'Optional. Your price is rechecked when you register.' : 'Your answers are private to authorized event viewers.'}</p>
      <div className={styles.controls}>
        {current.key === 'name' ? <label><span className="sr-only">Name</span><input className={styles.textInput} value={name} maxLength={100} autoComplete="name" onChange={(e) => { setName(e.target.value); setMessage(''); }} /></label> : null}
        {current.key === 'college' ? <label><span className="sr-only">College or organization</span><input className={styles.textInput} value={college} maxLength={120} onChange={(e) => { setCollege(e.target.value); setMessage(''); }} /></label> : null}
        {current.key === 'note' ? <label><span className="sr-only">Note for the organizer</span><textarea className={styles.textArea} value={note} maxLength={500} rows={4} onChange={(e) => setNote(e.target.value)} /></label> : null}
        {q && (q.type === 'short' || q.type === 'paragraph') ? <label><span className="sr-only">{q.label}</span>{q.type === 'short' ? <input className={styles.textInput} value={value} maxLength={q.max_length} onChange={(e) => setAnswer(e.target.value)} /> : <textarea className={styles.textArea} rows={4} value={value} maxLength={q.max_length} onChange={(e) => setAnswer(e.target.value)} />}<span className={styles.hint}> {q.required ? 'Required. ' : 'Optional. '}{q.min_length}–{q.max_length} characters.</span></label> : null}
        {q && (q.type === 'single' || q.type === 'multiple') ? <fieldset className={styles.options}><legend className="sr-only">{q.label}</legend>{q.options.map((option) => <label key={option} className={styles.option}>{q.type === 'multiple' ? <input type="checkbox" checked={value.includes(option)} onChange={(e) => setAnswer(e.target.checked ? [...value, option] : value.filter((v) => v !== option))} /> : <input type="radio" name={`ghost-${q.id}`} checked={value === option} onChange={() => setAnswer(option)} />}{option}</label>)}</fieldset> : null}
        {q?.type === 'dropdown' ? <label><span className="sr-only">{q.label}</span><select className={styles.select} value={value} onChange={(e) => setAnswer(e.target.value)}><option value="">Choose…</option>{q.options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label> : null}
        {current.key === 'coupon' ? <><label><span className="sr-only">Coupon code</span><input className={styles.textInput} maxLength={32} value={code} onChange={(e) => { version.current += 1; setCode(e.target.value); setPreview(null); setMessage(''); }} /></label><div className="mt-4"><Button type="button" variant="secondary" disabled={checking} onClick={applyCoupon}>{checking ? 'Applying…' : 'Apply Coupon'}</Button></div>{preview ? <p className={styles.hint} role="status">Coupon preview does not reserve a place or code use.</p> : null}<div className={`${styles.price} mt-4`}><TicketPriceBreakdown original={preview?.original_price_paise ?? pricePaise} discount={preview?.discount_paise ?? 0} payable={preview?.final_price_paise ?? pricePaise} /></div></> : null}
        {current.key === 'review' ? <div className={styles.review}><dl><div><dt>Name</dt><dd>{name}</dd></div><div><dt>College or organization</dt><dd>{college}</dd></div><div><dt>Note</dt><dd>{note || 'None'}</dd></div>{questions.map((question) => <div key={question.id}><dt>{question.label}</dt><dd>{Array.isArray(answers[question.id]) ? answers[question.id].join(', ') || 'None' : answers[question.id] || 'None'}</dd></div>)}</dl><p className={styles.hint}>The event owner, Super Admins and explicitly authorized participant viewers can see these answers, your linked Campus+ identity, ticket status and registration time. Check-in and payment access alone do not grant access to your answers.</p>{!ticket ? <div className={styles.price}><TicketPriceBreakdown original={preview?.original_price_paise ?? pricePaise} discount={preview?.discount_paise ?? 0} payable={preview?.final_price_paise ?? pricePaise} /></div> : null}</div> : null}
      </div>
      {message ? <Notice tone="warning">{message}</Notice> : null}{error ? <Notice tone="warning">{error}</Notice> : null}{success ? <Notice tone="success">Registration details saved.</Notice> : null}{demo && demoConfirmed ? <Notice tone="success" role="status">Demo complete — the slide gesture committed the registration. In the live flow a ticket is issued here.</Notice> : null}
      <div className={styles.actions}>{step > 0 ? <IconButton type="button" variant="secondary" label="Back" icon="chevronLeft" onClick={() => changeStep(step - 1)} disabled={pending} /> : ticket ? <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Close</Button> : <span />}{slideConfirm ? <div className="min-w-0 flex-1 sm:flex-none sm:w-72"><SlideToConfirmButton key={error ? `retry-${error}` : 'confirm'} label="Slide to confirm" confirmedLabel="Registered" className="w-full" onConfirm={() => { if (pending) return; if (demo) { setDemoConfirmed(true); return; } if (formRef.current) formRef.current.requestSubmit(); }} /></div> : <Button type="submit" disabled={pending || checking}>{pending ? 'Saving…' : current.key === 'review' ? (ticket ? 'Save details' : 'Confirm registration') : 'Continue'}</Button>}</div>
    </div>
  </form>;
}
