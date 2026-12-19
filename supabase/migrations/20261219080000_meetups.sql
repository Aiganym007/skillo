-- Step 08. Apply after the Step 07.1 friendship migration.
begin;

create table public.meetups (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (title = trim(title) and char_length(title) between 1 and 120 and title ~ '[^[:space:]]'),
  description text not null check (description = trim(description) and char_length(description) between 1 and 2000 and description ~ '[^[:space:]]'),
  topic text not null check (topic = trim(topic) and char_length(topic) between 1 and 80 and topic ~ '[^[:space:]]'),
  category text not null check (category in ('Study','Sports','Arts','Tech','Culture','Social')),
  starts_at timestamptz not null check (isfinite(starts_at)),
  duration_minutes integer not null check (duration_minutes between 15 and 480),
  meeting_format text not null check (meeting_format in ('online','in_person')),
  meeting_link text,
  location text,
  capacity integer not null check (capacity between 2 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancelled_at timestamptz,
  revision integer not null default 0 check (revision >= 0),
  participant_version bigint not null default 0,
  constraint meetup_private_details check (
    (meeting_format = 'online' and location is null and meeting_link is not null
      and char_length(meeting_link) <= 2048
      and meeting_link ~ '^https://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?([/?#][^[:space:]]*)?$'
      and coalesce(substring(meeting_link from '^https://[^/?#:]+:([0-9]{1,5})')::integer, 443) between 1 and 65535)
    or (meeting_format = 'in_person' and meeting_link is null and location is not null
      and location = trim(location) and char_length(location) between 1 and 300 and location ~ '[^[:space:]]')
  )
);

create table public.meetup_participants (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (meetup_id, profile_id)
);
create index meetups_organizer on public.meetups (organizer_id, starts_at);
create index meetups_schedule on public.meetups (starts_at) where cancelled_at is null;
create index meetup_participants_profile on public.meetup_participants (profile_id, meetup_id);

-- Durable, participant-specific notifications for changes and cancellations.
create table public.meetup_notifications (
  id uuid primary key default gen_random_uuid(),
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('updated','cancelled')),
  meetup_title text not null,
  revision integer not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (meetup_id, recipient_id, revision)
);
create index meetup_notifications_recipient on public.meetup_notifications (recipient_id, created_at desc);

alter table public.meetups enable row level security;
alter table public.meetup_participants enable row level security;
alter table public.meetup_notifications enable row level security;
-- All meetup and participation reads/writes go through the explicit RPCs.
revoke all on public.meetups, public.meetup_participants, public.meetup_notifications from public, anon, authenticated;
grant select on public.meetup_notifications to authenticated;
create policy meetup_notifications_recipient_read on public.meetup_notifications for select to authenticated
  using (recipient_id = (select auth.uid()));

