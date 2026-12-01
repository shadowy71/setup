-- Edit role mappings only through an attributable, guarded database function.
-- Existing mappings are left untouched. In particular, visitors and Super
-- Admins are not editable here; individual external access uses migration 081.
revoke insert, update, delete, truncate, references, trigger on public.role_permissions from anon, authenticated;
drop policy if exists role_permissions_manage on public.role_permissions;
-- Definitions determine the privilege hierarchy and must not be modified to
-- bypass the editor, or deleted to cascade away protected mappings. Operators
-- and service maintenance retain their existing access.
revoke insert, update, delete, truncate, references, trigger on public.roles, public.permissions from anon, authenticated;
drop policy if exists roles_manage on public.roles;
drop policy if exists permissions_manage on public.permissions;

create function public.admin_set_role_permission(p_role text, p_permission text, p_granted boolean)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_actor uuid := public.current_profile_id();
  v_group text;
  v_count integer;
  v_student_permissions constant text[] := array[
    'create_posts','create_comments','react_content','create_polls','send_messages','use_random_chat','use_gifs',
    'create_communities','create_marketplace_listing','create_gigs','create_housing_post','create_ride_post',
    'submit_resources','submit_opportunities','create_projects','create_lost_found','create_team_posts',
    'create_study_posts','submit_events','rsvp_events','join_clubs','report_content','block_users',
    'rate_users','manage_own_profile','manage_own_content'
  ];
begin
  if v_actor is null or not coalesce(public.is_active_user(), false)
     or not coalesce(public.has_role('super_admin'), false)
     or not coalesce(public.has_permission('manage_role_authority'), false)
     or not coalesce(public.has_permission('manage_permissions'), false) then
    raise exception 'Only an active Super Admin with role authority can edit permissions.' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('student','moderator','admin') or p_granted is null then
    raise exception 'This role cannot be edited here.' using errcode = '22023';
  end if;
  select group_name into v_group from public.permissions where key = p_permission;
  if not found or not exists (select 1 from public.roles where key = p_role) then
    raise exception 'Unknown role or permission.' using errcode = '22023';
  end if;
  -- Prevent privilege escalation and preserve external identity boundaries.
  -- Revocation is always permitted for these three editable roles; additions
  -- are limited to capabilities appropriate to their level.
  if p_granted and (
    (p_role = 'student' and not (p_permission = any(v_student_permissions)))
    or (p_role = 'moderator' and (v_group in ('Administration','Platform') or p_permission = 'view_random_sessions'))
    or p_permission in ('manage_role_authority','manage_colleges','manage_backups')
  ) then
    raise exception 'This permission cannot be granted to that role.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_role || ':' || p_permission, 0));
  if p_granted then
    insert into public.role_permissions(role_key, permission_key, granted_by)
      values (p_role, p_permission, v_actor) on conflict do nothing;
  else
    delete from public.role_permissions where role_key = p_role and permission_key = p_permission;
  end if;
  get diagnostics v_count = row_count;
  if v_count > 0 then
    insert into public.audit_logs(actor_user_id, action, target_type, metadata, visibility)
      values(v_actor, 'admin.role_permission_changed', 'role_permission',
        jsonb_build_object('role', p_role, 'permission', p_permission, 'granted', p_granted), 'private');
  end if;
  return v_count > 0;
end $$;
revoke all on function public.admin_set_role_permission(text,text,boolean) from public, anon;
grant execute on function public.admin_set_role_permission(text,text,boolean) to authenticated;
