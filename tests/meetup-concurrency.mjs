// Optional native PostgreSQL test. Set EMBEDDED_POSTGRES_MODULE to the
// installed embedded-postgres dist/index.js in a temporary directory.
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { default: EmbeddedPostgres } = await import(process.env.EMBEDDED_POSTGRES_MODULE || 'embedded-postgres');
const databaseDir = mkdtempSync(join(tmpdir(), 'skillo-meetup-db-'));
const pg = new EmbeddedPostgres({
  databaseDir, user: 'postgres', password: 'local-test-only', port: 55483,
  initdbFlags: ['--locale=C', '--encoding=UTF8'], postgresFlags: ['-h', '127.0.0.1', '-k', databaseDir],
  persistent: false, onLog: () => {}, onError: () => {},
});
const organizer = '11111111-1111-1111-1111-111111111111';
const first = '22222222-2222-2222-2222-222222222222';
const second = '33333333-3333-3333-3333-333333333333';
const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const clients = [];
const connect = async () => {
  const client = pg.getPgClient();
  await client.connect();
  clients.push(client);
  return client;
};
try {
  await pg.initialise();
  await pg.start();
  const admin = await connect();
  await admin.query(`
    create role authenticated; create role anon; create schema auth;
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
    create table public.profiles(id uuid primary key,full_name text,avatar_url text,setup_complete boolean);
    insert into profiles values ('${organizer}','Host',null,true),('${first}','First',null,true),('${second}','Second',null,true);
    grant usage on schema auth to authenticated,anon;
  `);
  await admin.query(readFileSync(new URL('../supabase/migrations/20261219080000_meetups.sql', import.meta.url), 'utf8'));
  await admin.query(`set app.uid='${organizer}'; select save_meetup('${id}',null,'Title','Description','Python','Tech',now()+interval '1 day',60,'online','https://meet.example.com','',2)`);
  const a = await connect();
  const b = await connect();
  await a.query(`set role authenticated; set app.uid='${first}'; begin`);
  await b.query(`set role authenticated; set app.uid='${second}'; begin`);
  await a.query(`select change_meetup('${id}','join',0)`);
  let settled = false;
  const race = b.query(`select change_meetup('${id}','join',0)`).then(
    () => ({ ok: true }), error => ({ ok: false, message: error.message }),
  ).finally(() => { settled = true; });
  try {
    await new Promise(resolve => setTimeout(resolve, 150));
    assert.equal(settled, false, 'the second join must wait for the meetup row lock');
  } finally {
    await a.query('commit');
  }
  const result = await race;
  assert.deepEqual(result, { ok: false, message: 'meetup_full' });
  await b.query('rollback');
  assert.equal(Number((await admin.query('select count(*) from meetup_participants')).rows[0].count), 2);
  console.log('PASS native PostgreSQL concurrent joins: second transaction waited, then received meetup_full; capacity preserved');
  await admin.query(`select save_meetup('${id}',0,'Title','Description','Python','Tech',now()+interval '1 day',60,'online','https://meet.example.com','',3)`);
  await b.query(`set role authenticated; set app.uid='${second}'`);
  await b.query('begin');
  await b.query(`select change_meetup('${id}','join',1)`);
  let editSettled = false;
  const editRace = admin.query(`select save_meetup('${id}',1,'Title','Description','Python','Tech',now()+interval '1 day',60,'online','https://meet.example.com','',2)`)
    .then(() => ({ ok: true }), error => ({ ok: false, message: error.message }))
    .finally(() => { editSettled = true; });
  try {
    await new Promise(resolve => setTimeout(resolve, 150));
    assert.equal(editSettled, false);
  } finally {
    await b.query('commit');
  }
  assert.deepEqual(await editRace, { ok: false, message: 'meetup_capacity' });
  assert.equal(Number((await admin.query('select count(*) from meetup_participants')).rows[0].count), 3);
  assert.equal((await admin.query('select capacity from meetups')).rows[0].capacity, 3);
  console.log('PASS native PostgreSQL concurrent join vs capacity reduction; reduction rejected');

} finally {
  await Promise.allSettled(clients.map(client => client.end()));
  await pg.stop().catch(() => {});
}
