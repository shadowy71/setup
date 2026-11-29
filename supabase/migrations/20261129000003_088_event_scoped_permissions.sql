-- Generalize the existing event RSVP grant table in place. Existing rows are
-- backfilled as view_rsvps by the non-null default; existing audit rows remain.
alter table public.event_rsvp_access add column permission text not null default 'view_rsvps'
  check (permission in ('view_dashboard','edit_event','view_rsvps','manage_rsvps',
    'manage_referrals','view_payments','manage_payments','manage_checkin',
    'export_registrations','manage_event_access'));
alter table public.event_rsvp_access drop constraint event_rsvp_access_pkey;
alter table public.event_rsvp_access add primary key(event_id, user_id, permission);

-- Answers for the current caller only. The keys are independent; assigning
-- manage_event_access does not delegate the owner-only power to grant access.
create function public.has_event_permission(p_event uuid, p_permission text) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(public.is_active_user() and p_permission in (
    'view_dashboard','edit_event','view_rsvps','manage_rsvps','manage_referrals',
    'view_payments','manage_payments','manage_checkin','export_registrations','manage_event_access'
  ) and exists (select 1 from public.events e where e.id = p_event and (
    e.created_by = public.current_profile_id() or public.has_role('super_admin') or
    exists(select 1 from public.event_rsvp_access a where a.event_id=e.id
      and a.user_id=public.current_profile_id() and a.permission=p_permission)
  )), false);
$$;
revoke all on function public.has_event_permission(uuid,text) from public,anon;
grant execute on function public.has_event_permission(uuid,text) to authenticated;

