import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { Card, Notice, PageHeader } from '@/components/ui';
import { ActionForm } from '@/components/forms/ActionForm';
import { saveEventReferral } from '@/lib/actions/event-referrals';

export const metadata = { title: 'Event referral codes' };
const dateValue = (value) => value ? new Date(value).toISOString().replace('.000Z', 'Z') : '';
export default async function EventReferrals({ params, searchParams }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();
  await requireUser();
  const db = await getServerClient();
  const { data: allowed, error: permissionError } = await db.rpc('has_event_permission', { p_event: id, p_permission: 'manage_referrals' });
  if (permissionError || !allowed) notFound();
  const [event, referrals, stats] = await Promise.all([
    db.from('events').select('title').eq('id', id).maybeSingle(),
    db.from('event_referral_codes').select('id,code,discount_type,discount_value,minimum_amount_paise,max_redemptions,per_participant_limit,eligible_participants,valid_from,valid_until,active').eq('event_id', id).order('created_at', { ascending: false }).limit(200),
    db.rpc('event_referral_stats', { p_event: id }),
  ]);
  if (event.error || !event.data) notFound();
  const query = await searchParams;
  const editId = String(query?.edit || '');
  if (editId && !UUID_REGEX.test(editId)) notFound();
  const editing = editId ? (referrals.data || []).find((row) => row.id === editId) : null;
  if (editId && !editing && !referrals.error) notFound();
  const path = `/campus/events/${id}/referrals`;
  const statsById = new Map((stats.data || []).map((row) => [row.referral_id, row]));
  return <div className="flex flex-col gap-4">
    <PageHeader title="Referral codes" description={event.data.title} back={{ href: `/campus/events/${id}`, label: 'Event' }} />
    <Notice tone="warning">Codes can be redeemed for authenticated PCCOE ticket registrations. Paid registrations remain pending; payments and entry passes are not available yet.</Notice>
    {referrals.error ? <Notice tone="warning">Referral codes could not be loaded. Please try again.</Notice> : <>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-semibold">{editing ? `Edit ${editing.code}` : 'Create a code'}</h2>
        <p className="text-sm text-muted">Leave the code blank when creating to generate a random one. Fixed discounts and minimum amounts use paise: 100 paise = ₹1. Percentage discounts use whole percentages.</p>
        <ActionForm key={editing?.id || 'new'} action={saveEventReferral} hidden={{ event_id: id, id: editing?.id || '' }} submitLabel={editing ? 'Save code' : 'Create code'} redirectTo={path} resetOnSuccess={false} fields={[
          { name: 'code', label: 'Code', maxLength: 32, defaultValue: editing?.code || '', placeholder: editing ? '' : 'Generate automatically' },
          { name: 'discount_type', label: 'Discount type', type: 'select', defaultValue: editing?.discount_type || 'none', options: [{ value: 'none', label: 'Tracking only' }, { value: 'fixed', label: 'Fixed amount in paise' }, { value: 'percentage', label: 'Percentage' }] },
          { name: 'discount_value', label: 'Discount value', type: 'number', min: 0, max: 100000000, step: '1', required: true, defaultValue: editing?.discount_value ?? 0 },
          { name: 'minimum_amount_paise', label: 'Minimum registration amount (paise)', type: 'number', min: 0, max: 100000000, step: '1', defaultValue: editing?.minimum_amount_paise ?? 0 },
          { name: 'max_redemptions', label: 'Maximum redemptions (optional)', type: 'number', min: 1, max: 1000000, step: '1', defaultValue: editing?.max_redemptions ?? '' },
          { name: 'per_participant_limit', label: 'Maximum uses per participant', type: 'number', min: 1, max: 1000, step: '1', required: true, defaultValue: editing?.per_participant_limit ?? 1 },
          { name: 'eligible_participants', label: 'Eligible participants', type: 'select', defaultValue: editing?.eligible_participants || 'both', options: [{ value: 'both', label: 'PCCOE and external' }, { value: 'pccoe', label: 'PCCOE only' }, { value: 'external', label: 'External only' }] },
          { name: 'valid_from', label: 'Valid from (optional)', hint: 'Use a timezone, e.g. 2027-01-01T10:00+05:30.', defaultValue: dateValue(editing?.valid_from) },
          { name: 'valid_until', label: 'Valid until (optional)', hint: 'Use a timezone, e.g. 2027-01-31T18:00+05:30.', defaultValue: dateValue(editing?.valid_until) },
          { name: 'active', label: 'Active', type: 'checkbox', defaultChecked: editing?.active ?? true },
        ]} />
        {editing ? <Link href={path} className="text-sm underline">Cancel editing</Link> : null}
      </Card>
      <Card className="flex flex-col gap-2 p-4">
        <h2 className="font-semibold">Configured codes</h2>
        <p className="text-2xs text-muted">Showing up to 200 codes. Active uses include pending-payment reservations; cancellations and expiry release uses.</p>
        {referrals.data?.length ? <ul className="flex flex-col gap-2">{referrals.data.map((row) => <li key={row.id} className="text-sm">
          <Link href={`${path}?edit=${row.id}`} className="font-semibold underline">{row.code}</Link> · {row.active ? 'Active' : 'Inactive'} · {row.discount_type === 'none' ? 'Tracking only' : row.discount_type === 'percentage' ? `${row.discount_value}%` : `${row.discount_value} paise`} · {stats.error ? 'Usage unavailable' : `${statsById.get(row.id)?.active_uses || 0} active uses · ${statsById.get(row.id)?.cancelled_uses || 0} cancelled`}
        </li>)}</ul> : <p className="text-sm text-muted">No referral codes configured.</p>}
      </Card>
    </>}
  </div>;
}
