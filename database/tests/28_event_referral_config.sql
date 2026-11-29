-- Referral configuration must be private and event-scoped. No redemption
-- function is exposed in this phase.
reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email) values
 ('86000000-0000-4000-a000-000000000001','referral.owner@pccoepune.org'),
 ('86000000-0000-4000-a000-000000000002','referral.manager@pccoepune.org'),
 ('86000000-0000-4000-a000-000000000003','referral.other@pccoepune.org') on conflict do nothing;
do $$ begin
 perform set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000001',false);
 perform public.complete_profile('referral_owner','Referral Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000002',false);
 perform public.complete_profile('referral_manager','Referral Manager','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000003',false);
 perform public.complete_profile('referral_other','Referral Other','Computer Engineering','Third Year');
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values
 ('86000000-0000-4000-b000-000000000001','Referral Event','Referral test event','2027-12-01','Hall','published',(select id from public.profiles where username='referral_owner')),
 ('86000000-0000-4000-b000-000000000002','Second Referral Event','Another referral event','2027-12-02','Hall','published',(select id from public.profiles where username='referral_other'));
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000001',false);
select public.set_event_permission('86000000-0000-4000-b000-000000000001','referral_manager','manage_referrals',true);
select public.save_event_referral_code('86000000-0000-4000-b000-000000000001',null,'welcome','percentage',15,1000,10,1,'both',null,null,true);
select public.test_assert((select count(*)=1 from public.event_referral_codes where event_id='86000000-0000-4000-b000-000000000001' and code='WELCOME'), 'owner creates and normalizes an event code');
select set_config('test.referral_id',(select id::text from public.event_referral_codes where code='WELCOME' and event_id='86000000-0000-4000-b000-000000000001'),false);
select set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000002',false);
select public.test_assert((select count(*)=1 from public.event_referral_codes where event_id='86000000-0000-4000-b000-000000000001'), 'assigned manager sees code');
select public.test_assert(not public.has_event_permission('86000000-0000-4000-b000-000000000001','view_payments'), 'referral management does not imply payment access');
select public.save_event_referral_code('86000000-0000-4000-b000-000000000001',current_setting('test.referral_id')::uuid,'welcome','fixed',500,0,5,1,'external',null,null,false);
select public.test_assert((select not active and discount_type='fixed' and discount_value=500 from public.event_referral_codes where id=current_setting('test.referral_id')::uuid), 'manager can edit and deactivate');
do $$ begin
 begin
  perform public.save_event_referral_code('86000000-0000-4000-b000-000000000002',current_setting('test.referral_id')::uuid,'welcome','none',0,0,null,1,'both',null,null,true);
  raise exception 'cross-event mutation succeeded';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.event_referral_codes(event_id,code,discount_type,created_by) values('86000000-0000-4000-b000-000000000001','ILLEGAL','none',public.current_profile_id());
  raise exception 'direct write succeeded';
 exception when insufficient_privilege then null; end;
 begin
  perform public.save_event_referral_code('86000000-0000-4000-b000-000000000001',null,'other','percentage',101,0,null,1,'both',null,null,true);
  raise exception 'invalid percentage succeeded';
 exception when check_violation then null; end;
 begin
  perform public.save_event_referral_code('86000000-0000-4000-b000-000000000001',null,'welcome','none',0,0,null,1,'both',null,null,true);
  raise exception 'duplicate code succeeded';
 exception when unique_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000003',false);
select public.test_assert((select count(*)=0 from public.event_referral_codes where event_id='86000000-0000-4000-b000-000000000001'), 'other user cannot read codes');
select set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000001',false);
select public.set_event_permission('86000000-0000-4000-b000-000000000001','referral_manager','manage_referrals',false);
select set_config('request.jwt.claim.sub','86000000-0000-4000-a000-000000000002',false);
select public.test_assert((select count(*)=0 from public.event_referral_codes where event_id='86000000-0000-4000-b000-000000000001'), 'revoked manager loses visibility immediately');
do $$ begin
 begin
  perform public.save_event_referral_code('86000000-0000-4000-b000-000000000001',current_setting('test.referral_id')::uuid,'welcome','none',0,0,null,1,'both',null,null,true);
  raise exception 'revoked manager could edit';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
select public.test_assert((select count(*)=2 from public.audit_logs where target_id='86000000-0000-4000-b000-000000000001' and action in ('event_referral_created','event_referral_updated')), 'referral changes are audited');
set role anon;
do $$ begin
 begin perform 1 from public.event_referral_codes; raise exception 'anonymous referral read succeeded'; exception when insufficient_privilege then null; end;
end $$;
reset role;