create function public.save_meetup(
  p_id uuid, p_revision integer, p_title text, p_description text, p_topic text, p_category text,
  p_starts_at timestamptz, p_duration integer, p_format text, p_link text, p_location text, p_capacity integer
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  current_meetup public.meetups%rowtype;
  next_revision integer;
begin
  if actor is null or not exists (select 1 from public.profiles where id = actor and setup_complete) then
    raise exception 'meetup_profile_required' using errcode = '42501';
  end if;
  if p_id is null or p_starts_at is null or not isfinite(p_starts_at) or p_starts_at <= clock_timestamp()
    or coalesce(trim(p_title),'') = '' or coalesce(trim(p_description),'') = ''
    or coalesce(trim(p_topic),'') = '' then
    raise exception 'meetup_invalid' using errcode = '22023';
  end if;

  if p_revision is null then
    insert into public.meetups (id, organizer_id, title, description, topic, category, starts_at,
      duration_minutes, meeting_format, meeting_link, location, capacity)
    values (p_id, actor, trim(p_title), trim(p_description), trim(p_topic), p_category, p_starts_at,
      p_duration, p_format, case when p_format = 'online' then trim(p_link) end,
      case when p_format = 'in_person' then trim(p_location) end, p_capacity);
    insert into public.meetup_participants (meetup_id, profile_id) values (p_id, actor);
  else
    -- Every membership or schedule change obtains this same lock.
    select * into current_meetup from public.meetups where id = p_id for update;
    if not found or current_meetup.organizer_id <> actor then
      raise exception 'meetup_forbidden' using errcode = '42501';
    end if;
    if current_meetup.revision <> p_revision then
      raise exception 'meetup_changed' using errcode = 'P0001';
    end if;
    if current_meetup.cancelled_at is not null or current_meetup.starts_at <= clock_timestamp() or p_starts_at <= clock_timestamp() then
      raise exception 'meetup_closed' using errcode = 'P0001';
    end if;
    if p_capacity < (select count(*) from public.meetup_participants where meetup_id = p_id) then
      raise exception 'meetup_capacity' using errcode = 'P0001';
    end if;
    update public.meetups set title = trim(p_title), description = trim(p_description), topic = trim(p_topic),
      category = p_category, starts_at = p_starts_at, duration_minutes = p_duration, meeting_format = p_format,
      meeting_link = case when p_format = 'online' then trim(p_link) end,
      location = case when p_format = 'in_person' then trim(p_location) end, capacity = p_capacity,
      revision = revision + 1, updated_at = clock_timestamp()
    where id = p_id returning revision into next_revision;
    insert into public.meetup_notifications (meetup_id, recipient_id, kind, meetup_title, revision)
      select p_id, profile_id, 'updated', trim(p_title), next_revision from public.meetup_participants
      where meetup_id = p_id and profile_id <> actor;
  end if;
  return p_id;
end;
$$;

create function public.change_meetup(p_id uuid, p_action text, p_revision integer)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  current_meetup public.meetups%rowtype;
  next_revision integer;
begin
  if actor is null then
    raise exception 'meetup_forbidden' using errcode = '42501';
  end if;
  select * into current_meetup from public.meetups where id = p_id for update;
  if not found then
    raise exception 'meetup_forbidden' using errcode = '42501';
  end if;
  if p_action = 'cancel' and current_meetup.organizer_id <> actor then
    raise exception 'meetup_forbidden' using errcode = '42501';
  end if;
  if current_meetup.cancelled_at is not null or current_meetup.starts_at <= clock_timestamp() then
    raise exception 'meetup_closed' using errcode = 'P0001';
  end if;
  if p_action in ('join','cancel') and current_meetup.revision is distinct from p_revision then
    raise exception 'meetup_changed' using errcode = 'P0001';
  end if;

  if p_action = 'join' then
    if not exists (select 1 from public.profiles where id = actor and setup_complete) then
      raise exception 'meetup_profile_required' using errcode = '42501';
    end if;
    if exists (select 1 from public.meetup_participants where meetup_id = p_id and profile_id = actor) then
      raise exception 'meetup_joined' using errcode = 'P0001';
    end if;
    if (select count(*) from public.meetup_participants where meetup_id = p_id) >= current_meetup.capacity then
      raise exception 'meetup_full' using errcode = 'P0001';
    end if;
    insert into public.meetup_participants (meetup_id, profile_id) values (p_id, actor);
    -- Write the locked row too, so a repeatable-read transaction cannot use an
    -- older membership snapshot after another transaction has joined.
    update public.meetups set participant_version = participant_version + 1 where id = p_id;
  elsif p_action = 'leave' then
    if current_meetup.organizer_id = actor then
      raise exception 'meetup_organizer_leave' using errcode = '42501';
    end if;
    delete from public.meetup_participants where meetup_id = p_id and profile_id = actor;
    if not found then raise exception 'meetup_changed' using errcode = 'P0001'; end if;
    update public.meetups set participant_version = participant_version + 1 where id = p_id;
  elsif p_action = 'cancel' then
    update public.meetups set cancelled_at = clock_timestamp(), updated_at = clock_timestamp(), revision = revision + 1
      where id = p_id returning revision into next_revision;
    insert into public.meetup_notifications (meetup_id, recipient_id, kind, meetup_title, revision)
      select p_id, profile_id, 'cancelled', current_meetup.title, next_revision from public.meetup_participants
      where meetup_id = p_id and profile_id <> actor;
  else
    raise exception 'meetup_invalid' using errcode = '22023';
  end if;
end;
$$;

-- Public-to-authenticated listing intentionally has no meeting_link or location column.
-- Upcoming/running events are discoverable. Personal past/cancelled events stay visible to members.
create function public.list_meetups(p_after uuid default null)
returns table (
  id uuid, title text, description text, topic text, category text, starts_at timestamptz,
  duration_minutes integer, meeting_format text, capacity integer, cancelled_at timestamptz,
  revision integer, participant_version bigint, organizer_id uuid, organizer_name text,
  organizer_avatar_path text, participant_count bigint, joined boolean
)
language plpgsql stable security definer set search_path = ''
as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'meetup_forbidden' using errcode = '42501'; end if;
  return query
    select m.id, m.title, m.description, m.topic, m.category, m.starts_at, m.duration_minutes,
      m.meeting_format, m.capacity, m.cancelled_at, m.revision, m.participant_version,
      m.organizer_id, p.full_name,
      case when p.setup_complete and p.avatar_url ~ ('^' || p.id::text || '/[a-f0-9-]+[.](jpg|png|webp)$') then p.avatar_url end,
      members.total, members.own
    from public.meetups m join public.profiles p on p.id = m.organizer_id
    cross join lateral (
      select count(*) as total, coalesce(bool_or(mp.profile_id = actor), false) as own
      from public.meetup_participants mp where mp.meetup_id = m.id
    ) members
    where (p_after is null or m.id > p_after)
      and (members.own or (m.cancelled_at is null and m.starts_at + m.duration_minutes * interval '1 minute' > now()))
    order by m.id limit 200;
end;
$$;

-- Private location/link and roster require current membership, including for the organizer.
create function public.meetup_details(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  current_meetup public.meetups%rowtype;
  roster jsonb;
begin
  if actor is null or not exists (
    select 1 from public.meetup_participants where meetup_id = p_id and profile_id = actor
  ) then raise exception 'meetup_forbidden' using errcode = '42501'; end if;
  select * into current_meetup from public.meetups where id = p_id;
  if not found then raise exception 'meetup_forbidden' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'name', p.full_name,
    'avatar_path', case when p.setup_complete and p.avatar_url ~ ('^' || p.id::text || '/[a-f0-9-]+[.](jpg|png|webp)$') then p.avatar_url end
  ) order by mp.joined_at, p.id), '[]'::jsonb)
    into roster from public.meetup_participants mp join public.profiles p on p.id = mp.profile_id
    where mp.meetup_id = p_id;
  return jsonb_build_object(
    'meeting_link', case when current_meetup.cancelled_at is null and current_meetup.starts_at + current_meetup.duration_minutes * interval '1 minute' > now() then current_meetup.meeting_link end,
    'location', case when current_meetup.cancelled_at is null and current_meetup.starts_at + current_meetup.duration_minutes * interval '1 minute' > now() then current_meetup.location end,
    'participants', roster
  );
end;
$$;

create function public.read_meetup_notification(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'meetup_forbidden' using errcode = '42501'; end if;
  update public.meetup_notifications set read_at = coalesce(read_at, now())
    where id = p_id and recipient_id = auth.uid();
  if not found then raise exception 'meetup_forbidden' using errcode = '42501'; end if;
end;
$$;

revoke all on function public.save_meetup(uuid,integer,text,text,text,text,timestamptz,integer,text,text,text,integer),
  public.change_meetup(uuid,text,integer), public.list_meetups(uuid), public.meetup_details(uuid),
  public.read_meetup_notification(uuid) from public, anon;
grant execute on function public.save_meetup(uuid,integer,text,text,text,text,timestamptz,integer,text,text,text,integer),
  public.change_meetup(uuid,text,integer), public.list_meetups(uuid), public.meetup_details(uuid),
  public.read_meetup_notification(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
