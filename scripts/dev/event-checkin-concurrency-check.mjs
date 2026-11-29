/** Verify two simultaneous authorized scans cannot both admit the same pass. */
import assert from 'node:assert/strict';
import { Client } from 'pg';
import { startDatabase, applyMigrations, shutdown } from './harness.mjs';
const {pg,client}=await startDatabase({port:55449,database:'checkin_race',dataDirName:'checkin-race'}); const sessions=[];
try {
  await applyMigrations(client);
  await client.query(`select set_config('request.jwt.claim.role','service_role',false);
    insert into auth.users(id,email) values ('78000000-0000-4000-a000-000000000001','check.owner@pccoepune.org'),('78000000-0000-4000-a000-000000000002','check.user@pccoepune.org'),('78000000-0000-4000-a000-000000000003','check.staff@pccoepune.org');
    select set_config('request.jwt.claim.sub','78000000-0000-4000-a000-000000000001',false);select public.complete_profile('check_owner','Check Owner','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','78000000-0000-4000-a000-000000000002',false);select public.complete_profile('check_user','Check User','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','78000000-0000-4000-a000-000000000003',false);select public.complete_profile('check_staff','Check Staff','Computer Engineering','Third Year');
    insert into public.events(id,title,description,starts_on,location,status,created_by) values ('78000000-0000-4000-b000-000000000001','Check event','Check-in test','2027-12-01','Hall','published',(select id from public.profiles where username='check_owner'));
    insert into public.event_ticket_settings(event_id,registration_open,price_paise) values ('78000000-0000-4000-b000-000000000001',true,0);
    select set_config('request.jwt.claim.sub','78000000-0000-4000-a000-000000000001',false);select public.set_event_permission('78000000-0000-4000-b000-000000000001','check_staff','manage_checkin',true);
    select set_config('request.jwt.claim.sub','78000000-0000-4000-a000-000000000002',false);select set_config('test.check_ticket',public.register_event_ticket('78000000-0000-4000-b000-000000000001',null)::text,false);`);
  const token=(await client.query("select credential from public.get_own_event_pass('78000000-0000-4000-b000-000000000001',current_setting('test.check_ticket')::uuid)")).rows[0].credential;
  for(const sub of ['78000000-0000-4000-a000-000000000001','78000000-0000-4000-a000-000000000003']) {
    const db=new Client({host:'127.0.0.1',port:55449,database:'postgres',user:'postgres',password:'postgres'});await db.connect();sessions.push(db);await db.query('set role authenticated');await db.query("select set_config('request.jwt.claim.role','authenticated',false),set_config('request.jwt.claim.sub',$1,false)",[sub]);
  }
  const results=await Promise.all(sessions.map(db=>db.query("select result from public.check_in_event_ticket('78000000-0000-4000-b000-000000000001',$1)",[token])));
  assert.deepEqual(results.map(r=>r.rows[0].result).sort(),['already_checked_in','checked_in']);
  assert.equal((await client.query("select count(*)::int n from public.audit_logs where action='event_ticket_checked_in' and target_id='78000000-0000-4000-b000-000000000001'")).rows[0].n,1);
  console.log('PASS: concurrent check-ins admit exactly once and write one audit record');
} finally { for(const db of sessions) await db.end();await shutdown(pg,client); }
