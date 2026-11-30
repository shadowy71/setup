'use server';
import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { errors, fromPostgresError, toActionError } from '@/lib/errors';

function positiveInteger(input, max, optional = false) {
  const value = String(input ?? '').trim();
  if (optional && !value) return null;
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > max || (optional && Number(value) < 1)) throw errors.validation('Enter a valid whole number.');
  return Number(value);
}
function dateOrNull(input) {
  const text = String(input ?? '').trim();
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/i.test(text) || !Number.isFinite(Date.parse(text))) throw errors.validation('Use a date, time and timezone, for example 2027-01-01T18:00+05:30.');
  return new Date(text).toISOString();
}
export async function saveTicketSettings(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || ''); if (!UUID_REGEX.test(event)) throw errors.validation();
    const capacity = positiveInteger(formData.get('capacity'), 100000, true);
    const price = positiveInteger(formData.get('price_paise'), 100000000);
    const externalInput = String(formData.get('external_price_paise') ?? '').trim();
    const externalPrice = externalInput ? positiveInteger(externalInput, 100000000) : null;
    const deadline = dateOrNull(formData.get('deadline'));
    const db = await getServerClient();
    const { error } = await db.rpc('save_event_ticket_settings_college_pricing', { p_event: event, p_open: formData.has('registration_open'), p_deadline: deadline, p_capacity: capacity, p_price: price, p_external_price: externalPrice });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}`); revalidatePath(`/campus/events/${event}/edit`);
    return { ok: true };
  } catch (error) { return toActionError(error, 'Could not save ticket settings.'); }
}
function registrationAnswers(formData) {
  const name = String(formData.get('name') || '').trim();
  const college = String(formData.get('college') || '').trim();
  const note = String(formData.get('note') || '').trim();
  if (!name || name.length > 100 || !college || college.length > 120 || note.length > 500) throw errors.validation('Please check your registration answers.');
  return { p_name: name, p_college: college, p_note: note };
}
function customAnswers(formData) {
  const raw = String(formData.get('custom_answers') || '{}');
  if (raw.length > 20000) throw errors.validation('Answers are too long.');
  try { const value = JSON.parse(raw); if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error(); return value; }
  catch { throw errors.validation('Please check your answers.'); }
}
export async function saveEventQuestions(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || ''); if (!UUID_REGEX.test(event)) throw errors.validation();
    const raw = String(formData.get('questions') || '[]'); if (raw.length > 30000) throw errors.validation('Questions are too long.');
    let questions; try { questions = JSON.parse(raw); } catch { throw errors.validation('Invalid questions.'); }
    const db = await getServerClient(); const { error } = await db.rpc('save_event_questions', { p_event: event, p_questions: questions });
    if (error) throw fromPostgresError(error); revalidatePath(`/campus/events/${event}`); revalidatePath(`/campus/events/${event}/edit`); return { ok: true };
  } catch (error) { return toActionError(error, 'Could not save questions.'); }
}
export async function registerEventTicket(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || ''); const referral = String(formData.get('referral') || '').trim().toUpperCase();
    if (!UUID_REGEX.test(event) || (referral && !/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(referral))) throw errors.validation('Check the referral code.');
    const answers = registrationAnswers(formData);
    const db = await getServerClient(); const { data, error } = await db.rpc('register_event_ticket_questionnaire', { p_event: event, p_referral: referral || null, ...answers, p_answers: customAnswers(formData) });
    if (error) throw fromPostgresError(error); if (!data) throw errors.internal();
    revalidatePath(`/campus/events/${event}`); return { ok: true, id: data };
  } catch (error) { return toActionError(error, 'Could not register.'); }
}
export async function updateTicketAnswers(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const ticket = String(formData.get('ticket_id') || ''); const event = String(formData.get('event_id') || '');
    if (!UUID_REGEX.test(ticket) || !UUID_REGEX.test(event)) throw errors.validation();
    const answers = registrationAnswers(formData); const db = await getServerClient();
    const { error } = await db.rpc('update_event_questionnaire', { p_ticket: ticket, ...answers, p_answers: customAnswers(formData) });
    if (error) throw fromPostgresError(error); revalidatePath(`/campus/events/${event}`); return { ok: true };
  } catch (error) { return toActionError(error, 'Could not update registration details.'); }
}
export async function cancelEventTicket(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const ticket = String(formData.get('ticket_id') || ''); const event = String(formData.get('event_id') || '');
    if (!UUID_REGEX.test(ticket) || !UUID_REGEX.test(event)) throw errors.validation();
    const db = await getServerClient(); const { error } = await db.rpc('cancel_event_ticket', { p_ticket: ticket });
    if (error) throw fromPostgresError(error); revalidatePath(`/campus/events/${event}`); return { ok: true };
  } catch (error) { return toActionError(error, 'Could not cancel.'); }
}
export async function saveExternalTicketEligibility(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || ''); if (!UUID_REGEX.test(event)) throw errors.validation();
    const db = await getServerClient();
    const { error } = await db.rpc('set_event_external_registration', { p_event: event, p_allowed: formData.has('allow_external') });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}`); revalidatePath(`/campus/events/${event}/edit`);
    return { ok: true };
  } catch (error) { return toActionError(error, 'Could not save participant eligibility.'); }
}
export async function previewTicketPrice(event, referral) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    event = String(event || ''); referral = String(referral || '').trim().toUpperCase();
    if (!UUID_REGEX.test(event) || (referral && !/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(referral))) throw errors.validation('Check the referral code.');
    const db = await getServerClient();
    const { data, error } = await db.rpc('preview_event_ticket_price', { p_event: event, p_referral: referral || null });
    if (error) throw fromPostgresError(error);
    if (!data?.[0]) throw errors.internal();
    return { ok: true, preview: data[0] };
  } catch (error) { return toActionError(error, 'Could not preview the price.'); }
}

export async function saveEventFormLayout(formData) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || ''); const layout = String(formData.get('form_layout') || '');
    if (!UUID_REGEX.test(event) || !['classic', 'ghost'].includes(layout)) throw errors.validation('Choose a valid form layout.');
    const db = await getServerClient(); const { error } = await db.rpc('set_event_form_layout', { p_event: event, p_layout: layout });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}`); revalidatePath(`/campus/events/${event}/edit`);
    return { ok: true };
  } catch (error) { return toActionError(error, 'Could not save the form layout.'); }
}
