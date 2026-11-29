-- Optional external price; NULL preserves the existing shared price for all events.
alter table public.event_ticket_settings add column external_price_paise integer
  check (external_price_paise is null or external_price_paise between 0 and 100000000);

-- Update both prices atomically under the existing settings lock and authorization.
create function public.save_event_ticket_settings_college_pricing(p_event uuid,p_open boolean,p_deadline timestamptz,p_capacity integer,p_price integer,p_external_price integer)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if p_external_price is not null and (p_external_price<0 or p_external_price>100000000) then raise exception 'Invalid external price' using errcode='22023'; end if;
  perform public.save_event_ticket_settings(p_event,p_open,p_deadline,p_capacity,p_price);
  update public.event_ticket_settings set external_price_paise=p_external_price where event_id=p_event;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(public.current_profile_id(),'event_external_price_updated','event',p_event,jsonb_build_object('external_price_paise',p_external_price));
end $$;
revoke all on function public.save_event_ticket_settings_college_pricing(uuid,boolean,timestamptz,integer,integer,integer) from public,anon;
grant execute on function public.save_event_ticket_settings_college_pricing(uuid,boolean,timestamptz,integer,integer,integer) to authenticated;

create or replace function public.register_event_ticket(p_event uuid,p_referral text default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); config public.event_ticket_settings%rowtype;
  ref public.event_referral_codes%rowtype; previous uuid; reservation_count integer; uses integer; participant_uses integer;
  participant_kind text; discount integer:=0; final_price integer; snap jsonb; result uuid; normalized text:=nullif(upper(btrim(p_referral)),'');
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  select case when pp.account_type='student' and c.slug='pccoe' and c.is_active then 'pccoe'
              when pp.account_type='visitor' and u.email_confirmed_at is not null then 'external' end
    into participant_kind from public.profile_private pp
    join auth.users u on u.id=pp.auth_user_id
    left join public.colleges c on c.id=pp.college_id
    where pp.profile_id=actor and pp.profile_completed;
  if participant_kind is null then raise exception 'An eligible PCCOE or verified visitor account is required' using errcode='42501'; end if;
  -- One row lock serializes admission, cancellation, settings and referral uses
  -- for this event. The referral row also locks against concurrent edits.
  select * into config from public.event_ticket_settings where event_id=p_event for update;
  if not found then raise exception 'Ticket registration unavailable' using errcode='22023'; end if;
  if participant_kind='external' and not config.allow_external then raise exception 'External registration is disabled' using errcode='42501'; end if;
  if participant_kind='external' then config.price_paise:=coalesce(config.external_price_paise,config.price_paise); end if;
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
       ref.eligible_participants not in (participant_kind,'both') or config.price_paise<ref.minimum_amount_paise then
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

create or replace function public.preview_event_ticket_price(p_event uuid,p_referral text default null)
returns table(original_price_paise integer,discount_paise integer,final_price_paise integer,discount_type text)
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); participant_kind text; config public.event_ticket_settings%rowtype;
  ref public.event_referral_codes%rowtype; discount integer:=0; uses integer; participant_uses integer;
  normalized text:=nullif(upper(btrim(p_referral)),'');
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  select case when pp.account_type='student' and c.slug='pccoe' and c.is_active then 'pccoe'
              when pp.account_type='visitor' and u.email_confirmed_at is not null then 'external' end
    into participant_kind from public.profile_private pp join auth.users u on u.id=pp.auth_user_id
    left join public.colleges c on c.id=pp.college_id where pp.profile_id=actor and pp.profile_completed;
  select * into config from public.event_ticket_settings where event_id=p_event;
  if participant_kind is null or (participant_kind='external' and not coalesce(config.allow_external,false)) then
    raise exception 'Not permitted' using errcode='42501'; end if;
  if participant_kind='external' then config.price_paise:=coalesce(config.external_price_paise,config.price_paise); end if;
  if config.event_id is null or not config.registration_open or (config.deadline is not null and config.deadline<=clock_timestamp())
    or not exists(select 1 from public.events where id=p_event and status='published') then
    raise exception 'Ticket registration is closed' using errcode='22023'; end if;
  if normalized is not null then
    if normalized !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$' then raise exception 'Invalid referral code' using errcode='22023'; end if;
    select * into ref from public.event_referral_codes where event_id=p_event and code=normalized;
    if not found or not ref.active or (ref.valid_from is not null and ref.valid_from>clock_timestamp()) or
       (ref.valid_until is not null and ref.valid_until<=clock_timestamp()) or
       ref.eligible_participants not in (participant_kind,'both') or config.price_paise<ref.minimum_amount_paise then
       raise exception 'Referral code is invalid or unavailable' using errcode='22023'; end if;
    select count(*),count(*) filter(where user_id=actor) into uses,participant_uses from public.ticket_registrations
      where referral_id=ref.id and (status='confirmed' or (status='pending_payment' and expires_at>clock_timestamp()));
    if (ref.max_redemptions is not null and uses>=ref.max_redemptions) or participant_uses>=ref.per_participant_limit then
      raise exception 'Referral redemption limit reached' using errcode='22023'; end if;
    discount:=case ref.discount_type when 'fixed' then least(config.price_paise,ref.discount_value)
      when 'percentage' then floor(config.price_paise::numeric*ref.discount_value/100)::integer else 0 end;
  end if;
  return query select config.price_paise,discount,config.price_paise-discount,coalesce(ref.discount_type,'none');
end $$;
