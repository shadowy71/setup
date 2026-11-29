import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { PageHeader, Card, Notice } from '@/components/ui';
import { ActionForm } from '@/components/forms/ActionForm';
import { manageEventRsvp } from '@/lib/actions/event-access';

export const metadata = { title: 'Event RSVPs' };

export default async function EventRegistrations({ params }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();
  const user = await requireUser();
  const db = await getServerClient();
  const { data: allowed, error: accessError } = await db.rpc('can_view_event_rsvps', { p_event: id });
  if (accessError || !allowed) notFound();
  const { data: canExport } = await db.rpc('has_event_permission', { p_event: id, p_permission: 'export_registrations' });
  const [{ data: tickets, error: ticketsError }, { data: extraAnswers, error: extraError }, { data: questionSettings, error: questionError }] = await Promise.all([
    db.rpc('event_ticket_answers', { p_event: id }),
    db.rpc('event_ticket_custom_answers', { p_event: id }),
    db.from('event_ticket_settings').select('custom_questions').eq('event_id', id).maybeSingle(),
  ]);
  const extras = new Map((extraAnswers || []).map((row) => [row.ticket_id, row.custom_answers]));
  const { data: canManage } = await db.rpc('has_event_permission', { p_event: id, p_permission: 'manage_rsvps' });
  const { data: event } = await db.from('events').select('id,title,created_by').eq('id', id).maybeSingle();
  if (!event) notFound();
  const isOwner = event.created_by === user.profile.id || user.roles.some((role) => role === 'super_admin' || role?.key === 'super_admin');
  const { data: rows, error } = await db.from('event_registrations')
    .select('id,user_id,status,note,created_at').eq('event_id', id).order('created_at', { ascending: false }).limit(200);
  const ids = [...new Set([...(rows || []), ...(tickets || [])].map((row) => row.user_id))];
  const { data: profiles, error: profileError } = ids.length
    ? await db.from('public_profiles').select('id,username,display_name').in('id', ids)
    : { data: [], error: null };
  const names = new Map((profiles || []).map((profile) => [profile.id, profile]));
  return <div className="flex flex-col gap-4">
    <PageHeader title="Event RSVPs" description={event.title} back={{ href: `/campus/events/${id}`, label: 'Event' }} />
    <Notice tone="neutral">These are legacy RSVPs, not confirmed tickets or payments. Only the event owner, Super Admins and explicitly assigned viewers can access them.</Notice>
    {error || profileError ? <Notice tone="warning">The RSVP list could not be loaded. Please try again.</Notice> : <Card className="p-4">
      <h2 className="font-semibold">RSVPs</h2>
      <p className="text-2xs text-muted">Showing up to 200 most recent RSVPs.</p>
      {rows?.length ? <ul className="mt-3 flex flex-col gap-3">{rows.map((row) => <li key={row.id} className="text-sm">
        <strong>{names.get(row.user_id)?.display_name || names.get(row.user_id)?.username || 'Unavailable profile'}</strong> · {row.status.replaceAll('_', ' ')}
        {row.note ? <p className="whitespace-pre-wrap text-muted">{row.note}</p> : null}
        <p className="text-2xs text-muted">{new Date(row.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
        {canManage ? <ActionForm action={manageEventRsvp} hidden={{ event_id: id, registration_id: row.id }} submitLabel="Update RSVP" resetOnSuccess={false} fields={[
          { name: 'status', label: 'RSVP status', type: 'select', defaultValue: row.status, options: [{ value: 'going', label: 'Going' }, { value: 'interested', label: 'Interested' }, { value: 'not_going', label: 'Not going' }] },
        ]} /> : null}
      </li>)}</ul> : <p className="text-sm text-muted">No RSVPs yet.</p>}
    </Card>}
    {canExport ? <form method="post" action={`/api/events/${id}/participants/export`}><button type="submit" className="btn btn-secondary">Download participants CSV</button><p className="text-2xs text-muted">Includes ticket registrations and legacy RSVPs as separate rows, including cancelled and expired entries. Contains private answers; handle securely. Maximum 10,000 rows.</p></form> : null}
    <Card className="p-4">
      <h2 className="font-semibold">Ticket registrations</h2>
      <p className="text-2xs text-muted">Questionnaire answers are private to authorized RSVP viewers. Showing up to 200 active tickets.</p>
      {ticketsError || extraError || questionError ? <Notice tone="warning">Ticket registrations could not be loaded.</Notice> : tickets?.length ? <ul className="mt-3 flex flex-col gap-3">{tickets.map((ticket) => <li key={ticket.ticket_id} className="text-sm"><strong>{ticket.registration_answers?.name || names.get(ticket.user_id)?.display_name || names.get(ticket.user_id)?.username || 'Unavailable profile'}</strong> · {ticket.status.replaceAll('_', ' ')}<p className="text-muted">Campus+ account: @{names.get(ticket.user_id)?.username || 'unavailable'}</p>{ticket.registration_answers ? <><p>{ticket.registration_answers.college}</p>{ticket.registration_answers.note ? <p className="whitespace-pre-wrap">{ticket.registration_answers.note}</p> : null}</> : <p className="text-muted">No questionnaire answers provided.</p>}{(questionSettings?.custom_questions || []).map((q) => <p key={q.id} className="whitespace-pre-wrap"><strong>{q.label}: </strong>{Array.isArray(extras.get(ticket.ticket_id)?.[q.id]) ? extras.get(ticket.ticket_id)[q.id].join(', ') || 'Not answered' : extras.get(ticket.ticket_id)?.[q.id] || 'Not answered'}</p>)}<p className="text-2xs text-muted">{new Date(ticket.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p></li>)}</ul> : <p className="text-sm text-muted">No active ticket registrations yet.</p>}
    </Card>
    {isOwner ? <Link href={`/campus/events/${id}/edit`} className="text-sm underline">Manage event access</Link> : null}
    <Link href={`/campus/events/${id}`} className="text-sm underline">Back to event</Link>
  </div>;
}
