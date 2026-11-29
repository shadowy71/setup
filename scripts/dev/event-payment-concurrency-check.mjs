import assert from 'node:assert/strict';
import { Client } from 'pg';
import { startDatabase, applyMigrations, shutdown } from './harness.mjs';
const {pg,client}=await startDatabase({port:55450,database:'payment_race',dataDirName:'payment-race'});const sessions=[];
try {
 await applyMigrations(client);
 await client.query(`select set_config('request.jwt.claim.role','service_role',false);
  insert into auth.users(id,email) values ('76000000-0000-4000-a000-000000000001','racepay.owner@pccoepune.org'),('76000000-0000-4000-a000-000000000002','racepay.user@pccoepune.org');
  select set_config('request.jwt.claim.sub','76000000-0000-4000-a000-000000000001',false);select public.complete_profile('racepay_owner','Race Pay Owner','Computer Engineering','Third Year');
  select set_config('request.jwt.claim.sub','76000000-0000-4000-a000-000000000002',false);select public.complete_profile('racepay_user','Race Pay User','Computer Engineering','Third Year');
  insert into public.events(id,title,description,starts_on,location,status,created_by) values ('76000000-0000-4000-b000-000000000001','Race payment','Payment concurrency test','2027-12-01','Hall','published',(select id from public.profiles where username='racepay_owner'));
  insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values ('76000000-0000-4000-b000-000000000001',true,1,1000);
  select set_config('test.ticket',public.register_event_ticket('76000000-0000-4000-b000-000000000001',null)::text,false);
  select set_config('test.actor',(select id::text from public.profiles where username='racepay_user'),false);`);
 const ticket=(await client.query("select current_setting('test.ticket') id")).rows[0].id;
 const attempt=(await client.query("select * from public.prepare_event_payment(current_setting('test.ticket')::uuid,current_setting('test.actor')::uuid)")).rows[0];
 await client.query('select public.bind_event_payment_order($1,$2,$3,$4)',[attempt.attempt_id,'order_Race',1000,attempt.receipt]);
 for(const role of ['authenticated','service_role','service_role']){const db=new Client({host:'127.0.0.1',port:55450,database:'postgres',user:'postgres',password:'postgres'});await db.connect();sessions.push(db);await db.query(`set role ${role}`);await db.query("select set_config('request.jwt.claim.role',$1,false),set_config('request.jwt.claim.sub','76000000-0000-4000-a000-000000000002',false)",[role]);}
 const results=await Promise.allSettled([sessions[0].query('select public.cancel_event_ticket($1)',[ticket]),sessions[1].query("select public.record_verified_event_payment('order_Race','pay_Race',1000,'INR','captured','event_Race','payment.captured') result")]);
 assert.equal(results[1].status,'fulfilled');
 const status=(await client.query('select status from public.ticket_registrations where id=$1',[ticket])).rows[0].status;
 const outcome=results[1].value.rows[0].result;
 assert.ok((status==='cancelled'&&outcome==='refund_required')||(status==='confirmed'&&outcome==='confirmed'));
 const duplicates=await Promise.all([sessions[1],sessions[2]].map(db=>db.query("select public.record_verified_event_payment('order_Race','pay_Race',1000,'INR','captured','event_Duplicate','payment.captured') result")));
 assert.equal(duplicates.filter(r=>r.rows[0].result==='duplicate').length,1);
 assert.equal((await client.query("select count(*)::int n from public.event_payment_webhooks where event_id='event_Duplicate'")).rows[0].n,1);
 const count=(await client.query("select count(*)::int n from public.ticket_registrations where event_id='76000000-0000-4000-b000-000000000001' and status in ('confirmed','pending_payment')")).rows[0].n;assert.ok(count<=1);
 console.log('PASS: payment/cancellation race and concurrent duplicate webhooks are idempotent without overselling');
} finally {for(const db of sessions) await db.end();await shutdown(pg,client);}
