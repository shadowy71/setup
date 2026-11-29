/** Verify upgrade from 091 preserves tickets, referral snapshots and RSVPs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { startDatabase, shutdown, migrationFiles, migrationsDir } from './harness.mjs';
const { pg, client }=await startDatabase({port:55448,database:'expiry_upgrade',dataDirName:'expiry-upgrade'});
try {
  const next='20261129000007_092_ticket_reservation_expiry.sql';
  for (const file of (await migrationFiles()).filter(f=>f<next)) await client.query(await readFile(path.join(migrationsDir,file),'utf8'));
  await client.query(`select set_config('request.jwt.claim.role','service_role',false);
    insert into auth.users(id,email) values ('81000000-0000-4000-a000-000000000001','upgrade.owner@pccoepune.org'),('81000000-0000-4000-a000-000000000002','upgrade.one@pccoepune.org');
    select set_config('request.jwt.claim.sub','81000000-0000-4000-a000-000000000001',false); select public.complete_profile('upgrade_owner','Upgrade Owner','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','81000000-0000-4000-a000-000000000002',false); select public.complete_profile('upgrade_one','Upgrade One','Computer Engineering','Third Year');
    insert into public.events(id,title,description,starts_on,location,status,created_by) values ('81000000-0000-4000-b000-000000000001','Upgrade','A migration test event','2027-12-01','Hall','published',(select id from public.profiles where username='upgrade_owner'));
    insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values ('81000000-0000-4000-b000-000000000001',true,1,1000);
    insert into public.event_referral_codes(event_id,code,discount_type,discount_value,created_by) values ('81000000-0000-4000-b000-000000000001','TRACK','none',0,(select id from public.profiles where username='upgrade_owner'));
    insert into public.event_registrations(event_id,user_id,status) select '81000000-0000-4000-b000-000000000001',id,'going' from public.profiles where username='upgrade_one';
    select public.register_event_ticket('81000000-0000-4000-b000-000000000001','TRACK');
    update public.ticket_registrations set created_at=clock_timestamp()-interval '1 hour';`);
  const before=(await client.query('select * from public.ticket_registrations')).rows[0];
  const rsvp=(await client.query('select * from public.event_registrations')).rows;
  await client.query(await readFile(path.join(migrationsDir,next),'utf8'));
  const after=(await client.query('select *,expires_at=created_at+interval \'15 minutes\' as backfilled from public.ticket_registrations')).rows[0];
  for(const key of Object.keys(before).filter(k=>k!=='updated_at')) assert.deepEqual(after[key],before[key]);
  assert.ok(after.updated_at>=before.updated_at);
  assert.equal(after.backfilled,true); assert.equal(after.expired_at,null);
  assert.deepEqual((await client.query('select * from public.event_registrations')).rows,rsvp);
  console.log('PASS: 091 pending tickets, referral snapshot and RSVP survive 092 upgrade; expiry backfilled from creation');
} finally { await shutdown(pg,client); }
