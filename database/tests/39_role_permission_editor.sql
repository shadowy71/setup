reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('efab1239-0000-4000-a000-000000000001','roleeditor.super@pccoepune.org',now()),
 ('efab1239-0000-4000-a000-000000000002','roleeditor.admin@pccoepune.org',now()),
 ('efab1239-0000-4000-a000-000000000003','roleeditor.student@pccoepune.org',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000001',false); perform public.complete_profile('roleeditor_super','Super','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000002',false); perform public.complete_profile('roleeditor_admin','Admin','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000003',false); perform public.complete_profile('roleeditor_student','Student','Computer Engineering','Third Year');
end $$;
insert into public.user_roles(user_id,role_key) select id,'super_admin' from public.profiles where username='roleeditor_super';
insert into public.user_roles(user_id,role_key) select id,'admin' from public.profiles where username='roleeditor_admin';
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000002',false);
do $$ begin
 begin perform public.admin_set_role_permission('student','create_posts',false); raise exception 'admin edit accepted'; exception when insufficient_privilege then null; end;
 begin delete from public.role_permissions where role_key='student' and permission_key='create_posts'; raise exception 'direct delete accepted'; exception when insufficient_privilege then null; end;
 begin insert into public.role_permissions(role_key, permission_key) values ('student','manage_users'); raise exception 'direct insert accepted'; exception when insufficient_privilege then null; end;
 begin update public.permissions set group_name='General' where key='manage_users'; raise exception 'direct permission definition edit accepted'; exception when insufficient_privilege then null; end;
 begin delete from public.roles where key='super_admin'; raise exception 'direct role deletion accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.admin_set_role_permission('student','create_posts',false); raise exception 'student edit accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000001',false);
do $$ begin
 begin perform public.admin_set_role_permission('student','manage_users',true); raise exception 'student escalation accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_set_role_permission('moderator','manage_role_authority',true); raise exception 'moderator escalation accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_set_role_permission('admin','manage_backups',true); raise exception 'admin escalation accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_set_role_permission('visitor','create_posts',true); raise exception 'visitor edit accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.admin_set_role_permission('super_admin','manage_role_authority',false); raise exception 'super admin edit accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.admin_set_role_permission('student','not_a_permission',true); raise exception 'unknown permission accepted'; exception when invalid_parameter_value then null; end;
 begin insert into public.role_permissions(role_key, permission_key) values ('student','manage_users'); raise exception 'super admin direct insert accepted'; exception when insufficient_privilege then null; end;
end $$;
select public.test_assert(public.admin_set_role_permission('student','create_posts',false), 'authorized revoke changes mapping');
select public.test_assert(not public.admin_set_role_permission('student','create_posts',false), 'repeated revoke is a no-op');
select set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000003',false);
select public.test_assert(not public.has_permission('create_posts'), 'change affects student authorization');
select set_config('request.jwt.claim.sub','efab1239-0000-4000-a000-000000000001',false);
select public.test_assert(public.admin_set_role_permission('student','create_posts',true), 'authorized grant restores mapping');
reset role;
select public.test_assert((select count(*) = 2 from public.audit_logs where action='admin.role_permission_changed' and metadata->>'role'='student' and metadata->>'permission'='create_posts'), 'only actual changes are audited');
