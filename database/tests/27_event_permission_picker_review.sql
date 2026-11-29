-- Picker authorization, immutable IDs, moderation, and direct-RPC boundaries.
reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email) values
 ('87000000-0000-4000-a000-000000000001','picker.owner@pccoepune.org'),
 ('87000000-0000-4000-a000-000000000002','picker.viewer@pccoepune.org'),
 ('87000000-0000-4000-a000-000000000003','picker.staff@pccoepune.org'),
 ('87000000-0000-4000-a000-000000000004','picker.super@pccoepune.org') on conflict do nothing;
do $$ begin
 perform set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000001',false);
 perform public.complete_profile('picker_owner','Picker Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000002',false);
 perform public.complete_profile('picker_viewer','Picker Viewer','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000003',false);
 perform public.complete_profile('picker_staff','Picker Staff','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000004',false);
 perform public.complete_profile('picker_super','Picker Super','Computer Engineering','Third Year');
end $$;
insert into public.user_roles(user_id,role_key) select id,'admin' from public.profiles where username='picker_staff';
insert into public.user_roles(user_id,role_key) select id,'super_admin' from public.profiles where username='picker_super';
insert into public.events(id,title,description,starts_on,location,status,created_by,is_official) values
 ('87000000-0000-4000-b000-000000000001','Picker Event','Picker testing event','2027-12-01','Hall','published',(select id from public.profiles where username='picker_owner'),false),
 ('87000000-0000-4000-b000-000000000002','Picker Draft','Draft testing event','2027-12-01','Hall','draft',(select id from public.profiles where username='picker_owner'),false),
 ('87000000-0000-4000-b000-000000000003','Another Draft','Draft testing event','2027-12-01','Hall','draft',(select id from public.profiles where username='picker_owner'),false);
insert into public.event_registrations(event_id,user_id,status) select '87000000-0000-4000-b000-000000000001',id,'going' from public.profiles where username='picker_viewer';
update public.feature_flags set enabled=true where key='event_attachments';
select set_config('test.picker_viewer',(select id::text from public.profiles where username='picker_viewer'),false);
select set_config('test.picker_owner',(select id::text from public.profiles where username='picker_owner'),false);
select set_config('test.picker_rsvp',(select id::text from public.event_registrations where event_id='87000000-0000-4000-b000-000000000001'),false);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.search_event_permission_users('87000000-0000-4000-b000-000000000001','picker'); raise exception 'unauthorized search succeeded'; exception when insufficient_privilege then null; end;
 begin perform public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'view_rsvps',true); raise exception 'unauthorized grant succeeded'; exception when insufficient_privilege then null; end;
 begin perform public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'view_rsvps',false); raise exception 'unauthorized revoke succeeded'; exception when insufficient_privilege then null; end;
 begin perform public.event_retire_attachment('87000000-0000-4000-b000-000000000001','87000000-0000-4000-b000-000000000009'); raise exception 'unauthorized attachment change succeeded'; exception when insufficient_privilege then null; end;
 begin perform public.manage_event_rsvp('87000000-0000-4000-b000-000000000001',current_setting('test.picker_rsvp')::uuid,'interested'); raise exception 'unauthorized RSVP management succeeded'; exception when insufficient_privilege then null; end;
end $$;
with changed as (update public.events set status='published' where id='87000000-0000-4000-b000-000000000002' returning id)
select public.test_assert((select count(*)=0 from changed),'ordinary event staff cannot publish directly');
with changed as (update public.events set status='cancelled' where id='87000000-0000-4000-b000-000000000002' returning id)
select public.test_assert((select count(*)=0 from changed),'ordinary event staff cannot decline directly');
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000001',false);
select public.test_assert((select count(*)=1 from public.search_event_permission_users('87000000-0000-4000-b000-000000000001','picker_view')), 'owner can search username prefix');
select public.test_assert((select count(*)=0 from public.search_event_permission_users('87000000-0000-4000-b000-000000000001','pic_er')), 'underscore in prefix is literal');
do $$ begin
 begin perform public.search_event_permission_users('87000000-0000-4000-b000-000000000001','pi'); raise exception 'short search succeeded'; exception when invalid_parameter_value then null; end;
 begin perform public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_owner')::uuid,'view_payments',true); raise exception 'self grant succeeded'; exception when insufficient_privilege then null; end;
 begin update public.events set status='published' where id='87000000-0000-4000-b000-000000000002'; raise exception 'owner self publication succeeded'; exception when insufficient_privilege then null; end;
 begin update public.events set status='completed' where id='87000000-0000-4000-b000-000000000002'; raise exception 'owner bypassed review as completed'; exception when insufficient_privilege then null; end;
end $$;
select public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'view_rsvps',true);
select public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'view_rsvps',true);
select public.test_assert((select count(*)=1 from public.event_rsvp_access where event_id='87000000-0000-4000-b000-000000000001' and user_id=current_setting('test.picker_viewer')::uuid and permission='view_rsvps'), 'duplicate grants are idempotent');
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'view_rsvps',false); raise exception 'staff revoked existing grant'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000001',false);
select public.test_assert((select count(*)=1 from public.event_rsvp_access where event_id='87000000-0000-4000-b000-000000000001' and user_id=current_setting('test.picker_viewer')::uuid and permission='view_rsvps'), 'unauthorized revoke leaves existing grant intact');

reset role;
select set_config('request.jwt.claim.role','service_role',false);
update public.profiles set username='picker_renamed' where id=current_setting('test.picker_viewer')::uuid;
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000002',false);
select public.test_assert(public.has_event_permission('87000000-0000-4000-b000-000000000001','view_rsvps'), 'grant persists through username change');
select public.test_assert(not public.has_event_permission('87000000-0000-4000-b000-000000000002','view_rsvps'), 'grant does not cross to another event');
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000001',false);
select public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'view_rsvps',false);
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000002',false);
select public.test_assert(not public.has_event_permission('87000000-0000-4000-b000-000000000001','view_rsvps'), 'ID-based revocation is immediate');
select set_config('request.jwt.claim.sub','87000000-0000-4000-a000-000000000004',false);
select public.test_assert(public.has_event_permission('87000000-0000-4000-b000-000000000001','view_payments'), 'Super Admin permission override');
select public.set_event_permission_by_id('87000000-0000-4000-b000-000000000001',current_setting('test.picker_viewer')::uuid,'edit_event',true);
update public.events set status='published' where id='87000000-0000-4000-b000-000000000002';
update public.events set status='cancelled' where id='87000000-0000-4000-b000-000000000003';
select public.test_assert((select status='published' from public.events where id='87000000-0000-4000-b000-000000000002'), 'Super Admin can publish');
select public.test_assert((select status='cancelled' from public.events where id='87000000-0000-4000-b000-000000000003'), 'Super Admin can decline');
reset role;

set role anon;
do $$ begin
 begin perform public.search_event_permission_users('87000000-0000-4000-b000-000000000001','picker'); raise exception 'anonymous search succeeded'; exception when insufficient_privilege then null; end;
end $$;
reset role;
