'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { errors, fromPostgresError, toActionError } from '@/lib/errors';

function integer(value, { min, max, optional = false }) {
  const text = String(value ?? '').trim();
  if (optional && !text) return null;
  if (!/^\d+$/.test(text)) throw errors.validation('Enter whole numbers for referral values and limits.');
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw errors.validation('A referral value or limit is out of range.');
  return parsed;
}
function timestamp(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  // Require an explicit offset so server timezone cannot alter expiry.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/i.test(text)) {
    throw errors.validation('Dates must include a time and timezone, for example 2027-01-01T10:00+05:30.');
  }
  const date = new Date(text);
  if (!Number.isFinite(date.getTime())) throw errors.validation('Enter a valid date and time.');
  return date.toISOString();
}

export async function saveEventReferral(formData) {
  try {
    const user = await getActiveUser();
    if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || '');
    const id = String(formData.get('id') || '') || null;
    const supplied = String(formData.get('code') || '').trim().toUpperCase();
    const code = supplied || (!id ? `CP${randomBytes(6).toString('hex').toUpperCase()}` : '');
    const discountType = String(formData.get('discount_type') || '');
    const eligible = String(formData.get('eligible_participants') || '');
    if (!UUID_REGEX.test(event) || (id && !UUID_REGEX.test(id)) || !/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code) ||
      !['none', 'fixed', 'percentage'].includes(discountType) || !['both', 'pccoe', 'external'].includes(eligible)) {
      throw errors.validation('Check the referral code, discount type and eligibility.');
    }
    const value = integer(formData.get('discount_value'), { min: 0, max: 100000000 });
    if ((discountType === 'none' && value !== 0) || (discountType === 'percentage' && (value < 1 || value > 100)) || (discountType === 'fixed' && value < 1)) {
      throw errors.validation('Tracking codes require zero; percentage discounts must be 1–100, and fixed discounts must be positive.');
    }
    const min = integer(formData.get('minimum_amount_paise') || '0', { min: 0, max: 100000000 });
    const max = integer(formData.get('max_redemptions'), { min: 1, max: 1000000, optional: true });
    const perParticipant = integer(formData.get('per_participant_limit') || '1', { min: 1, max: 1000 });
    const from = timestamp(formData.get('valid_from'));
    const until = timestamp(formData.get('valid_until'));
    if (from && until && Date.parse(until) <= Date.parse(from)) throw errors.validation('The expiry must be after the start time.');
    const db = await getServerClient();
    const { data, error } = await db.rpc('save_event_referral_code', {
      p_event: event, p_id: id, p_code: code, p_discount_type: discountType,
      p_discount_value: value, p_minimum_amount_paise: min, p_max_redemptions: max,
      p_per_participant_limit: perParticipant, p_eligible_participants: eligible,
      p_valid_from: from, p_valid_until: until, p_active: formData.has('active'),
    });
    if (error) throw fromPostgresError(error, { unique: 'This code already exists for the event.' });
    if (!data) throw errors.internal();
    revalidatePath(`/campus/events/${event}/referrals`);
    return { ok: true, id: data };
  } catch (error) { return toActionError(error, 'Could not save the referral code.'); }
}