create or replace function public.can_view_event_rsvps(p_event uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
  select public.has_event_permission(p_event,'view_rsvps');
$$;

-- Event access is never delegable. A profile ID is stored rather than a name.
create function public.set_event_permission(p_event uuid,p_username text,p_permission text,p_grant boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid := public.current_profile_id(); recipient uuid; changed integer;
begin
  if actor is null or not public.is_active_user() or not exists (
    select 1 from public.events e where e.id=p_event and (e.created_by=actor or public.has_role('super_admin'))
  ) then raise exception 'Not permitted' using errcode='42501'; end if;
  if p_grant is null or p_username is null or length(p_username)>40 or p_permission is null or p_permission not in (
    'view_dashboard','edit_event','view_rsvps','manage_rsvps','manage_referrals',
    'view_payments','manage_payments','manage_checkin','export_registrations','manage_event_access'
  ) then raise exception 'Invalid request' using errcode='22023'; end if;
  select id into recipient from public.profiles where username=lower(btrim(p_username));
  if recipient is null then raise exception 'User not found' using errcode='22023'; end if;
  if recipient=actor then raise exception 'Cannot change your own event grants' using errcode='42501'; end if;
  if p_grant then
    insert into public.event_rsvp_access(event_id,user_id,permission,granted_by)
    values(p_event,recipient,p_permission,actor) on conflict do nothing;
  else
    delete from public.event_rsvp_access where event_id=p_event and user_id=recipient and permission=p_permission;
  end if;
  get diagnostics changed = row_count;
  if changed>0 then
    insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(actor,case when p_grant then 'event_permission_granted' else 'event_permission_revoked' end,
      'event',p_event,jsonb_build_object('user_id',recipient,'permission',p_permission));
  end if;
end $$;
revoke all on function public.set_event_permission(uuid,text,text,boolean) from public,anon;
grant execute on function public.set_event_permission(uuid,text,text,boolean) to authenticated;

-- Backward-compatible RPC for existing clients. It cannot touch other grants.
create or replace function public.set_event_rsvp_access(p_event uuid,p_username text,p_grant boolean)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  perform public.set_event_permission(p_event,p_username,'view_rsvps',p_grant);
end $$;

create function public.event_permission_history(p_event uuid)
returns table(created_at timestamptz, action text, actor_user_id uuid, metadata jsonb)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_active_user() or not exists(select 1 from public.events e
     where e.id=p_event and (e.created_by=public.current_profile_id() or public.has_role('super_admin'))) then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  return query select a.created_at,a.action,a.actor_user_id,a.metadata from public.audit_logs a
    where a.target_type='event' and a.target_id=p_event and a.action in
      ('event_permission_granted','event_permission_revoked','event_rsvp_access_granted','event_rsvp_access_revoked')
    order by a.created_at desc limit 200;
end $$;
revoke all on function public.event_permission_history(uuid) from public,anon;
grant execute on function public.event_permission_history(uuid) to authenticated;

-- RLS prevents direct update by ordinary staff. Assigned editors may update
-- only a small field allowlist, enforced by a trigger even for direct API calls.
drop policy events_update_staff on public.events;
create policy events_update_scoped on public.events for update to authenticated
  using (public.has_event_permission(id,'edit_event'))
  with check (public.has_event_permission(id,'edit_event'));
drop policy events_delete_staff on public.events;
create policy events_delete_owner on public.events for delete to authenticated
  using (public.is_active_user() and (created_by=public.current_profile_id() or public.has_role('super_admin')));

-- Assigned staff can read a draft they are explicitly editing or administering.
drop policy events_select_rsvp_viewer on public.events;
create function public.is_event_team_member(p_event uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(public.is_active_user() and exists(select 1 from public.events e where e.id=p_event and (
    e.created_by=public.current_profile_id() or public.has_role('super_admin') or
    exists(select 1 from public.event_rsvp_access a where a.event_id=e.id and a.user_id=public.current_profile_id())
  )),false);
$$;
revoke all on function public.is_event_team_member(uuid) from public,anon;
grant execute on function public.is_event_team_member(uuid) to authenticated;
create policy events_select_event_team on public.events for select to authenticated
  using (public.is_event_team_member(id));

create function public.guard_event_editor_fields() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if public.is_trusted_writer() or public.has_role('super_admin') then return new; end if;
  -- Student submissions must continue through review, not self-publish.
  if old.created_by=public.current_profile_id() then
    if not old.is_official and old.status <> 'published' and new.status='published' then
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
revoke all on function public.guard_event_editor_fields() from public,anon,authenticated;
create trigger event_editor_fields_guard before update on public.events
  for each row execute function public.guard_event_editor_fields();

-- Updating an event without changing its club link must not require the editor
-- to also be a club manager. New or changed links retain the original guard.
create or replace function public.guard_club_linked_content()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if public.is_trusted_writer() or new.club_id is null then return new; end if;
  if tg_table_name='events' and tg_op='UPDATE' and new.club_id is not distinct from old.club_id
     and public.has_event_permission(new.id,'edit_event') then return new; end if;
  if not exists (select 1 from public.communities c where c.id=new.club_id and c.kind='club') then
    raise exception 'Content can only be linked to a club.' using errcode='22023';
  end if;
  if tg_table_name='events' and (public.has_permission('manage_events') or public.has_permission('moderate_all')) then return new; end if;
  if tg_table_name='opportunities' and (public.has_permission('manage_official_content') or public.has_permission('moderate_all')) then return new; end if;
  if not public.can_manage_club(new.club_id) then
    raise exception 'Only this club''s managers can link content to it.' using errcode='42501';
  end if;
  return new;
end $$;

-- A management grant allows a blind status change by registration ID. It does
-- not grant SELECT on RSVP rows; callers need view_rsvps separately to list them.
create function public.manage_event_rsvp(p_event uuid, p_registration uuid, p_status public.rsvp_status)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare affected integer;
begin
  if not public.has_event_permission(p_event,'manage_rsvps') then
    raise exception 'Not permitted' using errcode='42501';
  end if;
  if p_status is null then raise exception 'Invalid status' using errcode='22023'; end if;
  perform 1 from public.events where id=p_event and status='published' for share;
  if not found then raise exception 'Event is not accepting RSVPs' using errcode='22023'; end if;
  update public.event_registrations set status=p_status where id=p_registration and event_id=p_event and status is distinct from p_status;
  get diagnostics affected = row_count;
  if affected=1 then
    insert into public.audit_logs(actor_user_id,action,target_type,target_id,metadata)
    values(public.current_profile_id(),'event_rsvp_status_changed','event',p_event,
      jsonb_build_object('registration_id',p_registration,'status',p_status));
  end if;
end $$;
revoke all on function public.manage_event_rsvp(uuid,uuid,public.rsvp_status) from public,anon;
grant execute on function public.manage_event_rsvp(uuid,uuid,public.rsvp_status) to authenticated;

-- Attachment mutation endpoints and their security-definer RPCs follow the
-- same event edit permission; global staff or club membership is not sufficient.
create or replace function public.event_claim_draft(p_draft uuid,p_post uuid,p_files uuid[]) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare actor uuid:=public.current_profile_id(); d public.post_upload_drafts%rowtype; r public.events%rowtype; n integer; existing integer;
begin
  if not public.feature_enabled('event_attachments') or actor is null or not public.is_active_user() or p_files is null or cardinality(p_files) not between 1 and 8 then raise exception 'Not permitted' using errcode='42501'; end if;
  if not public.has_event_permission(p_post,'edit_event') then raise exception 'Not permitted' using errcode='42501'; end if;
  perform 1 from public.storage_accounts where profile_id=actor and upload_enabled for update;
  if not found then raise exception 'Uploads disabled' using errcode='42501'; end if;
  if exists(select 1 from public.event_attachment_receipts where draft_id=p_draft and owner_id=actor and post_id=p_post) then return; end if;
  select * into d from public.post_upload_drafts where id=p_draft and owner_id=actor for update;
  if not found or d.state<>'open' or d.expires_at<=now() then raise exception 'Draft unavailable' using errcode='42501'; end if;
  select * into r from public.events where id=p_post for update;
  if not found or not public.has_event_permission(p_post,'edit_event') then raise exception 'Post unavailable' using errcode='42501'; end if;
  select count(*) into existing from public.event_attachment_links l join public.storage_files f on f.id=l.file_id where l.post_id=p_post and f.status in ('ready','reserved');
  select count(*) into n from public.storage_files f join public.post_upload_draft_files l on l.file_id=f.id where l.draft_id=p_draft and f.owner_id=actor and f.resource_type='post_attachment' and f.resource_id=p_draft and f.status in ('ready','reserved');
  if existing+n>8 or n<>cardinality(p_files) or (select count(distinct x) from unnest(p_files) x)<>n or exists(select 1 from unnest(p_files) x where not exists(select 1 from public.storage_files f join public.post_upload_draft_files l on l.file_id=f.id where f.id=x and l.draft_id=p_draft and f.owner_id=actor and f.resource_type='post_attachment' and f.resource_id=p_draft and f.status='ready' and f.mime_type in ('image/jpeg','image/png','image/webp','application/pdf'))) then raise exception 'Invalid attachments' using errcode='23505'; end if;
  update public.storage_files set resource_type='event_attachment',resource_id=p_post where id=any(p_files);
  insert into public.event_attachment_links(file_id,post_id,position) select x,p_post,existing+ordinality-1 from unnest(p_files) with ordinality files(x,ordinality);
  insert into public.event_attachment_receipts(draft_id,post_id,owner_id) values(p_draft,p_post,actor);
  update public.post_upload_drafts set state='abandoned' where id=p_draft;
end $$;
create or replace function public.event_retire_attachment(p_post uuid,p_file uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_active_user() or not public.feature_enabled('event_attachments') then raise exception 'Not permitted' using errcode='42501'; end if;
  perform 1 from public.events where id=p_post and public.has_event_permission(p_post,'edit_event') for update;
  if not found then raise exception 'Not permitted' using errcode='42501'; end if;
  update public.storage_files f set status='delete_pending' from public.event_attachment_links l where l.post_id=p_post and l.file_id=p_file and f.id=l.file_id and f.resource_type='event_attachment' and f.status='ready';
  if not found then raise exception 'Attachment unavailable' using errcode='42501'; end if;
end $$;
