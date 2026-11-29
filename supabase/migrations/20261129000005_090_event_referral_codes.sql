-- Event-specific referral configuration only. Legacy RSVPs remain unchanged.
-- Redemption and registration are deliberately unavailable until the atomic
-- ticket-registration lifecycle exists; no public user can read these rows.
create table public.event_referral_codes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  discount_type text not null check (discount_type in ('none','fixed','percentage')),
  -- Fixed values are integer paise; percentage values are whole percentages.
  discount_value integer not null default 0 check (discount_value >= 0),
  minimum_amount_paise integer not null default 0 check (minimum_amount_paise between 0 and 100000000),
  max_redemptions integer check (max_redemptions between 1 and 1000000),
  per_participant_limit integer not null default 1 check (per_participant_limit between 1 and 1000),
  eligible_participants text not null default 'both' check (eligible_participants in ('pccoe','external','both')),
  valid_from timestamptz,
  valid_until timestamptz,
  active boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete restrict,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(event_id,code),
  check (valid_from is null or valid_until is null or valid_until > valid_from),
  check ((discount_type='none' and discount_value=0) or
         (discount_type='percentage' and discount_value between 1 and 100) or
         (discount_type='fixed' and discount_value between 1 and 100000000))
);
create index event_referral_codes_event_idx on public.event_referral_codes(event_id,created_at desc);
create trigger event_referral_codes_touch before update on public.event_referral_codes
  for each row execute function public.touch_updated_at();
alter table public.event_referral_codes enable row level security;
revoke all on public.event_referral_codes from public,anon,authenticated;
grant select on public.event_referral_codes to authenticated;
grant all on public.event_referral_codes to service_role;
create policy event_referral_codes_select_manager on public.event_referral_codes
  for select to authenticated using (public.has_event_permission(event_id,'manage_referrals'));

-- All writes pass through this function: event scope is rechecked for every
-- call, direct writes are revoked, and edits cannot move a code between events.
create function public.save_event_referral_code(
  p_event uuid, p_id uuid, p_code text, p_discount_type text,
  p_discount_value integer, p_minimum_amount_paise integer,
  p_max_redemptions integer, p_per_participant_limit integer,
  p_eligible_participants text, p_valid_from timestamptz,
  p_valid_until timestamptz, p_active boolean
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid := public.current_profile_id(); result uuid; normalized text := upper(btrim(p_code));
begin
  if actor is null or not public.has_event_permission(p_event,'manage_referrals') then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if normalized is null or normalized !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'
    or p_discount_type is null or p_discount_type not in ('none','fixed','percentage')
    or p_discount_value is null or p_minimum_amount_paise is null or p_per_participant_limit is null
    or p_eligible_participants is null or p_eligible_participants not in ('pccoe','external','both')
    or p_active is null then raise exception 'Invalid referral configuration' using errcode='22023'; end if;
  if p_id is null then
    insert into public.event_referral_codes(event_id,code,discount_type,discount_value,minimum_amount_paise,
      max_redemptions,per_participant_limit,eligible_participants,valid_from,valid_until,active,created_by,updated_by)
    values(p_event,normalized,p_discount_type,p_discount_value,p_minimum_amount_paise,
      p_max_redemptions,p_per_participant_limit,p_eligible_participants,p_valid_from,p_valid_until,p_active,actor,actor)
    returning id into result;
  else
    update public.event_referral_codes set code=normalized,discount_type=p_discount_type,discount_value=p_discount_value,
      minimum_amount_paise=p_minimum_amount_paise,max_redemptions=p_max_redemptions,
      per_participant_limit=p_per_participant_limit,eligible_participants=p_eligible_participants,
      valid_from=p_valid_from,valid_until=p_valid_until,active=p_active,updated_by=actor
    where id=p_id and event_id=p_event returning id into result;
    if result is null then raise exception 'Referral code not found' using errcode='22023'; end if;
  end if;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
  values(actor,case when p_id is null then 'event_referral_created' else 'event_referral_updated' end,
    'event',p_event,jsonb_build_object('referral_id',result));
  return result;
end $$;
revoke all on function public.save_event_referral_code(uuid,uuid,text,text,integer,integer,integer,integer,text,timestamptz,timestamptz,boolean) from public,anon;
grant execute on function public.save_event_referral_code(uuid,uuid,text,text,integer,integer,integer,integer,text,timestamptz,timestamptz,boolean) to authenticated;
select public.backup_sync_triggers();
