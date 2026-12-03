import { FilterDisclosure } from '@/components/filters/FilterDisclosure';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { Card, Notice, PageHeader } from '@/components/ui';

export const metadata = { title: 'Event dashboard' };
export default async function EventDashboard({ params, searchParams }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();
  await requireUser();
  const db = await getServerClient();
  const [dashboard, edit, rsvps, referrals, checkin, payments, event, summary, settings] = await Promise.all([
    db.rpc('has_event_permission', { p_event: id, p_permission: 'view_dashboard' }),
    db.rpc('has_event_permission', { p_event: id, p_permission: 'edit_event' }),
    db.rpc('has_event_permission', { p_event: id, p_permission: 'view_rsvps' }),
    db.rpc('has_event_permission', { p_event: id, p_permission: 'manage_referrals' }),
    db.rpc('has_event_permission', { p_event: id, p_permission: 'manage_checkin' }),
    db.rpc('has_event_permission', { p_event: id, p_permission: 'view_payments' }),
    db.from('events').select('title').eq('id', id).maybeSingle(),
    db.rpc('event_ticket_summary', { p_event: id }),
    db.from('event_ticket_settings').select('capacity,registration_open').eq('event_id', id).maybeSingle(),
  ]);
  if (dashboard.error || !dashboard.data || event.error || !event.data) notFound();
  const filter = String((await searchParams)?.status || 'all');
  const statuses = ['confirmed', 'pending_payment', 'expired', 'cancelled'];
  const selected = statuses.includes(filter) ? filter : 'all';
  const counts = new Map((summary.data || []).map((row) => [row.status, Number(row.total)]));
  const active = (counts.get('confirmed') || 0) + (counts.get('pending_payment') || 0);
  return <div className="flex flex-col gap-4">
    <PageHeader title="Event dashboard" description={event.data.title} back={{ href: `/campus/events/${id}`, label: 'Event' }} />
    <Notice tone="neutral">Dashboard access alone does not grant access to participant information. Participant exports require both RSVP viewing and export permissions. Payment details require a separate grant. Ticket registrations are separate from RSVPs.</Notice>
    <Card className="flex flex-col gap-2 p-4">
      <h2 className="font-semibold">Ticket registration counts</h2>
      {(settings.error || summary.error) ? <p className="text-sm text-muted">Ticket capacity unavailable.</p> : settings.data ? <p className="text-sm text-muted">{settings.data.registration_open ? 'Open' : 'Closed'} · {settings.data.capacity ? `${Math.max(0, settings.data.capacity - active)} of ${settings.data.capacity} places available` : 'No capacity limit'}</p> : <p className="text-sm text-muted">Ticket registration is not configured.</p>}
      <FilterDisclosure active={selected !== 'all'}><form><label className="text-sm">Filter by status <select name="status" defaultValue={selected} className="control control-select"><option value="all">All</option>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label> <button className="btn btn-secondary btn-sm" type="submit">Apply</button></form></FilterDisclosure>
      {summary.error ? <Notice tone="warning">Ticket counts could not be loaded.</Notice> : <ul className="text-sm">{statuses.filter((status) => selected === 'all' || status === selected).map((status) => <li key={status}>{status.replaceAll('_', ' ')}: {counts.get(status) || 0}</li>)}</ul>}
    </Card>
    <Card className="flex flex-col gap-2 p-4">
      {payments.data && !payments.error ? <Link className="underline" href={`/campus/events/${id}/payments`}>View payments</Link> : null}
      {checkin.data && !checkin.error ? <a className="underline" href={`/campus/events/${id}/check-in`}>Check in tickets</a> : null}
      {edit.data && !edit.error ? <Link className="underline" href={`/campus/events/${id}/edit`}>Edit event</Link> : null}
      {rsvps.data && !rsvps.error ? <Link className="underline" href={`/campus/events/${id}/registrations`}>View RSVPs and participants</Link> : null}
      {referrals.data && !referrals.error ? <Link className="underline" href={`/campus/events/${id}/referrals`}>Manage referral codes</Link> : null}
      {!edit.data && !rsvps.data && !referrals.data && !checkin.data && !payments.data ? <p className="text-sm text-muted">No additional event capabilities are assigned to you.</p> : null}
    </Card>
  </div>;
}
