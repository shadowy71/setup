-- Event RSVP privacy is enforced by PostgreSQL, not by the page UI.
reset role;
select set_config('request.jwt.claim.role', 'service_role', false);
insert into auth.users (id, email) values
 ('99000000-0000-4000-a000-000000000001', 'privacy.owner@pccoepune.org'),
 ('99000000-0000-4000-a000-000000000002', 'privacy.attendee@pccoepune.org'),
 ('99000000-0000-4000-a000-000000000003', 'privacy.other@pccoepune.org'),
 ('99000000-0000-4000-a000-000000000004', 'privacy.super@pccoepune.org'),
 ('99000000-0000-4000-a000-000000000005', 'privacy.staff@pccoepune.org')
on conflict (id) do nothing;
do $$ begin
  perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
  perform public.complete_profile('privacy_owner', 'Privacy Owner', 'Computer Engineering', 'Third Year');
  perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000002', false);
  perform public.complete_profile('privacy_attendee', 'Privacy Attendee', 'Computer Engineering', 'Third Year');
  perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
  perform public.complete_profile('privacy_other', 'Privacy Other', 'Computer Engineering', 'Third Year');
  perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000004', false);
  perform public.complete_profile('privacy_super', 'Privacy Super', 'Computer Engineering', 'Third Year');
  perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000005', false);
  perform public.complete_profile('privacy_staff', 'Privacy Staff', 'Computer Engineering', 'Third Year');
end $$;
insert into public.user_roles(user_id,role_key) select id, 'super_admin' from public.profiles where username = 'privacy_super';
insert into public.user_roles(user_id,role_key) select id, 'admin' from public.profiles where username = 'privacy_staff';
insert into public.events(id, title, description, starts_on, location, status, created_by, show_attendees)
values ('99000000-0000-4000-b000-000000000001', 'Privacy Event', 'A privacy test event', '2027-12-01', 'Hall', 'published',
 (select id from public.profiles where username = 'privacy_owner'), true);
insert into public.events(id,title,description,starts_on,location,status,created_by)
values ('99000000-0000-4000-b000-000000000002','Second Privacy Event','Another privacy test event','2027-12-02','Hall','published',
 (select id from public.profiles where username='privacy_attendee'));
