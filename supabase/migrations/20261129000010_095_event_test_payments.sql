-- Test-mode payment boundary. Only service-role RPCs can write provider facts.
create table public.event_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.ticket_registrations(id) on delete restrict,
  event_id uuid not null references public.events(id) on delete restrict,
  receipt text not null unique,
  order_id text unique,
  amount_paise integer not null check(amount_paise>0),
  state text not null default 'creating' check(state in ('creating','ready','captured','refund_required')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);
create table public.event_payment_records (
  payment_id text primary key,
  attempt_id uuid not null references public.event_payment_attempts(id) on delete restrict,
  order_id text not null,
  amount_paise integer not null check(amount_paise>0),
  currency text not null,
  provider_status text not null,
  outcome text not null check(outcome in ('pending','failed','confirmed','refund_required')),
  reason text,
  reconciliation_status text not null default 'open' check(reconciliation_status in ('open','reviewed')),
  registration_status text not null,
  updated_at timestamptz not null default clock_timestamp()
);
create table public.event_payment_webhooks (
  event_id text primary key,
  event_type text not null,
  order_id text not null,
  payment_id text not null,
  received_at timestamptz not null default clock_timestamp()
);
alter table public.event_payment_attempts enable row level security;
alter table public.event_payment_records enable row level security;
alter table public.event_payment_webhooks enable row level security;
revoke all on public.event_payment_attempts,public.event_payment_records,public.event_payment_webhooks from public,anon,authenticated;
grant all on public.event_payment_attempts,public.event_payment_records,public.event_payment_webhooks to service_role;

alter table public.ticket_registrations add column verified_payment_id text unique references public.event_payment_records(payment_id) on delete restrict;
alter table public.ticket_registrations drop constraint ticket_registration_lifecycle;
alter table public.ticket_registrations add constraint ticket_registration_lifecycle check (
 (status='confirmed' and cancelled_at is null and expired_at is null and
   ((final_price_paise=0 and expires_at is null and verified_payment_id is null) or
    (final_price_paise>0 and expires_at is not null and verified_payment_id is not null))) or
 (status='pending_payment' and final_price_paise>0 and cancelled_at is null and expires_at is not null and expired_at is null and verified_payment_id is null) or
 (status='cancelled' and cancelled_at is not null and expired_at is null) or
 (status='expired' and final_price_paise>0 and cancelled_at is null and expires_at is not null and expired_at is not null and verified_payment_id is null)
);

-- Return creator=true only to the transaction that reserved the unique attempt.
-- A lost create response remains 'creating' for operator reconciliation: never
-- blindly create a second order or reuse an ambiguous idempotency receipt.
create function public.prepare_event_payment(p_ticket uuid,p_actor uuid)
returns table(attempt_id uuid,receipt text,amount_paise integer,order_id text,creator boolean)
language plpgsql security definer set search_path=public,pg_temp as $$
declare t public.ticket_registrations%rowtype; a public.event_payment_attempts%rowtype; target uuid;
begin
  select event_id into target from public.ticket_registrations where id=p_ticket and user_id=p_actor;
  if target is null then raise exception 'Registration unavailable' using errcode='22023'; end if;
  perform 1 from public.event_ticket_settings where event_id=target for update;
  perform public.expire_event_ticket_reservations_locked(target);
  select * into t from public.ticket_registrations where id=p_ticket and user_id=p_actor for update;
  if t.status<>'pending_payment' or t.expires_at<=clock_timestamp() then raise exception 'Reservation is not payable' using errcode='22023'; end if;
  select * into a from public.event_payment_attempts where ticket_id=p_ticket;
  if found then
    if a.state in ('captured','refund_required') then raise exception 'Payment requires organizer review' using errcode='22023'; end if;
    return query select a.id,a.receipt,a.amount_paise,a.order_id,false; return;
  end if;
  insert into public.event_payment_attempts(ticket_id,event_id,receipt,amount_paise)
    values(t.id,t.event_id,'cp_'||replace(t.id::text,'-',''),t.final_price_paise) returning * into a;
  return query select a.id,a.receipt,a.amount_paise,a.order_id,true;
