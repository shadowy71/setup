-- Confirmed-ticket credentials, distinct from the legacy RSVP system.
-- Only security-definer functions may read bearer credentials.
create table public.event_ticket_passes (
  ticket_id uuid primary key references public.ticket_registrations(id) on delete cascade,
  credential text not null unique,
  issued_at timestamptz not null default clock_timestamp(),
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles(id) on delete set null,
  check ((checked_in_at is null) = (checked_in_by is null))
);
alter table public.event_ticket_passes enable row level security;
revoke all on public.event_ticket_passes from public,anon,authenticated;
grant all on public.event_ticket_passes to service_role;

-- Lazy issuance covers both old and new confirmed registrations without ever
-- issuing a credential for a pending payment. The event lock orders issuance
-- against cancellation and check-in.
create function public.get_own_event_pass(p_event uuid,p_ticket uuid)
returns table(credential text,checked_in_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); target public.ticket_registrations%rowtype;
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  perform 1 from public.event_ticket_settings where event_id=p_event for update;
  select * into target from public.ticket_registrations where id=p_ticket and event_id=p_event and user_id=actor for update;
  if not found or target.status <> 'confirmed' then return; end if;
  insert into public.event_ticket_passes(ticket_id,credential)
  values(target.id,'cp1_'||replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''))
  on conflict(ticket_id) do nothing;
  return query select p.credential,p.checked_in_at from public.event_ticket_passes p where p.ticket_id=target.id;
end $$;
revoke all on function public.get_own_event_pass(uuid,uuid) from public,anon;
grant execute on function public.get_own_event_pass(uuid,uuid) to authenticated;

create function public.check_in_event_ticket(p_event uuid,p_credential text)
returns table(result text,participant text,checked_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); t public.ticket_registrations%rowtype; pass public.event_ticket_passes%rowtype; timestamp_now timestamptz;
begin
  if not public.has_event_permission(p_event,'manage_checkin') then raise exception 'Not permitted' using errcode='42501'; end if;
  if p_credential is null or p_credential !~ '^cp1_[0-9a-f]{64}$' then return query select 'invalid'::text,null::text,null::timestamptz; return; end if;
  perform 1 from public.event_ticket_settings where event_id=p_event for update;
  select tr.* into t from public.ticket_registrations tr join public.event_ticket_passes ep on ep.ticket_id=tr.id
    where ep.credential=p_credential and tr.event_id=p_event for update of tr;
  if not found then return query select 'invalid'::text,null::text,null::timestamptz; return; end if;
  select * into pass from public.event_ticket_passes where ticket_id=t.id for update;
  if t.status <> 'confirmed' then return query select t.status,null::text,null::timestamptz; return; end if;
  if pass.checked_in_at is not null then return query select 'already_checked_in'::text,null::text,pass.checked_in_at; return; end if;
  timestamp_now:=clock_timestamp();
  update public.event_ticket_passes set checked_in_at=timestamp_now,checked_in_by=actor where ticket_id=t.id;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(actor,'event_ticket_checked_in','event',p_event,jsonb_build_object('ticket_id',t.id,'checked_in_at',timestamp_now));
  return query select 'checked_in'::text,(select display_name from public.profiles where id=t.user_id),timestamp_now;
end $$;
revoke all on function public.check_in_event_ticket(uuid,text) from public,anon;
grant execute on function public.check_in_event_ticket(uuid,text) to authenticated;
-- Include check-in state in the existing encrypted backup capture. Credentials are bearer secrets.
select public.backup_sync_triggers();
