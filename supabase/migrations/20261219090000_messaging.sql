-- Step 09. Apply after the Step 08 meetup migration.
begin;

-- Supabase owns the managed Realtime table. Check its RLS setting without
-- requiring ALTER TABLE privileges, and abort before creating chat objects.
do $$
begin
  if pg_catalog.to_regclass('realtime.messages') is null then
    raise exception 'Expected Supabase-managed realtime.messages table'
      using errcode = '42P01';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_class
    where oid = pg_catalog.to_regclass('realtime.messages')
      and relrowsecurity
  ) then
    raise exception 'RLS must already be enabled on realtime.messages'
      using errcode = '42501';
  end if;
end;
$$;

create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  student_low uuid not null references public.profiles(id) on delete cascade,
  student_high uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  intro_used boolean not null default false,
  ever_friends boolean not null default false,
  check (student_low < student_high),
  unique (student_low, student_high)
);
create index chat_conversations_high on public.chat_conversations(student_high);

-- The only published table. An opaque UUID is the replica identity, so even
-- account-deletion events cannot include message bodies or participant identities.
create table public.chat_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  read_through bigint not null default 0 check (read_through >= 0),
  version bigint not null default 0 check (version >= 0),
  unique (conversation_id, profile_id)
);
create index chat_members_profile on public.chat_members(profile_id, conversation_id);

create sequence public.chat_change_seq as bigint;
create table public.chat_messages (
  id uuid primary key,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null,
  message_no bigint generated always as identity,
  change_no bigint not null default nextval('public.chat_change_seq'),
  body text,
  reply_to uuid,
  is_intro boolean not null default false,
  created_at timestamptz not null default clock_timestamp(),
  edited_at timestamptz,
  deleted_at timestamptz,
  unique (conversation_id, id),
  unique (message_no),
  foreign key (conversation_id, sender_id) references public.chat_members(conversation_id, profile_id) on delete cascade,
  foreign key (conversation_id, reply_to) references public.chat_messages(conversation_id, id) deferrable initially deferred,
  check (reply_to is distinct from id),
  check ((deleted_at is not null and body is null)
      or (deleted_at is null and body is not null and char_length(body) between 1 and 4000 and body ~ '[^[:space:]]'))
);
create index chat_messages_history on public.chat_messages(conversation_id, message_no desc);
create index chat_messages_changes on public.chat_messages(conversation_id, change_no);
create index chat_messages_sender_rate on public.chat_messages(sender_id, created_at desc);

alter table public.chat_conversations enable row level security;
alter table public.chat_members enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chat_conversations, public.chat_members, public.chat_messages from public, anon, authenticated;
revoke all on sequence public.chat_change_seq, public.chat_messages_message_no_seq from public, anon, authenticated;
grant select on public.chat_conversations, public.chat_members, public.chat_messages to authenticated;
create policy chat_conversations_participants on public.chat_conversations for select to authenticated
  using ((select auth.uid()) in (student_low, student_high));
create policy chat_members_owner on public.chat_members for select to authenticated
  using (profile_id = (select auth.uid()));
create policy chat_messages_participants on public.chat_messages for select to authenticated
  using (exists (select 1 from public.chat_members m where m.conversation_id = chat_messages.conversation_id and m.profile_id = (select auth.uid())));

