/** Verify the 094→095 upgrade preserves free passes, pending reservations and RSVPs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { startDatabase,shutdown,migrationFiles,migrationsDir } from './harness.mjs';
const {pg,client}=await startDatabase({port:55451,database:'payment_upgrade',dataDirName:'payment-upgrade'});
try {
 const next='20261129000010_095_event_test_payments.sql';for(const file of (await migrationFiles()).filter(f=>f<next)) await client.query(await readFile(path.join(migrationsDir,file),'utf8'));
 await client.query(`select set_config('request.jwt.claim.role','service_role',false);
  insert into auth.users(id,email) values ('75000000-0000-4000-a000-000000000001','upgradepay.owner@pccoepune.org'),('75000000-0000-4000-a000-000000000002','upgradepay.user@pccoepune.org');
  select set_config('request.jwt.claim.sub','75000000-0000-4000-a000-000000000001',false);select public.complete_profile('upgradepay_owner','Upgrade Pay Owner','Computer Engineering','Third Year');
  select set_config('request.jwt.claim.sub','75000000-0000-4000-a000-000000000002',false);select public.complete_profile('upgradepay_user','Upgrade Pay User','Computer Engineering','Third Year');
  insert into public.events(id,title,description,starts_on,location,status,created_by) select ('75000000-0000-4000-b000-'||lpad(n::text,12,'0'))::uuid,'Upgrade payment','Migration test event','2027-12-01','Hall','published',(select id from public.profiles where username='upgradepay_owner') from generate_series(1,2) n;
  insert into public.event_ticket_settings(event_id,registration_open,price_paise) values ('75000000-0000-4000-b000-000000000001',true,0),('75000000-0000-4000-b000-000000000002',true,1000);
  insert into public.event_registrations(event_id,user_id,status) select '75000000-0000-4000-b000-000000000001',id,'going' from public.profiles where username='upgradepay_user';
  select set_config('test.free',public.register_event_ticket('75000000-0000-4000-b000-000000000001',null)::text,false);
  select public.register_event_ticket('75000000-0000-4000-b000-000000000002',null);
  select * from public.get_own_event_pass('75000000-0000-4000-b000-000000000001',current_setting('test.free')::uuid);`);
 const before=(await client.query('select * from public.ticket_registrations order by event_id')).rows;
 const pass=(await client.query('select * from public.event_ticket_passes')).rows;
 const rsvp=(await client.query('select * from public.event_registrations')).rows;
 await client.query(await readFile(path.join(migrationsDir,next),'utf8'));
 const after=(await client.query('select * from public.ticket_registrations order by event_id')).rows;
 for(let i=0;i<before.length;i++) for(const key of Object.keys(before[i])) assert.deepEqual(after[i][key],before[i][key]);
 assert.deepEqual((await client.query('select * from public.event_ticket_passes')).rows,pass);
 assert.deepEqual((await client.query('select * from public.event_registrations')).rows,rsvp);
 console.log('PASS: 094 free passes, pending reservations and legacy RSVPs survive 095 upgrade');
} finally {await shutdown(pg,client);}