insert into public.event_registrations(event_id, user_id, status, note)
values ('99000000-0000-4000-b000-000000000001', (select id from public.profiles where username = 'privacy_attendee'), 'going', 'private note');
set role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', false);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
select public.test_assert((select count(*) = 0 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Unassigned users cannot read registrations even when show_attendees is true');
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000002', false);
select public.test_assert((select count(*) = 1 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Participants can still read their own RSVP');
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000004', false);
select public.test_assert((select count(*) = 1 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Super Admin retains platform-level read access');
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000005', false);
select public.test_assert((select count(*) = 0 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Unassigned platform event staff cannot read RSVPs');
with updated as (update public.events set title='Unauthorized edit' where id='99000000-0000-4000-b000-000000000001' returning id)
select public.test_assert((select count(*)=0 from updated), 'unassigned platform staff cannot edit an event directly');
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
select public.test_assert((select count(*) = 1 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Event owner can read event RSVPs');
reset role;

-- Explicit grants are scoped to one event and changes are audited. Neither a
-- normal user nor a recipient can write grant rows or grant themselves access.
set role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', false);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
do $$ begin
  begin
    perform public.set_event_rsvp_access('99000000-0000-4000-b000-000000000001', 'privacy_other', true);
    raise exception 'self grant unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.event_rsvp_access(event_id,user_id) values ('99000000-0000-4000-b000-000000000001', public.current_profile_id());
    raise exception 'direct grant unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
select public.set_event_rsvp_access('99000000-0000-4000-b000-000000000001', 'privacy_other', true);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
select public.test_assert((select count(*) = 1 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Explicit viewer can read event RSVPs');
select public.test_assert(not public.can_view_event_rsvps('99000000-0000-4000-b000-000000000002'), 'Grant does not apply to another event');
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
select public.set_event_rsvp_access('99000000-0000-4000-b000-000000000001', 'privacy_other', false);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
select public.test_assert((select count(*) = 0 from public.event_registrations where event_id = '99000000-0000-4000-b000-000000000001'), 'Revocation takes effect immediately');
reset role;
select public.test_assert((select count(*) = 2 from public.audit_logs where target_id = '99000000-0000-4000-b000-000000000001' and action in ('event_permission_granted','event_permission_revoked','event_rsvp_access_granted','event_rsvp_access_revoked')), 'Grant and revocation are audited');

-- Each capability is independent and scoped to the event, even for staff.
set role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', false);
do $$
declare p text; q text; permissions text[] := array['view_dashboard','edit_event','view_rsvps','manage_rsvps','manage_referrals','view_payments','manage_payments','manage_checkin','export_registrations','manage_event_access'];
begin
  foreach p in array permissions loop
    perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
    perform public.set_event_permission('99000000-0000-4000-b000-000000000001','privacy_other',p,true);
    perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
    foreach q in array permissions loop
      perform public.test_assert(public.has_event_permission('99000000-0000-4000-b000-000000000001',q) = (p=q), 'independent permission: ' || p || ' / ' || q);
    end loop;
    perform public.test_assert(not public.has_event_permission('99000000-0000-4000-b000-000000000002',p), 'permission does not cross events');
    begin
      perform public.set_event_permission('99000000-0000-4000-b000-000000000001','privacy_other','view_payments',true);
      raise exception 'recipient escalation succeeded';
    exception when insufficient_privilege then null; end;
    perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
    perform public.set_event_permission('99000000-0000-4000-b000-000000000001','privacy_other',p,false);
    perform set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
    perform public.test_assert(not public.has_event_permission('99000000-0000-4000-b000-000000000001',p), 'revocation immediate');
  end loop;
end $$;

-- Editor may change ordinary details, not status, capacity, or grants.
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
select public.set_event_permission('99000000-0000-4000-b000-000000000001','privacy_other','edit_event',true);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
update public.events set title='Edited event' where id='99000000-0000-4000-b000-000000000001';
select public.test_assert((select title='Edited event' from public.events where id='99000000-0000-4000-b000-000000000001'), 'editor can update details through direct table access');
do $$ begin
  begin
    update public.events set capacity=12 where id='99000000-0000-4000-b000-000000000001';
    raise exception 'capacity update unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  begin
    update public.events set status='cancelled' where id='99000000-0000-4000-b000-000000000001';
    raise exception 'status update unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  begin
    perform public.event_permission_history('99000000-0000-4000-b000-000000000001');
    raise exception 'history access unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;

-- Username changes do not change stored identity or invalidate a grant.
reset role;
select set_config('request.jwt.claim.role', 'service_role', false);
update public.profiles set username='privacy_renamed' where username='privacy_other';
set role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', false);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
select public.test_assert(public.has_event_permission('99000000-0000-4000-b000-000000000001','edit_event'), 'grant survives username change');
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000001', false);
select public.set_event_permission('99000000-0000-4000-b000-000000000001','privacy_renamed','edit_event',false);
select set_config('request.jwt.claim.sub', '99000000-0000-4000-a000-000000000003', false);
select public.test_assert(not public.has_event_permission('99000000-0000-4000-b000-000000000001','edit_event'), 'renamed user can be revoked');
reset role;
-- Management and visibility are separate. A manager can update by known ID
-- but cannot list rows, and the status change uses the legacy capacity trigger.
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','99000000-0000-4000-a000-000000000001',false);
select public.set_event_permission('99000000-0000-4000-b000-000000000001','privacy_renamed','manage_rsvps',true);
reset role;
select set_config('request.jwt.claim.role','service_role',false);
select set_config('request.jwt.claim.sub','',false);
select set_config('test.registration', (select id::text from public.event_registrations where event_id='99000000-0000-4000-b000-000000000001'), false);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','99000000-0000-4000-a000-000000000003',false);
select public.test_assert((select count(*)=0 from public.event_registrations where event_id='99000000-0000-4000-b000-000000000001'), 'RSVP manager does not automatically see RSVPs');
select public.manage_event_rsvp('99000000-0000-4000-b000-000000000001', current_setting('test.registration')::uuid, 'interested');
reset role;
select public.test_assert((select status='interested' from public.event_registrations where id=current_setting('test.registration')::uuid), 'manager changes RSVP status');
select public.test_assert((select going_count=0 from public.event_rsvp_capacity where event_id='99000000-0000-4000-b000-000000000001'), 'management releases legacy capacity');