-- Conversation creation is serialized by the relationship lock and unique pair.
create function public.open_chat(p_peer uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  relationship public.friendships%rowtype;
  chat_id uuid;
begin
  if actor is null or p_peer is null or actor = p_peer then
    raise exception 'chat_forbidden' using errcode = '42501';
  end if;
  select id into chat_id from public.chat_conversations
    where student_low = least(actor,p_peer) and student_high = greatest(actor,p_peer);
  if found then return chat_id; end if;

  select * into relationship from public.friendships
    where least(requester_id,recipient_id) = least(actor,p_peer)
      and greatest(requester_id,recipient_id) = greatest(actor,p_peer) for update;
  if not found or not (relationship.status = 'accepted' or relationship.requester_id = actor) then
    raise exception 'chat_forbidden' using errcode = '42501';
  end if;
  insert into public.chat_conversations(student_low,student_high,ever_friends)
    values(least(actor,p_peer),greatest(actor,p_peer),relationship.status = 'accepted')
    on conflict(student_low,student_high) do nothing returning id into chat_id;
  if chat_id is null then
    select id into chat_id from public.chat_conversations
      where student_low=least(actor,p_peer) and student_high=greatest(actor,p_peer);
  end if;
  insert into public.chat_members(conversation_id,profile_id) values(chat_id,actor),(chat_id,p_peer)
    on conflict(conversation_id,profile_id) do nothing;
  return chat_id;
end;
$$;

create function public.send_chat_message(p_conversation uuid,p_id uuid,p_body text,p_reply uuid default null)
returns public.chat_messages language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  chat public.chat_conversations%rowtype;
  relationship public.friendships%rowtype;
  existing public.chat_messages%rowtype;
  result public.chat_messages%rowtype;
  introductory boolean := false;
begin
  if actor is null or p_id is null then raise exception 'chat_forbidden' using errcode='42501'; end if;
  select * into chat from public.chat_conversations where id=p_conversation and actor in(student_low,student_high);
  if not found then raise exception 'chat_forbidden' using errcode='42501'; end if;
  -- Serialize each sender's rate checks across different conversations.
  perform pg_advisory_xact_lock(hashtextextended(actor::text,900));
  select * into existing from public.chat_messages where id=p_id and conversation_id=p_conversation and sender_id=actor;
  if found then return existing; end if;
  if p_body is null or char_length(p_body)>4000 or p_body !~ '[^[:space:]]' then
    raise exception 'chat_invalid' using errcode='22023';
  end if;
  -- Lock friendship first. Its update/delete cannot race the authorization check.
  select * into relationship from public.friendships
    where least(requester_id,recipient_id)=chat.student_low and greatest(requester_id,recipient_id)=chat.student_high for update;
  if not found then raise exception 'chat_forbidden' using errcode='42501'; end if;
  select * into chat from public.chat_conversations where id=p_conversation for update;
  if relationship.status='accepted' then
    update public.chat_conversations set ever_friends=true where id=p_conversation and not ever_friends;
  elsif relationship.status='pending' and relationship.requester_id=actor and not chat.intro_used and not chat.ever_friends then
    introductory := true;
    update public.chat_conversations set intro_used=true where id=p_conversation;
  else raise exception 'chat_forbidden' using errcode='42501';
  end if;
  if (select count(*) from public.chat_messages where sender_id=actor and created_at>clock_timestamp()-interval '1 minute') >= 40 then
    raise exception 'chat_rate' using errcode='P0001';
  end if;
  if p_reply is not null and not exists(select 1 from public.chat_messages where id=p_reply and conversation_id=p_conversation) then
    raise exception 'chat_invalid' using errcode='22023';
  end if;
  insert into public.chat_messages(id,conversation_id,sender_id,body,reply_to,is_intro)
    values(p_id,p_conversation,actor,btrim(p_body),p_reply,introductory) returning * into result;
  update public.chat_members set version=version+1 where conversation_id=p_conversation;
  return result;
end;
$$;

create function public.modify_chat_message(p_id uuid,p_action text,p_body text default null,p_expected_change bigint default null)
returns public.chat_messages language plpgsql security definer set search_path=''
as $$
declare
  actor uuid := auth.uid();
  chat public.chat_conversations%rowtype;
  current_message public.chat_messages%rowtype;
  relationship public.friendships%rowtype;
  result public.chat_messages%rowtype;
begin
  if actor is null then raise exception 'chat_forbidden' using errcode='42501'; end if;
  select * into current_message from public.chat_messages where id=p_id and sender_id=actor;
  if not found then raise exception 'chat_forbidden' using errcode='42501'; end if;
  select * into chat from public.chat_conversations where id=current_message.conversation_id;
  if p_action='edit' then
    select * into relationship from public.friendships
      where least(requester_id,recipient_id)=chat.student_low and greatest(requester_id,recipient_id)=chat.student_high for update;
    if not found or relationship.status<>'accepted' then raise exception 'chat_forbidden' using errcode='42501'; end if;
    if p_body is null or char_length(p_body)>4000 or p_body !~ '[^[:space:]]' then raise exception 'chat_invalid' using errcode='22023'; end if;
  elsif p_action<>'delete' or p_action is null then raise exception 'chat_invalid' using errcode='22023';
  end if;
  perform 1 from public.chat_conversations where id=chat.id for update;
  select * into current_message from public.chat_messages where id=p_id and sender_id=actor;
  if current_message.deleted_at is not null then
    if p_action='delete' then return current_message; end if;
    raise exception 'chat_changed' using errcode='P0001';
  end if;
  if p_expected_change is distinct from current_message.change_no then raise exception 'chat_changed' using errcode='P0001'; end if;
  if p_action='edit' then
    if current_message.edited_at>clock_timestamp()-interval '2 seconds' then raise exception 'chat_rate' using errcode='P0001'; end if;
    update public.chat_messages set body=btrim(p_body),edited_at=clock_timestamp(),change_no=nextval('public.chat_change_seq') where id=p_id returning * into result;
  else
    update public.chat_messages set body=null,deleted_at=clock_timestamp(),change_no=nextval('public.chat_change_seq') where id=p_id returning * into result;
  end if;
  update public.chat_members set version=version+1 where conversation_id=chat.id;
  return result;
end;
$$;

-- A monotonic cursor on the caller's own membership. Clamp to an actual message.
create function public.read_chat(p_conversation uuid,p_through bigint)
returns void language plpgsql security definer set search_path=''
as $$
declare actor uuid:=auth.uid(); target bigint;
begin
  if actor is null or not exists(select 1 from public.chat_members where conversation_id=p_conversation and profile_id=actor) then
    raise exception 'chat_forbidden' using errcode='42501';
  end if;
  perform 1 from public.chat_conversations where id=p_conversation for update;
  select coalesce(max(message_no),0) into target from public.chat_messages where conversation_id=p_conversation and message_no<=p_through;
  update public.chat_members set read_through=target where conversation_id=p_conversation and profile_id=actor and read_through<target;
  if found then update public.chat_members set version=version+1 where conversation_id=p_conversation; end if;
end;
$$;

-- Friendship changes notify both participants without exposing friendship DELETE events.
create function public.chat_friendship_changed()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
  a uuid; b uuid; chat_id uuid;
  declined boolean := false;
  removed boolean := false;
begin
  if tg_op='DELETE' then
    a:=old.requester_id; b:=old.recipient_id;
    declined := old.status='pending' and coalesce(auth.uid()=old.recipient_id,false);
    removed := old.status='accepted' and coalesce(auth.uid() in (a,b),false);
  else
    a:=new.requester_id; b:=new.recipient_id;
  end if;
  select id into chat_id from public.chat_conversations where student_low=least(a,b) and student_high=greatest(a,b);
  -- Retain anti-spam state even if the recipient declined before a chat was opened,
  -- or an accepted friendship ended before its first message. Empty closed chats
  -- are hidden from the inbox. Skip profile-deletion cascades.
  if chat_id is null and (declined or removed)
      and exists(select 1 from public.profiles where id=a)
      and exists(select 1 from public.profiles where id=b) then
    insert into public.chat_conversations(student_low,student_high,intro_used,ever_friends)
      values(least(a,b),greatest(a,b),declined,removed)
      on conflict(student_low,student_high) do nothing returning id into chat_id;
    if chat_id is null then
      select id into chat_id from public.chat_conversations where student_low=least(a,b) and student_high=greatest(a,b);
    end if;
    insert into public.chat_members(conversation_id,profile_id) values(chat_id,a),(chat_id,b)
      on conflict(conversation_id,profile_id) do nothing;
  end if;
  if chat_id is not null then
    if declined or removed or (tg_op<>'DELETE' and new.status='accepted') then
      update public.chat_conversations set intro_used=intro_used or declined,
        ever_friends=ever_friends or removed or (tg_op<>'DELETE' and new.status='accepted')
        where id=chat_id;
    end if;
    update public.chat_members set version=version+1 where conversation_id=chat_id;
  end if;
  return null;
end;
$$;
revoke all on function public.chat_friendship_changed() from public,anon,authenticated;
create trigger chat_friendship_changed after insert or update or delete on public.friendships
  for each row execute function public.chat_friendship_changed();

create function public.list_chats(p_after uuid default null)
returns table (
  id uuid, peer_id uuid, full_name text, university text, degree text, degree_level text, academic_major text, study_year smallint,
  avatar_path text, last_body text,last_at timestamptz,last_sender uuid,last_deleted boolean,
  unread_count bigint, read_through bigint, peer_read_through bigint, version bigint,
  mode text, relationship_id uuid, has_messages boolean
)
language plpgsql stable security definer set search_path=''
as $$
declare actor uuid:=auth.uid();
begin
  if actor is null then raise exception 'chat_forbidden' using errcode='42501'; end if;
  return query
  select c.id,p.id,p.full_name,p.university,p.degree,p.degree_level,p.academic_major,p.study_year,
    case when p.setup_complete and p.avatar_url ~ ('^'||p.id::text||'/[a-f0-9-]+[.](jpg|png|webp)$') then p.avatar_url end,
    latest.body,coalesce(latest.created_at,c.created_at),latest.sender_id,latest.deleted_at is not null,
    (select count(*) from public.chat_messages m where m.conversation_id=c.id and m.sender_id<>actor and m.message_no>own.read_through and m.deleted_at is null),
    own.read_through,peer.read_through,own.version,
    case when f.status='accepted' then 'friends'
      when f.status='pending' and f.recipient_id=actor then 'incoming'
      when f.status='pending' and not c.intro_used and not c.ever_friends then 'intro'
      when f.status='pending' then 'waiting' else 'closed' end,
    f.id,latest.id is not null
  from public.chat_members own
  join public.chat_conversations c on c.id=own.conversation_id
  join public.chat_members peer on peer.conversation_id=c.id and peer.profile_id<>actor
  join public.profiles p on p.id=peer.profile_id
  left join public.friendships f on least(f.requester_id,f.recipient_id)=c.student_low and greatest(f.requester_id,f.recipient_id)=c.student_high
  left join lateral(select m.id,m.body,m.created_at,m.sender_id,m.deleted_at from public.chat_messages m where m.conversation_id=c.id order by m.message_no desc limit 1) latest on true
  where own.profile_id=actor and (p_after is null or c.id>p_after)
    and (latest.id is not null or f.status='accepted' or f.requester_id=actor)
  order by c.id limit 200;
end;
$$;

create function public.chat_message_page(p_conversation uuid,p_before bigint default null,p_changed_after bigint default null,p_search text default null)
returns setof public.chat_messages language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.uid() is null or not exists(select 1 from public.chat_members where conversation_id=p_conversation and profile_id=auth.uid()) then
    raise exception 'chat_forbidden' using errcode='42501';
  end if;
  if p_changed_after is not null then
    return query select m.* from public.chat_messages m where m.conversation_id=p_conversation and m.change_no>p_changed_after order by m.change_no limit 100;
  else
    return query select m.* from public.chat_messages m where m.conversation_id=p_conversation
      and (p_before is null or m.message_no<p_before)
      and (p_search is null or (m.deleted_at is null and strpos(lower(m.body),lower(p_search))>0))
      order by m.message_no desc limit 50;
  end if;
end;
$$;

-- Equivalent discoverable profile view for the Friends and Messages UI.
create function public.chat_peer_profile(p_peer uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare result jsonb;
begin
  if auth.uid() is null then raise exception 'chat_forbidden' using errcode='42501'; end if;
  select jsonb_build_object('id',p.id,'name',p.full_name,'university',p.university,'degree',p.degree,
    'degreeLevel',p.degree_level,'major',p.academic_major,'year',p.study_year,'bio',p.bio,
    'avatar_path',case when p.avatar_url ~ ('^'||p.id::text||'/[a-f0-9-]+[.](jpg|png|webp)$') then p.avatar_url end,
    'interests',coalesce(tags.interests,'{}'::text[]),'skillsToTeach',coalesce(tags.teach,'{}'::text[]),'skillsToLearn',coalesce(tags.learn,'{}'::text[]))
  into result from public.profiles p cross join lateral (
    select array_agg(t.label order by t.position,t.label_key) filter(where kind='interest') interests,
      array_agg(t.label order by t.position,t.label_key) filter(where kind='teach') teach,
      array_agg(t.label order by t.position,t.label_key) filter(where kind='learn') learn
    from public.profile_tags t where t.profile_id=p.id
  ) tags where p.id=p_peer and p.setup_complete;
  if result is null then raise exception 'chat_forbidden' using errcode='42501'; end if;
  return result;
end;
$$;

-- Private account channels receive Postgres Changes, never client broadcasts.
-- Typing is a transient broadcast on the accepted friends' conversation topic.
create function public.chat_topic_allowed(p_topic text,p_write boolean)
returns boolean language sql stable security definer set search_path=''
as $$
  select auth.uid() is not null and (
    (not p_write and p_topic='skillo-chat:'||auth.uid()::text)
    or exists(
      select 1 from public.chat_conversations c join public.friendships f
        on least(f.requester_id,f.recipient_id)=c.student_low and greatest(f.requester_id,f.recipient_id)=c.student_high
      where p_topic='skillo-typing:'||c.id::text and auth.uid() in(c.student_low,c.student_high) and f.status='accepted'
    )
  );
$$;

revoke all on function public.open_chat(uuid), public.send_chat_message(uuid,uuid,text,uuid),
 public.modify_chat_message(uuid,text,text,bigint), public.read_chat(uuid,bigint), public.list_chats(uuid),
 public.chat_message_page(uuid,bigint,bigint,text), public.chat_peer_profile(uuid), public.chat_topic_allowed(text,boolean) from public,anon;
grant execute on function public.open_chat(uuid), public.send_chat_message(uuid,uuid,text,uuid),
 public.modify_chat_message(uuid,text,text,bigint), public.read_chat(uuid,bigint), public.list_chats(uuid),
 public.chat_message_page(uuid,bigint,bigint,text), public.chat_peer_profile(uuid), public.chat_topic_allowed(text,boolean) to authenticated;

-- Hosted Supabase delegates policy DDL on realtime.messages to postgres.
-- Any policy or publication failure rolls back the entire migration.
create policy skillo_chat_realtime_read on realtime.messages for select to authenticated
  using (extension='broadcast' and public.chat_topic_allowed((select realtime.topic()),false));
create policy skillo_chat_realtime_write on realtime.messages for insert to authenticated
  with check (extension='broadcast' and public.chat_topic_allowed((select realtime.topic()),true));
create policy skillo_chat_realtime_read_boundary on realtime.messages as restrictive for select to authenticated
  using (coalesce((select realtime.topic()),'') not like 'skillo-chat:%' and coalesce((select realtime.topic()),'') not like 'skillo-typing:%'
    or (extension='broadcast' and public.chat_topic_allowed((select realtime.topic()),false)));
create policy skillo_chat_realtime_write_boundary on realtime.messages as restrictive for insert to authenticated
  with check (coalesce((select realtime.topic()),'') not like 'skillo-chat:%' and coalesce((select realtime.topic()),'') not like 'skillo-typing:%'
    or (extension='broadcast' and public.chat_topic_allowed((select realtime.topic()),true)));
create policy skillo_chat_realtime_anon_read on realtime.messages as restrictive for select to anon
  using (coalesce((select realtime.topic()),'') not like 'skillo-chat:%' and coalesce((select realtime.topic()),'') not like 'skillo-typing:%');
create policy skillo_chat_realtime_anon_write on realtime.messages as restrictive for insert to anon
  with check (coalesce((select realtime.topic()),'') not like 'skillo-chat:%' and coalesce((select realtime.topic()),'') not like 'skillo-typing:%');

alter table public.chat_members replica identity default;
alter publication supabase_realtime add table public.chat_members;
notify pgrst, 'reload schema';
commit;
