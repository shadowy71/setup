-- Separate ticket lifecycle. No external identity or payment confirmation is
-- accepted here; legacy event_registrations and its capacity trigger are untouched.
create table public.event_ticket_settings (
  event_id uuid primary key references public.events(id) on delete cascade,
  registration_open boolean not null default false,
  deadline timestamptz,
  capacity integer check (capacity between 1 and 100000),
  price_paise integer not null default 0 check (price_paise between 0 and 100000000),
  updated_at timestamptz not null default now()
);
alter table public.event_ticket_settings enable row level security;
revoke all on public.event_ticket_settings from public,anon,authenticated;
grant select on public.event_ticket_settings to authenticated;
grant all on public.event_ticket_settings to service_role;
create policy event_ticket_settings_read on public.event_ticket_settings for select to authenticated
using (exists(select 1 from public.events e where e.id=event_id and e.status='published') or public.is_event_team_member(event_id));

create table public.ticket_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  status text not null check(status in ('confirmed','pending_payment','cancelled')),
  original_price_paise integer not null check(original_price_paise>=0),
  discount_paise integer not null check(discount_paise>=0 and discount_paise<=original_price_paise),
  final_price_paise integer not null check(final_price_paise=original_price_paise-discount_paise),
  referral_id uuid references public.event_referral_codes(id) on delete restrict,
  referral_snapshot jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancelled_at timestamptz,
  check ((referral_id is null and referral_snapshot is null and discount_paise=0) or
         (referral_id is not null and referral_snapshot is not null)),
  check ((status='confirmed' and final_price_paise=0 and cancelled_at is null) or
         (status='pending_payment' and final_price_paise>0 and cancelled_at is null) or
         (status='cancelled' and cancelled_at is not null))
);
create unique index ticket_registrations_one_active on public.ticket_registrations(event_id,user_id) where status in ('confirmed','pending_payment');
create index ticket_registrations_event_status_idx on public.ticket_registrations(event_id,status);
create index ticket_registrations_referral_idx on public.ticket_registrations(referral_id,status);
create trigger ticket_registrations_touch before update on public.ticket_registrations for each row execute function public.touch_updated_at();
alter table public.ticket_registrations enable row level security;
revoke all on public.ticket_registrations from public,anon,authenticated;
grant select on public.ticket_registrations to authenticated;
grant all on public.ticket_registrations to service_role;
create policy ticket_registrations_own on public.ticket_registrations for select to authenticated
using (user_id=public.current_profile_id() and public.is_active_user());

-- Owner and Super Admin alone can modify price/capacity; editors cannot use
-- their ordinary content edit permission to change financial configuration.
create function public.save_event_ticket_settings(p_event uuid,p_open boolean,p_deadline timestamptz,p_capacity integer,p_price integer)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); existing integer;
begin
  if actor is null or not public.is_active_user() or not exists(select 1 from public.events where id=p_event and (created_by=actor or public.has_role('super_admin'))) then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if p_open is null or p_price is null or p_price<0 or p_price>100000000 or (p_capacity is not null and (p_capacity<1 or p_capacity>100000)) then
    raise exception 'Invalid ticket settings' using errcode='22023';
  end if;
  insert into public.event_ticket_settings(event_id) values(p_event) on conflict do nothing;
  perform 1 from public.event_ticket_settings where event_id=p_event for update;
  select count(*) into existing from public.ticket_registrations where event_id=p_event and status in ('confirmed','pending_payment');
  if p_capacity is not null and p_capacity<existing then raise exception 'Capacity is below current reservations' using errcode='22023'; end if;
  update public.event_ticket_settings set registration_open=p_open,deadline=p_deadline,capacity=p_capacity,price_paise=p_price,updated_at=now() where event_id=p_event;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
  values(actor,'event_ticket_settings_updated','event',p_event,jsonb_build_object('open',p_open,'capacity',p_capacity,'price_paise',p_price,'deadline',p_deadline));
end $$;
revoke all on function public.save_event_ticket_settings(uuid,boolean,timestamptz,integer,integer) from public,anon;
grant execute on function public.save_event_ticket_settings(uuid,boolean,timestamptz,integer,integer) to authenticated;

create function public.register_event_ticket(p_event uuid,p_referral text default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); config public.event_ticket_settings%rowtype;
  ref public.event_referral_codes%rowtype; previous uuid; reservation_count integer; uses integer; participant_uses integer;
  discount integer:=0; final_price integer; snap jsonb; result uuid; normalized text:=nullif(upper(btrim(p_referral)),'');
