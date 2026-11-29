-- 15-minute database-clock reservations; no payment confirmation is introduced.
alter table public.ticket_registrations add column expires_at timestamptz;
alter table public.ticket_registrations add column expired_at timestamptz;
-- Existing pending reservations receive the same duration from their original creation.
update public.ticket_registrations set expires_at=created_at+interval '15 minutes' where status='pending_payment';
do $$ declare c record; begin
  for c in select conname from pg_constraint where conrelid='public.ticket_registrations'::regclass and contype='c'
    and pg_get_constraintdef(oid) like '%status%' loop
    execute format('alter table public.ticket_registrations drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.ticket_registrations add constraint ticket_registration_lifecycle check (
 (status='confirmed' and final_price_paise=0 and cancelled_at is null and expires_at is null and expired_at is null) or
 (status='pending_payment' and final_price_paise>0 and cancelled_at is null and expires_at is not null and expired_at is null) or
 (status='cancelled' and cancelled_at is not null and expired_at is null) or
 (status='expired' and final_price_paise>0 and cancelled_at is null and expires_at is not null and expired_at is not null)
);
create index ticket_reservations_expiry_idx on public.ticket_registrations(expires_at,event_id) where status='pending_payment';

-- No caller chooses an expiry: the clock starts at insertion, after the event lock.
create function public.ticket_reservation_set_expiry() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  if new.status='pending_payment' then new.expires_at:=clock_timestamp()+interval '15 minutes';
  else new.expires_at:=null; end if;
  return new;
end $$;
create trigger ticket_reservation_expiry_on_insert before insert on public.ticket_registrations for each row execute function public.ticket_reservation_set_expiry();
revoke all on function public.ticket_reservation_set_expiry() from public,anon,authenticated;

-- Caller must hold this event's settings row lock. Internal only.
create function public.expire_event_ticket_reservations_locked(p_event uuid) returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer; at_time timestamptz:=clock_timestamp();
begin
  update public.ticket_registrations set status='expired',expired_at=at_time
    where event_id=p_event and status='pending_payment' and expires_at<=at_time;
  get diagnostics n=row_count;
  if n>0 then insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(null,'ticket_reservations_expired','event',p_event,jsonb_build_object('count',n,'source','transaction','processed_at',at_time)); end if;
  return n;
end $$;
revoke all on function public.expire_event_ticket_reservations_locked(uuid) from public,anon,authenticated,service_role;

-- One event per invocation; bounded ticket updates, settings lock before tickets.
-- SKIP LOCKED permits parallel workers without waiting on a busy event.
create function public.expire_ticket_reservations_batch(p_limit integer default 100) returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare target uuid; n integer; at_time timestamptz:=clock_timestamp();
begin
  if p_limit is null or p_limit<1 or p_limit>500 then raise exception 'Invalid batch size' using errcode='22023'; end if;
  select s.event_id into target from public.event_ticket_settings s
   where exists(select 1 from public.ticket_registrations t where t.event_id=s.event_id and t.status='pending_payment' and t.expires_at<=at_time)
   order by s.event_id for update of s skip locked limit 1;
  if target is null then return 0; end if;
  with candidates as (select id from public.ticket_registrations where event_id=target and status='pending_payment' and expires_at<=at_time order by expires_at,id limit p_limit),
  changed as (update public.ticket_registrations t set status='expired',expired_at=at_time from candidates c where t.id=c.id and t.status='pending_payment' returning t.id)
  select count(*) into n from changed;
  if n>0 then insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(null,'ticket_reservations_expired','event',target,jsonb_build_object('count',n,'source','batch','processed_at',at_time)); end if;
  return n;
end $$;
revoke all on function public.expire_ticket_reservations_batch(integer) from public,anon,authenticated;
grant execute on function public.expire_ticket_reservations_batch(integer) to service_role;

create or replace function public.save_event_ticket_settings(p_event uuid,p_open boolean,p_deadline timestamptz,p_capacity integer,p_price integer)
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
  perform public.expire_event_ticket_reservations_locked(p_event);
  select count(*) into existing from public.ticket_registrations where event_id=p_event and status in ('confirmed','pending_payment');
  if p_capacity is not null and p_capacity<existing then raise exception 'Capacity is below current reservations' using errcode='22023'; end if;
  update public.event_ticket_settings set registration_open=p_open,deadline=p_deadline,capacity=p_capacity,price_paise=p_price,updated_at=now() where event_id=p_event;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
  values(actor,'event_ticket_settings_updated','event',p_event,jsonb_build_object('open',p_open,'capacity',p_capacity,'price_paise',p_price,'deadline',p_deadline));
end $$;

create or replace function public.register_event_ticket(p_event uuid,p_referral text default null)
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
  perform public.expire_event_ticket_reservations_locked(p_event);
  select id into previous from public.ticket_registrations where event_id=p_event and user_id=actor and status in ('confirmed','pending_payment');
  if previous is not null then return previous; end if;
  perform 1 from public.events where id=p_event and status='published' for share;
  if not found or not config.registration_open or (config.deadline is not null and config.deadline<=clock_timestamp()) then
    raise exception 'Ticket registration is closed' using errcode='22023';
  end if;
  select count(*) into reservation_count from public.ticket_registrations where event_id=p_event and status in ('confirmed','pending_payment');
  if config.capacity is not null and reservation_count>=config.capacity then raise exception 'Ticket capacity is full' using errcode='22023'; end if;
  if normalized is not null then
    if normalized !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$' then raise exception 'Invalid referral code' using errcode='22023'; end if;
    select * into ref from public.event_referral_codes where event_id=p_event and code=normalized for update;
    if not found or not ref.active or (ref.valid_from is not null and ref.valid_from>clock_timestamp()) or (ref.valid_until is not null and ref.valid_until<=clock_timestamp()) or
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

create or replace function public.cancel_event_ticket(p_ticket uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); target uuid;
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  select event_id into target from public.ticket_registrations where id=p_ticket and user_id=actor;
  if target is null then raise exception 'Registration not found' using errcode='22023'; end if;
  perform 1 from public.event_ticket_settings where event_id=target for update;
  perform public.expire_event_ticket_reservations_locked(target);
  update public.ticket_registrations set status='cancelled',cancelled_at=now() where id=p_ticket and user_id=actor and status in ('confirmed','pending_payment');
end $$;

create or replace function public.event_ticket_summary(p_event uuid)
returns table(status text,total bigint) language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.has_event_permission(p_event,'view_dashboard') then raise exception 'Not permitted' using errcode='42501'; end if;
  return query select case when t.status='pending_payment' and t.expires_at<=statement_timestamp() then 'expired' else t.status end,count(*) from public.ticket_registrations t where t.event_id=p_event group by 1;
end $$;

create or replace function public.event_referral_stats(p_event uuid)
returns table(referral_id uuid,active_uses bigint,cancelled_uses bigint) language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.has_event_permission(p_event,'manage_referrals') then raise exception 'Not permitted' using errcode='42501'; end if;
  return query select t.referral_id,count(*) filter(where (t.status='confirmed' or (t.status='pending_payment' and t.expires_at>statement_timestamp()))),
    count(*) filter(where t.status='cancelled') from public.ticket_registrations t
    where t.event_id=p_event and t.referral_id is not null group by t.referral_id;
end $$;

select public.backup_sync_triggers();
