// Optional native database concurrency test in a disposable local cluster.
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { default: EmbeddedPostgres } = await import(process.env.EMBEDDED_POSTGRES_MODULE || 'embedded-postgres');
const directory = mkdtempSync(join(tmpdir(), 'skillo-chat-db-'));
const pg = new EmbeddedPostgres({ databaseDir: directory, user:'postgres', password:'local-test-only', port:55484,
  initdbFlags:['--locale=C','--encoding=UTF8'], postgresFlags:['-h','127.0.0.1','-k',directory], persistent:false, onLog:()=>{},onError:()=>{} });
const a='11111111-1111-1111-1111-111111111111', b='22222222-2222-2222-2222-222222222222';
const clients=[];
async function connect(){const client=pg.getPgClient();await client.connect();clients.push(client);return client;}
try {
  await pg.initialise(); await pg.start();
  const admin=await connect();
  await admin.query(`
    create role authenticated; create role anon; create schema auth; create schema realtime;
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
    create function realtime.topic() returns text language sql as $$ select current_setting('app.topic',true) $$;
    create table realtime.messages(id uuid primary key default gen_random_uuid(),extension text);
    alter table realtime.messages enable row level security;
    create publication supabase_realtime;
    create table public.profiles(id uuid primary key,setup_complete boolean,full_name text,university text,degree text,degree_level text,academic_major text,study_year smallint,avatar_url text,bio text);
    create table public.profile_tags(profile_id uuid,kind text,label text,position integer,label_key text);
    insert into profiles(id,setup_complete,full_name) values ('${a}',true,'A'),('${b}',true,'B');
    grant usage on schema auth,realtime to authenticated,anon;
  `);
  await admin.query(readFileSync(new URL('../supabase/migrations/20261219071000_friendships.sql', import.meta.url),'utf8'));
  await admin.query(readFileSync(new URL('../supabase/migrations/20261219090000_messaging.sql',import.meta.url),'utf8'));
  const published=await admin.query("select tablename from pg_publication_tables where pubname='supabase_realtime'");
  assert.deepEqual(published.rows.map(row=>row.tablename),['chat_members']);

  await admin.query(`set app.uid='${a}'; select change_friendship('send','${b}')`);
  const first=await connect(), second=await connect();
  for (const client of [first,second]) await client.query(`set role authenticated; set app.uid='${a}'`);
  await first.query('begin'); await second.query('begin');
  const id=(await first.query(`select open_chat('${b}') as id`)).rows[0].id;
  let settled=false;
  const concurrent=second.query(`select open_chat('${b}') as id`).finally(()=>{settled=true;});
  try { await new Promise(resolve=>setTimeout(resolve,150));assert.equal(settled,false); } finally { await first.query('commit'); }
  assert.equal((await concurrent).rows[0].id,id); await second.query('commit');
  assert.equal(Number((await admin.query('select count(*) from chat_conversations')).rows[0].count),1);
  await first.query('begin');await second.query('begin');
  const firstId='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', secondId='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  await first.query(`select * from send_chat_message('${id}','${firstId}','Hello')`);
  let sent=false;
  const introductions=second.query(`select * from send_chat_message('${id}','${secondId}','Again')`).then(()=>({ok:true}),error=>({ok:false,message:error.message})).finally(()=>{sent=true;});
  try {await new Promise(resolve=>setTimeout(resolve,150));assert.equal(sent,false);}finally{await first.query('commit');}
  assert.deepEqual(await introductions,{ok:false,message:'chat_forbidden'});await second.query('rollback');
  assert.equal(Number((await admin.query('select count(*) from chat_messages')).rows[0].count),1);
  console.log('PASS native PostgreSQL concurrent conversation creation and concurrent introductory sends');
} finally {
  await Promise.allSettled(clients.map(client=>client.end()));
  await pg.stop().catch(()=>{});
}
