import { Card, Notice } from '@/components/ui';
import { EventUserPicker } from '@/components/events/EventUserPicker';
import { EVENT_PERMISSIONS } from '@/lib/events-permissions';

// Caller renders this only for an owner or Super Admin. The RPC and RLS check
// again independently: rendering this component is not an authorization grant.
export async function EventAccess({ db, eventId }) {
  const [{ data: grants, error }, history] = await Promise.all([
    db.from('event_rsvp_access').select('user_id,permission,granted_at').eq('event_id', eventId).order('granted_at', { ascending: false }),
    db.rpc('event_permission_history', { p_event: eventId }),
  ]);
  const ids = [...new Set([...(grants || []).map((row) => row.user_id), ...(history.data || []).flatMap((row) => [row.actor_user_id, row.metadata?.user_id])].filter(Boolean))];
  const { data: profiles, error: profilesError } = ids.length
    ? await db.from('public_profiles').select('id,username,display_name').in('id', ids)
    : { data: [], error: null };
  const names = new Map((profiles || []).map((profile) => [profile.id, profile.username]));
  const labels = new Map(EVENT_PERMISSIONS);
  const display = (id) => names.get(id) ? `@${names.get(id)}` : 'Unavailable account';
  return <Card className="flex flex-col gap-3 p-4">
    <h2 className="font-semibold">Event access / team permissions</h2>
    <p className="text-sm text-muted">Search for a Campus+ user and grant or revoke individual capabilities. Only the owner and Super Admin can change access. Capabilities for future features do not enable those features.</p>
    {error || profilesError ? <Notice tone="warning">Team access could not be loaded.</Notice> : grants?.length ? <ul className="text-sm">{grants.map((grant) => <li key={`${grant.user_id}-${grant.permission}`}>{display(grant.user_id)} · {labels.get(grant.permission) || grant.permission} · granted {new Date(grant.granted_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</li>)}</ul> : <p className="text-sm text-muted">No additional event permissions assigned.</p>}
    {!error ? <EventUserPicker eventId={eventId} grants={grants || []} /> : null}
    <h3 className="text-sm font-semibold">Access history</h3>
    {history.error ? <Notice tone="warning">Access history could not be loaded.</Notice> : history.data?.length ? <ul className="text-2xs text-muted">{history.data.map((row, index) => <li key={`${row.created_at}-${index}`}>{new Date(row.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {display(row.actor_user_id)} · {row.action.includes('revoked') ? 'revoked' : 'granted'} {labels.get(row.metadata?.permission) || row.metadata?.permission} · {display(row.metadata?.user_id)}</li>)}</ul> : <p className="text-2xs text-muted">No access changes yet.</p>}
  </Card>;
}