end $$;
revoke all on function public.prepare_event_payment(uuid,uuid) from public,anon,authenticated;
grant execute on function public.prepare_event_payment(uuid,uuid) to service_role;

create function public.bind_event_payment_order(p_attempt uuid,p_order text,p_amount integer,p_receipt text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.event_payment_attempts%rowtype; t public.ticket_registrations%rowtype; target uuid;
begin
  select event_id into target from public.event_payment_attempts where id=p_attempt;
  if target is null then raise exception 'Attempt unavailable' using errcode='22023'; end if;
  perform 1 from public.event_ticket_settings where event_id=target for update;
  select * into a from public.event_payment_attempts where id=p_attempt for update;
  if p_order !~ '^order_[A-Za-z0-9]+$' or a.amount_paise<>p_amount or a.receipt<>p_receipt or (a.order_id is not null and a.order_id<>p_order) then
    raise exception 'Order mismatch' using errcode='22023'; end if;
  update public.event_payment_attempts set order_id=p_order,state=case when state='creating' then 'ready' else state end,updated_at=clock_timestamp() where id=a.id;
  select * into t from public.ticket_registrations where id=a.ticket_id;
  return t.status='pending_payment' and t.expires_at>clock_timestamp();
end $$;
revoke all on function public.bind_event_payment_order(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.bind_event_payment_order(uuid,text,integer,text) to service_role;

-- Provider API evidence must be checked by the service before invoking this RPC.
-- Event-first locking serializes this with expiry, cancellation and admission.
create function public.record_verified_event_payment(p_order text,p_payment text,p_amount integer,p_currency text,p_status text,p_webhook_id text default null,p_event_type text default null)
returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.event_payment_attempts%rowtype; t public.ticket_registrations%rowtype; prior public.event_payment_records%rowtype;
  target uuid; outcome text; reason text;
begin
  if p_order !~ '^order_[A-Za-z0-9]+$' or p_payment !~ '^pay_[A-Za-z0-9]+$' or p_status not in ('created','authorized','captured','failed') or p_amount is null or p_amount<=0 or p_currency is null then
    raise exception 'Invalid payment evidence' using errcode='22023'; end if;
  select event_id into target from public.event_payment_attempts where order_id=p_order;
  if target is null then raise exception 'Unknown order' using errcode='22023'; end if;
  perform 1 from public.event_ticket_settings where event_id=target for update;
  select * into a from public.event_payment_attempts where order_id=p_order for update;
  perform public.expire_event_ticket_reservations_locked(target);
  select * into t from public.ticket_registrations where id=a.ticket_id for update;
  if p_webhook_id is not null then
    if length(p_webhook_id)>200 or p_webhook_id='' or p_event_type is null or length(p_event_type)>100 then raise exception 'Invalid event' using errcode='22023'; end if;
    insert into public.event_payment_webhooks(event_id,event_type,order_id,payment_id) values(p_webhook_id,p_event_type,p_order,p_payment) on conflict do nothing;
    if not found then
      if not exists(select 1 from public.event_payment_webhooks where event_id=p_webhook_id and event_type=p_event_type and order_id=p_order and payment_id=p_payment) then raise exception 'Conflicting webhook event' using errcode='22023'; end if;
      return 'duplicate';
    end if;
  end if;
  select * into prior from public.event_payment_records where payment_id=p_payment for update;
  if found and (prior.attempt_id<>a.id or prior.order_id<>p_order) then raise exception 'Payment belongs to another order' using errcode='22023'; end if;
  if found and prior.outcome in ('confirmed','refund_required') then return prior.outcome; end if;
  if p_status='captured' then
    if p_currency<>'INR' or p_amount<>a.amount_paise or p_amount<>t.final_price_paise then outcome:='refund_required'; reason:='amount_or_currency_mismatch';
    elsif t.status='confirmed' and t.verified_payment_id=p_payment then outcome:='confirmed';
    elsif t.status<>'pending_payment' or t.expires_at<=clock_timestamp() then outcome:='refund_required'; reason:='reservation_'||t.status;
    elsif a.state='captured' then outcome:='refund_required'; reason:='another_payment_confirmed';
    else outcome:='confirmed'; end if;
  elsif p_status='failed' then outcome:='failed'; else outcome:='pending'; end if;
  insert into public.event_payment_records(payment_id,attempt_id,order_id,amount_paise,currency,provider_status,outcome,reason,registration_status)
  values(p_payment,a.id,p_order,p_amount,p_currency,p_status,outcome,reason,t.status)
  on conflict(payment_id) do update set provider_status=excluded.provider_status,outcome=excluded.outcome,reason=excluded.reason,registration_status=excluded.registration_status,updated_at=clock_timestamp();
  if outcome='confirmed' and t.status='pending_payment' then
    update public.ticket_registrations set status='confirmed',verified_payment_id=p_payment where id=t.id;
    update public.event_payment_attempts set state='captured',updated_at=clock_timestamp() where id=a.id;
  elsif outcome='refund_required' then
    update public.event_payment_attempts set state=case when state='captured' then state else 'refund_required' end,updated_at=clock_timestamp() where id=a.id;
  end if;
  if outcome in ('confirmed','refund_required') then
    insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
      values(null,'event_payment_'||outcome,'event',target,jsonb_build_object('ticket_id',t.id,'payment_id',p_payment,'order_id',p_order,'reason',reason));
  end if;
  return outcome;
end $$;
revoke all on function public.record_verified_event_payment(text,text,integer,text,text,text,text) from public,anon,authenticated;
grant execute on function public.record_verified_event_payment(text,text,integer,text,text,text,text) to service_role;

-- Avoid silently cancelling a captured paid ticket without a refund workflow.
create or replace function public.cancel_event_ticket(p_ticket uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); target uuid; t public.ticket_registrations%rowtype;
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  select event_id into target from public.ticket_registrations where id=p_ticket and user_id=actor;
  if target is null then raise exception 'Registration not found' using errcode='22023'; end if;
  perform 1 from public.event_ticket_settings where event_id=target for update;
  perform public.expire_event_ticket_reservations_locked(target);
  select * into t from public.ticket_registrations where id=p_ticket and user_id=actor for update;
  if t.status='confirmed' and t.verified_payment_id is not null then raise exception 'Contact the event organizer about paid ticket cancellation' using errcode='22023'; end if;
  update public.ticket_registrations set status='cancelled',cancelled_at=now() where id=p_ticket and user_id=actor and status in ('confirmed','pending_payment');
end $$;

create function public.event_payment_admin_list(p_event uuid)
returns table(ticket_id uuid,order_id text,payment_id text,amount_paise integer,currency text,provider_status text,outcome text,reason text,registration_status text,reconciliation_status text,updated_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.has_event_permission(p_event,'view_payments') then raise exception 'Not permitted' using errcode='42501'; end if;
  return query select a.ticket_id,a.order_id,r.payment_id,coalesce(r.amount_paise,a.amount_paise),coalesce(r.currency,'INR'),coalesce(r.provider_status,a.state),coalesce(r.outcome,'pending'),r.reason,r.registration_status,r.reconciliation_status,coalesce(r.updated_at,a.updated_at)
   from public.event_payment_attempts a left join public.event_payment_records r on r.attempt_id=a.id where a.event_id=p_event order by coalesce(r.updated_at,a.updated_at) desc limit 500;
end $$;
revoke all on function public.event_payment_admin_list(uuid) from public,anon;
grant execute on function public.event_payment_admin_list(uuid) to authenticated;
create function public.mark_event_payment_reviewed(p_event uuid,p_payment text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id();
begin
  if not public.has_event_permission(p_event,'manage_payments') then raise exception 'Not permitted' using errcode='42501'; end if;
  perform 1 from public.event_ticket_settings where event_id=p_event for update;
  update public.event_payment_records r set reconciliation_status='reviewed',updated_at=clock_timestamp()
    from public.event_payment_attempts a where r.attempt_id=a.id and a.event_id=p_event and r.payment_id=p_payment and r.outcome='refund_required' and r.reconciliation_status='open';
  if found then insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(actor,'event_payment_exception_reviewed','event',p_event,jsonb_build_object('payment_id',p_payment)); end if;
end $$;
revoke all on function public.mark_event_payment_reviewed(uuid,text) from public,anon;
grant execute on function public.mark_event_payment_reviewed(uuid,text) to authenticated;
select public.backup_sync_triggers();
