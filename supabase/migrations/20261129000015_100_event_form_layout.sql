-- Presentation preference only; questionnaire and registration authorization are unchanged.
alter table public.event_ticket_settings add column form_layout text not null default 'classic'
  check (form_layout in ('classic','ghost'));

create function public.set_event_form_layout(p_event uuid,p_layout text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id();
begin
  if actor is null or not public.is_active_user() or not exists(select 1 from public.events e where e.id=p_event and (e.created_by=actor or public.has_role('super_admin'))) then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if p_layout is null or p_layout not in ('classic','ghost') then raise exception 'Invalid form layout' using errcode='22023'; end if;
  update public.event_ticket_settings set form_layout=p_layout,updated_at=clock_timestamp() where event_id=p_event;
  if not found then raise exception 'Save ticket settings first' using errcode='22023'; end if;
  insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(actor,'event_form_layout_updated','event',p_event,jsonb_build_object('layout',p_layout));
end $$;
revoke all on function public.set_event_form_layout(uuid,text) from public,anon;
grant execute on function public.set_event_form_layout(uuid,text) to authenticated;