begin
  if actor is null or not public.is_active_user() or not exists(
    select 1 from public.profile_private pp join public.colleges c on c.id=pp.college_id
      where pp.profile_id=actor and pp.account_type='student' and pp.profile_completed and c.slug='pccoe' and c.is_active
  ) then raise exception 'Only eligible PCCOE accounts can register' using errcode='42501'; end if;
  -- One row lock serializes admission, cancellation, settings and referral uses
  -- for this event. The referral row also locks against concurrent edits.
  select * into config from public.event_ticket_settings where event_id=p_event for update;
  if not found then raise exception 'Ticket registration unavailable' using errcode='22023'; end if;
  select id into previous from public.ticket_registrations where event_id=p_event and user_id=actor and status in ('confirmed','pending_payment');
  if previous is not null then return previous; end if;
  perform 1 from public.events where id=p_event and status='published' for share;
  if not found or not config.registration_open or (config.deadline is not null and config.deadline<=now()) then
    raise exception 'Ticket registration is closed' using errcode='22023';
  end if;
  select count(*) into reservation_count from public.ticket_registrations where event_id=p_event and status in ('confirmed','pending_payment');
  if config.capacity is not null and reservation_count>=config.capacity then raise exception 'Ticket capacity is full' using errcode='22023'; end if;
  if normalized is not null then
    if normalized !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$' then raise exception 'Invalid referral code' using errcode='22023'; end if;
    select * into ref from public.event_referral_codes where event_id=p_event and code=normalized for update;
    if not found or not ref.active or (ref.valid_from is not null and ref.valid_from>now()) or (ref.valid_until is not null and ref.valid_until<=now()) or
       ref.eligible_participants not in ('pccoe','both') or config.price_paise<ref.minimum_amount_paise then
      raise exception 'Referral code is invalid or unavailable' using errcode='22023';
    end if;
    select count(*),count(*) filter (where user_id=actor) into uses,participant_uses from public.ticket_registrations
      where referral_id=ref.id and status in ('confirmed','pending_payment');
    if (ref.max_redemptions is not null and uses>=ref.max_redemptions) or participant_uses>=ref.per_participant_limit then
      raise exception 'Referral redemption limit reached' using errcode='22023';
    end if;
    discount:=case ref.discount_type when 'fixed' then least(config.price_paise,ref.discount_value)
      when 'percentage' then floor(config.price_paise::numeric*ref.discount_value/100)::integer else 0 end;
    snap:=jsonb_build_object('code',ref.code,'discount_type',ref.discount_type,'discount_value',ref.discount_value,
      'minimum_amount_paise',ref.minimum_amount_paise,'eligible_participants',ref.eligible_participants,
      'max_redemptions',ref.max_redemptions,'per_participant_limit',ref.per_participant_limit,
      'valid_from',ref.valid_from,'valid_until',ref.valid_until);
  end if;
  final_price:=config.price_paise-discount;
  insert into public.ticket_registrations(event_id,user_id,status,original_price_paise,discount_paise,final_price_paise,referral_id,referral_snapshot)
  values(p_event,actor,case when final_price=0 then 'confirmed' else 'pending_payment' end,config.price_paise,discount,final_price,ref.id,snap)
  returning id into result;
  return result;
end $$;
revoke all on function public.register_event_ticket(uuid,text) from public,anon;
grant execute on function public.register_event_ticket(uuid,text) to authenticated;

create function public.cancel_event_ticket(p_ticket uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); target uuid;
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  select event_id into target from public.ticket_registrations where id=p_ticket and user_id=actor;
  if target is null then raise exception 'Registration not found' using errcode='22023'; end if;
  perform 1 from public.event_ticket_settings where event_id=target for update;
  update public.ticket_registrations set status='cancelled',cancelled_at=now() where id=p_ticket and user_id=actor and status in ('confirmed','pending_payment');
end $$;
revoke all on function public.cancel_event_ticket(uuid) from public,anon;
grant execute on function public.cancel_event_ticket(uuid) to authenticated;

-- Aggregate-only views: no registrant identities, payment IDs or individual prices.
create function public.event_ticket_summary(p_event uuid)
returns table(status text,total bigint) language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.has_event_permission(p_event,'view_dashboard') then raise exception 'Not permitted' using errcode='42501'; end if;
  return query select t.status,count(*) from public.ticket_registrations t where t.event_id=p_event group by t.status;
end $$;
revoke all on function public.event_ticket_summary(uuid) from public,anon;
grant execute on function public.event_ticket_summary(uuid) to authenticated;

create function public.event_referral_stats(p_event uuid)
returns table(referral_id uuid,active_uses bigint,cancelled_uses bigint) language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.has_event_permission(p_event,'manage_referrals') then raise exception 'Not permitted' using errcode='42501'; end if;
  return query select t.referral_id,count(*) filter(where t.status in ('confirmed','pending_payment')),
    count(*) filter(where t.status='cancelled') from public.ticket_registrations t
    where t.event_id=p_event and t.referral_id is not null group by t.referral_id;
end $$;
revoke all on function public.event_referral_stats(uuid) from public,anon;
grant execute on function public.event_referral_stats(uuid) to authenticated;
select public.backup_sync_triggers();
