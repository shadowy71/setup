-- Organizer-defined questionnaire additions. Existing name/college/note remain
-- intact. Questionnaire definitions lock once any ticket has been registered.
alter table public.event_ticket_settings add column custom_questions jsonb not null default '[]'::jsonb;
alter table public.ticket_registrations add column custom_answers jsonb not null default '{}'::jsonb;

create function public.validate_event_questions(p_questions jsonb) returns void
language plpgsql immutable set search_path=public,pg_temp as $$
declare q jsonb; o jsonb; ids text[]:='{}'; options text[]; typ text; n integer;
begin
  if jsonb_typeof(p_questions)<>'array' or jsonb_array_length(p_questions)>20 then raise exception 'Invalid questions' using errcode='22023'; end if;
  for q in select value from jsonb_array_elements(p_questions) loop
    if jsonb_typeof(q)<>'object' or q - array['id','label','type','required','options','min_length','max_length'] <> '{}'::jsonb
      or jsonb_typeof(q->'id') is distinct from 'string' or (q->>'id') !~ '^q_[a-z0-9]{8,32}$'
      or q->>'id'=any(ids) or jsonb_typeof(q->'label') is distinct from 'string' or length(btrim(q->>'label')) not between 1 and 140
      or jsonb_typeof(q->'required') is distinct from 'boolean' or jsonb_typeof(q->'type') is distinct from 'string'
      or q->>'type' not in ('short','paragraph','single','multiple','dropdown') then raise exception 'Invalid question' using errcode='22023'; end if;
    ids:=array_append(ids,q->>'id'); typ:=q->>'type';
    if typ in ('short','paragraph') then
      if q ? 'options' or jsonb_typeof(q->'min_length') is distinct from 'number' or jsonb_typeof(q->'max_length') is distinct from 'number'
        or (q->>'min_length') !~ '^[0-9]{1,3}$' or (q->>'max_length') !~ '^[0-9]{1,3}$' then raise exception 'Invalid text limits' using errcode='22023'; end if;
      if (q->>'max_length')::int not between 1 and 500 or (q->>'min_length')::int > (q->>'max_length')::int then raise exception 'Invalid text limits' using errcode='22023'; end if;
    else
      if q ? 'min_length' or q ? 'max_length' or jsonb_typeof(q->'options') is distinct from 'array' then raise exception 'Invalid choices' using errcode='22023'; end if;
      n:=jsonb_array_length(q->'options'); if n<2 or n>20 then raise exception 'Choose between 2 and 20 options' using errcode='22023'; end if;
      options:='{}';
      for o in select value from jsonb_array_elements(q->'options') loop
        if jsonb_typeof(o)<>'string' or length(btrim(o#>>'{}')) not between 1 and 80 or (o#>>'{}')<>btrim(o#>>'{}') or (o#>>'{}')=any(options) then raise exception 'Invalid choices' using errcode='22023'; end if;
        options:=array_append(options,o#>>'{}');
      end loop;
    end if;
  end loop;
end $$;

create function public.validate_event_custom_answers(p_questions jsonb,p_answers jsonb) returns void
language plpgsql immutable set search_path=public,pg_temp as $$
declare q jsonb; a jsonb; v jsonb; typ text; key text; allowed text[]:='{}'; present boolean;
begin
  if p_answers is null or jsonb_typeof(p_answers)<>'object' or pg_column_size(p_answers)>20000 then raise exception 'Invalid answers' using errcode='22023'; end if;
  for q in select value from jsonb_array_elements(p_questions) loop
    key:=q->>'id'; typ:=q->>'type'; allowed:=array_append(allowed,key); a:=p_answers->key;
    present:=a is not null and a<>'null'::jsonb and a<>'""'::jsonb and a<>'[]'::jsonb;
    if present and jsonb_typeof(a)='string' and btrim(a#>>'{}')='' then present:=false; end if;
    if not present then if (q->>'required')::boolean then raise exception 'Please answer all required questions' using errcode='22023'; end if; continue; end if;
    if typ in ('short','paragraph') then
      if jsonb_typeof(a)<>'string' then raise exception 'Invalid answer' using errcode='22023'; end if;
      if length(btrim(a#>>'{}'))<(q->>'min_length')::int or length(a#>>'{}')>(q->>'max_length')::int then raise exception 'Answer length is invalid' using errcode='22023'; end if;
    elsif typ in ('single','dropdown') then
      if jsonb_typeof(a)<>'string' or not (q->'options' @> jsonb_build_array(a)) then raise exception 'Invalid option' using errcode='22023'; end if;
    else
      if jsonb_typeof(a)<>'array' or jsonb_array_length(a)>20 then raise exception 'Invalid options' using errcode='22023'; end if;
      for v in select value from jsonb_array_elements(a) loop
        if jsonb_typeof(v)<>'string' or not (q->'options' @> jsonb_build_array(v)) then raise exception 'Invalid option' using errcode='22023'; end if;
      end loop;
      if (select count(*) from jsonb_array_elements(a))<>(select count(distinct value) from jsonb_array_elements(a)) then raise exception 'Duplicate option' using errcode='22023'; end if;
    end if;
  end loop;
  if p_answers - allowed <> '{}'::jsonb then raise exception 'Unknown question' using errcode='22023'; end if;
end $$;
revoke all on function public.validate_event_questions(jsonb) from public,anon,authenticated;
revoke all on function public.validate_event_custom_answers(jsonb,jsonb) from public,anon,authenticated;

create function public.save_event_questions(p_event uuid,p_questions jsonb) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id();
begin
  if actor is null or not public.is_active_user() or not exists(select 1 from public.events e where e.id=p_event and (e.created_by=actor or public.has_role('super_admin'))) then raise exception 'Not permitted' using errcode='42501'; end if;
  perform public.validate_event_questions(p_questions);
  perform 1 from public.event_ticket_settings where event_id=p_event for update;
  if not found then raise exception 'Save ticket settings first' using errcode='22023'; end if;
  if exists(select 1 from public.ticket_registrations where event_id=p_event) then raise exception 'Questions are locked after the first registration' using errcode='22023'; end if;
  update public.event_ticket_settings set custom_questions=p_questions where event_id=p_event;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata) values(actor,'event_questions_updated','event',p_event,jsonb_build_object('question_count',jsonb_array_length(p_questions)));
end $$;
revoke all on function public.save_event_questions(uuid,jsonb) from public,anon;
grant execute on function public.save_event_questions(uuid,jsonb) to authenticated;

-- Validate after all statements in the transaction, so the legacy registration
-- RPC cannot bypass required questions, while the new wrapper can set answers.
create function public.guard_event_custom_answers() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare questions jsonb; answers jsonb;
begin
  select s.custom_questions,t.custom_answers into questions,answers from public.ticket_registrations t join public.event_ticket_settings s on s.event_id=t.event_id where t.id=new.id;
  if found then perform public.validate_event_custom_answers(questions,answers); end if;
  return null;
end $$;
revoke all on function public.guard_event_custom_answers() from public,anon,authenticated;
create constraint trigger ticket_custom_answers_guard after insert or update of custom_answers on public.ticket_registrations deferrable initially deferred for each row execute function public.guard_event_custom_answers();

create function public.register_event_ticket_questionnaire(p_event uuid,p_referral text,p_name text,p_college text,p_note text,p_answers jsonb) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare questions jsonb; result uuid; existing uuid; actor uuid:=public.current_profile_id();
begin
  select custom_questions into questions from public.event_ticket_settings where event_id=p_event for update;
  if not found then raise exception 'Ticket registration unavailable' using errcode='22023'; end if;
  perform public.validate_event_custom_answers(questions,p_answers);
  select id into existing from public.ticket_registrations where event_id=p_event and user_id=actor and (status='confirmed' or (status='pending_payment' and expires_at>clock_timestamp()));
  result:=public.register_event_ticket_with_answers(p_event,p_referral,p_name,p_college,p_note);
  if existing is null then update public.ticket_registrations set custom_answers=p_answers where id=result and user_id=actor; end if;
  return result;
end $$;
revoke all on function public.register_event_ticket_questionnaire(uuid,text,text,text,text,jsonb) from public,anon;
grant execute on function public.register_event_ticket_questionnaire(uuid,text,text,text,text,jsonb) to authenticated;

create function public.update_event_questionnaire(p_ticket uuid,p_name text,p_college text,p_note text,p_answers jsonb) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); questions jsonb;
begin
  select s.custom_questions into questions from public.ticket_registrations t join public.event_ticket_settings s on s.event_id=t.event_id
    where t.id=p_ticket and t.user_id=actor and (t.status='confirmed' or (t.status='pending_payment' and t.expires_at>clock_timestamp()));
  if not found then raise exception 'Registration unavailable' using errcode='42501'; end if;
  perform public.validate_event_custom_answers(questions,p_answers);
  perform public.update_event_ticket_answers(p_ticket,p_name,p_college,p_note);
  update public.ticket_registrations set custom_answers=p_answers where id=p_ticket and user_id=actor;
end $$;
revoke all on function public.update_event_questionnaire(uuid,text,text,text,jsonb) from public,anon;
grant execute on function public.update_event_questionnaire(uuid,text,text,text,jsonb) to authenticated;

create function public.event_ticket_custom_answers(p_event uuid)
returns table(ticket_id uuid,custom_answers jsonb) language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if not public.has_event_permission(p_event,'view_rsvps') then raise exception 'Not permitted' using errcode='42501'; end if;
 return query select t.id,t.custom_answers from public.ticket_registrations t where t.event_id=p_event and t.status in ('confirmed','pending_payment') order by t.created_at desc limit 200;
end $$;
revoke all on function public.event_ticket_custom_answers(uuid) from public,anon;
grant execute on function public.event_ticket_custom_answers(uuid) to authenticated;

create function public.event_questions_locked(p_event uuid) returns boolean
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if not public.is_active_user() or not exists(select 1 from public.events e where e.id=p_event and (e.created_by=public.current_profile_id() or public.has_role('super_admin'))) then raise exception 'Not permitted' using errcode='42501'; end if;
 return exists(select 1 from public.ticket_registrations where event_id=p_event);
end $$;
revoke all on function public.event_questions_locked(uuid) from public,anon;
grant execute on function public.event_questions_locked(uuid) to authenticated;

-- Include questionnaire labels and responses in the existing authorized export.
create or replace function public.export_event_participants(p_event uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare result jsonb; n integer; actor uuid:=public.current_profile_id();
begin
  if actor is null or not public.has_event_permission(p_event,'view_rsvps')
     or not public.has_event_permission(p_event,'export_registrations') then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  -- One snapshot, with an explicit limit rather than silently truncating.
  with participants as (
    select 'ticket'::text as kind, t.id, t.user_id, p.username, p.display_name,
      case when t.status='pending_payment' and t.expires_at<=statement_timestamp() then 'expired' else t.status end as status,
      t.registration_answers->>'name' as name, t.registration_answers->>'college' as college,
      t.registration_answers->>'note' as note,
      (select coalesce(jsonb_agg(jsonb_build_object('question',q->>'label','answer',t.custom_answers->(q->>'id')) order by ord),'[]'::jsonb)
        from jsonb_array_elements(s.custom_questions) with ordinality as x(q,ord)) as custom_answers, t.created_at
    from public.ticket_registrations t join public.profiles p on p.id=t.user_id join public.event_ticket_settings s on s.event_id=t.event_id where t.event_id=p_event
    union all
    select 'legacy_rsvp', r.id, r.user_id, p.username, p.display_name, r.status::text,
      null::text, null::text, r.note, null::jsonb, r.created_at
    from public.event_registrations r join public.profiles p on p.id=r.user_id where r.event_id=p_event
  ), bounded as (select * from participants order by created_at, id limit 10001)
  select count(*), coalesce(jsonb_agg(to_jsonb(bounded) order by created_at,id),'[]'::jsonb)
    into n,result from bounded;
  if n>10000 then raise exception 'Export exceeds 10000 rows; contact an administrator' using errcode='54000'; end if;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(actor,'event_participants_exported','event',p_event,jsonb_build_object('row_count',n));
  return result;
end $$;
revoke all on function public.export_event_participants(uuid) from public,anon;
grant execute on function public.export_event_participants(uuid) to authenticated;
