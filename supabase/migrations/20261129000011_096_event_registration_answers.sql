-- Event-specific answers are separate from the account profile and remain private.
alter table public.ticket_registrations add column registration_answers jsonb;
alter table public.ticket_registrations add constraint ticket_registration_answers_shape check (
  registration_answers is null or (
    jsonb_typeof(registration_answers)='object' and
    registration_answers - array['name','college','note'] = '{}'::jsonb and
    jsonb_typeof(registration_answers->'name')='string' and length(btrim(registration_answers->>'name')) between 1 and 100 and
    jsonb_typeof(registration_answers->'college')='string' and length(btrim(registration_answers->>'college')) between 1 and 120 and
    jsonb_typeof(registration_answers->'note')='string' and length(registration_answers->>'note') <= 500
  ) is true
);

-- Registration and the initial answers commit together. The existing RPC owns
-- eligibility, event locks, pricing, capacity and referral calculations.
create function public.register_event_ticket_with_answers(p_event uuid,p_referral text,p_name text,p_college text,p_note text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid; answers jsonb;
begin
  if p_name is null or length(btrim(p_name)) not between 1 and 100 or p_college is null or length(btrim(p_college)) not between 1 and 120 or length(coalesce(p_note,''))>500 then
    raise exception 'Please check your registration answers' using errcode='22023'; end if;
  answers:=jsonb_build_object('name',btrim(p_name),'college',btrim(p_college),'note',btrim(coalesce(p_note,'')));
  result:=public.register_event_ticket(p_event,p_referral);
  update public.ticket_registrations set registration_answers=answers where id=result and user_id=public.current_profile_id() and registration_answers is null;
  return result;
end $$;
revoke all on function public.register_event_ticket_with_answers(uuid,text,text,text,text) from public,anon;
grant execute on function public.register_event_ticket_with_answers(uuid,text,text,text,text) to authenticated;

create function public.update_event_ticket_answers(p_ticket uuid,p_name text,p_college text,p_note text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id();
begin
  if actor is null or not public.is_active_user() then raise exception 'Not permitted' using errcode='42501'; end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 100 or p_college is null or length(btrim(p_college)) not between 1 and 120 or length(coalesce(p_note,''))>500 then raise exception 'Please check your registration answers' using errcode='22023'; end if;
  update public.ticket_registrations set registration_answers=jsonb_build_object('name',btrim(p_name),'college',btrim(p_college),'note',btrim(coalesce(p_note,'')))
    where id=p_ticket and user_id=actor and (status='confirmed' or (status='pending_payment' and expires_at>clock_timestamp()));
  if not found then raise exception 'Registration unavailable' using errcode='42501'; end if;
end $$;
revoke all on function public.update_event_ticket_answers(uuid,text,text,text) from public,anon;
grant execute on function public.update_event_ticket_answers(uuid,text,text,text) to authenticated;

-- RSVP viewers are already explicitly authorized for participant identities;
-- check-in and payment permissions alone do not disclose answers.
create function public.event_ticket_answers(p_event uuid)
returns table(ticket_id uuid,user_id uuid,status text,registration_answers jsonb,created_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.has_event_permission(p_event,'view_rsvps') then raise exception 'Not permitted' using errcode='42501'; end if;
  return query select t.id,t.user_id,t.status,t.registration_answers,t.created_at from public.ticket_registrations t where t.event_id=p_event and t.status in ('confirmed','pending_payment') order by t.created_at desc limit 200;
end $$;
revoke all on function public.event_ticket_answers(uuid) from public,anon;
grant execute on function public.event_ticket_answers(uuid) to authenticated;
