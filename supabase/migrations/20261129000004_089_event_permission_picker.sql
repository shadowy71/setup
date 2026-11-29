-- The picker is available only to the owner or a Super Admin of the event.
-- Prefix-only, minimum three characters, bounded results, public identity only.
create function public.search_event_permission_users(p_event uuid, p_query text)
returns table(id uuid, username text, display_name text)
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare q text := lower(btrim(p_query));
begin
  if not public.is_active_user() or not exists(select 1 from public.events e
    where e.id=p_event and (e.created_by=public.current_profile_id() or public.has_role('super_admin'))) then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if q is null or q !~ '^[a-z0-9_]{3,40}$' then
    raise exception 'Enter at least three username characters' using errcode='22023';
  end if;
  return query select p.id,p.username,p.display_name from public.profiles p
    where p.username like replace(q,'_','!_') || '%' escape '!'
    order by p.username limit 10;
end $$;
revoke all on function public.search_event_permission_users(uuid,text) from public,anon;
grant execute on function public.search_event_permission_users(uuid,text) to authenticated;

-- All writes use immutable profile IDs, including the backwards-compatible
-- username-based RPC. Primary key makes repeated grants idempotent.
create function public.set_event_permission_by_id(p_event uuid,p_user uuid,p_permission text,p_grant boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid := public.current_profile_id(); changed integer;
begin
  if actor is null or not public.is_active_user() or not exists(select 1 from public.events e
    where e.id=p_event and (e.created_by=actor or public.has_role('super_admin'))) then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if p_user is null or p_grant is null or p_permission is null or p_permission not in (
    'view_dashboard','edit_event','view_rsvps','manage_rsvps','manage_referrals',
    'view_payments','manage_payments','manage_checkin','export_registrations','manage_event_access'
  ) then raise exception 'Invalid request' using errcode='22023'; end if;
  if p_user=actor then raise exception 'Cannot change your own event grants' using errcode='42501'; end if;
  if not exists(select 1 from public.profiles where id=p_user) then
    raise exception 'User not found' using errcode='22023';
  end if;
  if p_grant then
    insert into public.event_rsvp_access(event_id,user_id,permission,granted_by)
      values(p_event,p_user,p_permission,actor) on conflict do nothing;
  else
    delete from public.event_rsvp_access where event_id=p_event and user_id=p_user and permission=p_permission;
  end if;
  get diagnostics changed = row_count;
  if changed > 0 then
    insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(actor,case when p_grant then 'event_permission_granted' else 'event_permission_revoked' end,
      'event',p_event,jsonb_build_object('user_id',p_user,'permission',p_permission));
  end if;
end $$;
revoke all on function public.set_event_permission_by_id(uuid,uuid,text,boolean) from public,anon;
grant execute on function public.set_event_permission_by_id(uuid,uuid,text,boolean) to authenticated;

create or replace function public.set_event_permission(p_event uuid,p_username text,p_permission text,p_grant boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare recipient uuid;
begin
  if not public.is_active_user() or not exists(select 1 from public.events e where e.id=p_event
    and (e.created_by=public.current_profile_id() or public.has_role('super_admin'))) then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if p_username is null or length(p_username)>40 then raise exception 'Invalid request' using errcode='22023'; end if;
  select id into recipient from public.profiles where username=lower(btrim(p_username));
  if recipient is null then raise exception 'User not found' using errcode='22023'; end if;
  perform public.set_event_permission_by_id(p_event,recipient,p_permission,p_grant);
end $$;

-- A community draft cannot be made visible as completed to bypass review.
-- Preserve the rest of the 088 field-allowlist exactly.
create or replace function public.guard_event_editor_fields() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if public.is_trusted_writer() or public.has_role('super_admin') then return new; end if;
  if old.created_by=public.current_profile_id() then
    if not old.is_official and old.status not in ('published','completed') and new.status in ('published','completed') then
      raise exception 'Student submissions require review' using errcode='42501';
    end if;
    return new;
  end if;
  if (to_jsonb(new) - array['title','description','starts_on','ends_on','start_time','end_time','location','organizer','registration_info','registration_url','category','updated_at','updated_by','search_vector'])
     is distinct from
     (to_jsonb(old) - array['title','description','starts_on','ends_on','start_time','end_time','location','organizer','registration_info','registration_url','category','updated_at','updated_by','search_vector'])
     or (new.updated_by is distinct from old.updated_by and new.updated_by is distinct from public.current_profile_id()) then
    raise exception 'This event field requires owner access' using errcode='42501';
  end if;
  return new;
end $$;
