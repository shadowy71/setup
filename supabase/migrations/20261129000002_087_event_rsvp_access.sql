-- Explicit, event-scoped access to legacy RSVP rows. This grant does not grant
-- editing, exporting, payment, referral, or check-in permissions.
create table public.event_rsvp_access (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.event_rsvp_access enable row level security;
revoke all on public.event_rsvp_access from public, anon, authenticated;
grant select on public.event_rsvp_access to authenticated;
grant all on public.event_rsvp_access to service_role;

-- Security definer avoids recursive RLS and only answers for the caller.
create function public.can_view_event_rsvps(p_event uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(public.is_active_user() and (
    public.has_role('super_admin') or
    exists (select 1 from public.events e where e.id = p_event and e.created_by = public.current_profile_id()) or
    exists (select 1 from public.event_rsvp_access a where a.event_id = p_event and a.user_id = public.current_profile_id())
  ), false);
$$;
revoke all on function public.can_view_event_rsvps(uuid) from public, anon;
grant execute on function public.can_view_event_rsvps(uuid) to authenticated;

create policy event_rsvp_access_select on public.event_rsvp_access
  for select to authenticated using (
    public.is_active_user() and (
      user_id = public.current_profile_id() or public.has_role('super_admin') or
      exists (select 1 from public.events e where e.id = event_id and e.created_by = public.current_profile_id())
    )
  );

-- An assigned viewer must also be able to open the event dashboard for a
-- draft event; this does not permit editing the event.
create policy events_select_rsvp_viewer on public.events
  for select to authenticated using (public.can_view_event_rsvps(id));

drop policy event_registrations_select_owner on public.event_registrations;
create policy event_registrations_select_assigned on public.event_registrations
  for select to authenticated using (public.can_view_event_rsvps(event_id));

-- Only the owner or super admin can change access. Username is resolved on the
-- server; it never changes the recipient's Campus+ roles or account type.
create function public.set_event_rsvp_access(p_event uuid, p_username text, p_grant boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare actor uuid := public.current_profile_id(); recipient uuid; changed integer;
begin
  if actor is null or not public.is_active_user() or not (
    public.has_role('super_admin') or exists(select 1 from public.events where id = p_event and created_by = actor)
  ) then raise exception 'Not permitted' using errcode = '42501'; end if;
  if p_grant is null or p_username is null or length(p_username) > 40 then
    raise exception 'Invalid request' using errcode = '22023';
  end if;
  select id into recipient from public.profiles where username = lower(btrim(p_username));
  if recipient is null then raise exception 'User not found' using errcode = '22023'; end if;
  if p_grant then
    insert into public.event_rsvp_access(event_id, user_id, granted_by)
      values(p_event, recipient, actor) on conflict do nothing;
  else
    delete from public.event_rsvp_access where event_id = p_event and user_id = recipient;
  end if;
  get diagnostics changed = row_count;
  if changed > 0 then
    insert into public.audit_logs(actor_user_id, action, target_type, target_id, metadata)
    values(actor, case when p_grant then 'event_rsvp_access_granted' else 'event_rsvp_access_revoked' end,
      'event', p_event, jsonb_build_object('user_id', recipient, 'permission', 'view_rsvps'));
  end if;
end $$;
revoke all on function public.set_event_rsvp_access(uuid, text, boolean) from public, anon;
grant execute on function public.set_event_rsvp_access(uuid, text, boolean) to authenticated;
select public.backup_sync_triggers();
