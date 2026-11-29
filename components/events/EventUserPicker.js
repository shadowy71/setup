'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input } from '@/components/ui';
import { EVENT_PERMISSIONS } from '@/lib/events-permissions';
import { searchEventPermissionUsers, setEventPermissionById } from '@/lib/actions/event-access';

export function EventUserPicker({ eventId, grants }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [searching, setSearching] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const text = query.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,40}$/.test(text) || selected) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const result = await searchEventPermissionUsers(eventId, text);
        if (!cancelled) {
          setResults(result.ok ? result.users : []);
          setMessage(result.ok ? (result.users.length ? '' : 'No matching users.') : result.error);
          setSearching(false);
        }
      } catch {
        if (!cancelled) { setMessage('Search failed. Please try again.'); setSearching(false); }
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [eventId, query, selected]);

  const assigned = new Set(grants.filter((grant) => grant.user_id === selected?.id).map((grant) => grant.permission));
  async function changePermission(permission, grant) {
    if (!selected || pending) return;
    setPending(true); setMessage('');
    try {
      const result = await setEventPermissionById(eventId, selected.id, permission, grant);
      if (!result.ok) setMessage(result.error || 'Could not update access.');
      else { setMessage('Access updated.'); router.refresh(); }
    } catch { setMessage('Could not update access.'); }
    finally { setPending(false); }
  }

  return <div className="flex flex-col gap-3">
    <div>
      <label htmlFor="event-user-search" className="text-sm font-semibold">Find a Campus+ user by username</label>
      <Input id="event-user-search" value={query} maxLength={40} autoComplete="off" disabled={pending}
        placeholder="Type at least 3 characters" onChange={(event) => {
          setQuery(event.target.value); setSelected(null); setResults([]); setSearching(false); setMessage('');
        }} />
      <p className="text-2xs text-muted">Username prefix search; up to 10 results. Email addresses are not shown.</p>
    </div>
    {searching ? <p role="status" className="text-sm text-muted">Searching…</p> : null}
    {!selected && results.length ? <ul aria-label="Matching Campus+ users" className="flex flex-col gap-1">
      {results.map((user) => <li key={user.id}><button type="button" className="text-left text-sm underline" onClick={() => {
        setSelected(user); setResults([]); setQuery(user.username); setMessage('');
      }}>{user.display_name || user.username} · @{user.username}</button></li>)}
    </ul> : null}
    {selected ? <section className="flex flex-col gap-2" aria-label={`Permissions for ${selected.username}`}>
      <p className="text-sm font-semibold">Selected: {selected.display_name || selected.username} · @{selected.username}</p>
      <p className="text-2xs text-muted">Each capability is independent. Only the event owner or a Super Admin can change access.</p>
      <ul className="flex flex-col gap-2">
        {EVENT_PERMISSIONS.map(([key, label]) => <li key={key} className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{label} · {assigned.has(key) ? 'Granted' : 'Not granted'}</span>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => changePermission(key, !assigned.has(key))}>
            {assigned.has(key) ? `Revoke ${label}` : `Grant ${label}`}
          </Button>
        </li>)}
      </ul>
    </section> : null}
    {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
  </div>;
}
