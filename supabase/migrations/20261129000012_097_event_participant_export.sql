-- A private, auditable export. Both independent capabilities are required:
-- an old reserved export grant alone must not expose participant information.
create function public.export_event_participants(p_event uuid)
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
      t.registration_answers->>'note' as note, t.created_at
    from public.ticket_registrations t join public.profiles p on p.id=t.user_id where t.event_id=p_event
    union all
    select 'legacy_rsvp', r.id, r.user_id, p.username, p.display_name, r.status::text,
      null::text, null::text, r.note, r.created_at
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
