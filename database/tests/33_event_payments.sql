reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('77000000-0000-4000-a000-000000000001','pay.owner@pccoepune.org',now()),
 ('77000000-0000-4000-a000-000000000002','pay.user@pccoepune.org',now()),
 ('77000000-0000-4000-a000-000000000003','pay.other@pccoepune.org',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000001',false);perform public.complete_profile('pay_owner','Pay Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000002',false);perform public.complete_profile('pay_user','Pay User','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000003',false);perform public.complete_profile('pay_other','Pay Other','Computer Engineering','Third Year');
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values
 ('77000000-0000-4000-b000-000000000001','Paid test','Payment test event','2027-12-01','Hall','published',(select id from public.profiles where username='pay_owner')),
 ('77000000-0000-4000-b000-000000000002','Late test','Payment test event','2027-12-01','Hall','published',(select id from public.profiles where username='pay_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values
 ('77000000-0000-4000-b000-000000000001',true,1,10000),('77000000-0000-4000-b000-000000000002',true,1,5000);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000002',false);
select set_config('test.payment_ticket',public.register_event_ticket('77000000-0000-4000-b000-000000000001',null)::text,false);
select set_config('test.late_ticket',public.register_event_ticket('77000000-0000-4000-b000-000000000002',null)::text,false);
do $$ begin
 begin perform public.record_verified_event_payment('order_Test','pay_Test',10000,'INR','captured',null,null); raise exception 'client payment confirmation allowed'; exception when insufficient_privilege then null; end;
 begin perform public.prepare_event_payment(current_setting('test.payment_ticket')::uuid,public.current_profile_id()); raise exception 'client order creation allowed'; exception when insufficient_privilege then null; end;
end $$;
select public.test_assert((select count(*)=0 from public.get_own_event_pass('77000000-0000-4000-b000-000000000001',current_setting('test.payment_ticket')::uuid)),'unverified pending registration has no pass');
reset role;
select set_config('test.pay_actor',(select id::text from public.profiles where username='pay_user'),false);
set role service_role;
select set_config('test.attempt',(select attempt_id::text from public.prepare_event_payment(current_setting('test.payment_ticket')::uuid,current_setting('test.pay_actor')::uuid)),false);
select public.test_assert((select not creator and order_id is null from public.prepare_event_payment(current_setting('test.payment_ticket')::uuid,current_setting('test.pay_actor')::uuid)),'ambiguous create cannot create another order');
select public.test_assert(public.bind_event_payment_order(current_setting('test.attempt')::uuid,'order_TestA',10000,'cp_'||replace(current_setting('test.payment_ticket'),'-','')),'order bound');
select public.test_assert(public.record_verified_event_payment('order_TestA','pay_Failed',10000,'INR','failed','evt_failed','payment.failed')='failed','failed payment stays unconfirmed');
select public.test_assert(public.record_verified_event_payment('order_TestA','pay_TestA',10000,'INR','authorized','evt_auth','payment.authorized')='pending','authorization does not confirm');
select public.test_assert(public.record_verified_event_payment('order_TestA','pay_TestA',10000,'INR','captured','evt_capture','payment.captured')='confirmed','captured provider evidence confirms');
select public.test_assert(public.record_verified_event_payment('order_TestA','pay_TestA',10000,'INR','captured','evt_capture','payment.captured')='duplicate','webhook deduplicated');
select public.test_assert(public.record_verified_event_payment('order_TestA','pay_TestA',10000,'INR','failed','evt_old','payment.failed')='confirmed','older failed cannot regress confirmation');
select public.test_assert(public.record_verified_event_payment('order_TestA','pay_TestA',10000,'INR','captured',null,null)='confirmed','verification retry idempotent');
select set_config('test.late_attempt',(select attempt_id::text from public.prepare_event_payment(current_setting('test.late_ticket')::uuid,current_setting('test.pay_actor')::uuid)),false);
select public.bind_event_payment_order(current_setting('test.late_attempt')::uuid,'order_TestLate',5000,'cp_'||replace(current_setting('test.late_ticket'),'-',''));
reset role;
update public.ticket_registrations set expires_at=clock_timestamp()-interval '1 second' where id=current_setting('test.late_ticket')::uuid;
set role service_role;
select public.test_assert(public.record_verified_event_payment('order_TestLate','pay_Late',5000,'INR','captured','evt_late','payment.captured')='refund_required','late capture requires reconciliation');
reset role;
select public.test_assert((select status='expired' from public.ticket_registrations where id=current_setting('test.late_ticket')::uuid),'late payment does not reopen reservation');
select public.test_assert((select status='confirmed' and verified_payment_id='pay_TestA' from public.ticket_registrations where id=current_setting('test.payment_ticket')::uuid),'verified paid registration confirmed');
select public.test_assert((select count(*)=1 from public.event_payment_records where payment_id='pay_TestA'),'payment recorded once');
set role authenticated;
select set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000002',false);
select public.test_assert((select count(*)=1 from public.get_own_event_pass('77000000-0000-4000-b000-000000000001',current_setting('test.payment_ticket')::uuid)),'verified payment can obtain pass');
do $$ begin
 begin perform public.cancel_event_ticket(current_setting('test.payment_ticket')::uuid);raise exception 'paid ticket silently cancelled'; exception when invalid_parameter_value then null; end;
 begin perform public.event_payment_admin_list('77000000-0000-4000-b000-000000000001');raise exception 'payment details exposed to participant'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000001',false);
select public.test_assert((select count(*)=1 from public.event_payment_admin_list('77000000-0000-4000-b000-000000000002') where outcome='refund_required'),'owner sees refund-required case');
select public.set_event_permission('77000000-0000-4000-b000-000000000002','pay_other','manage_payments',true);
select set_config('request.jwt.claim.sub','77000000-0000-4000-a000-000000000003',false);
select public.mark_event_payment_reviewed('77000000-0000-4000-b000-000000000002','pay_Late');
select public.test_assert(not public.has_event_permission('77000000-0000-4000-b000-000000000002','view_payments'),'manage permission does not grant view');
do $$ begin
 begin perform public.event_payment_admin_list('77000000-0000-4000-b000-000000000002');raise exception 'manager can view without grant'; exception when insufficient_privilege then null; end;
end $$;
reset role;
