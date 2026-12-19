-- Step 07.1. Apply after 20261219070000_discover_profiles.sql.
begin;

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  check (requester_id <> recipient_id),
  check ((status = 'accepted') = (accepted_at is not null))
);

-- An unordered pair is unique even if both users send concurrently.
create unique index friendships_pair on public.friendships
  (least(requester_id, recipient_id), greatest(requester_id, recipient_id));
create index friendships_requester on public.friendships (requester_id, id);
create index friendships_recipient on public.friendships (recipient_id, id);

alter table public.friendships enable row level security;
revoke all on public.friendships from public, anon, authenticated;
grant select on public.friendships to authenticated;
create policy friendships_participant_read on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, recipient_id));

-- Allow state changes only through this authenticated RPC. Request IDs ensure
-- that a stale accept/cancel/remove cannot operate on a later request for the pair.
create function public.change_friendship(
  p_action text, p_target uuid default null, p_relationship_id uuid default null
) returns void language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_action = 'send' then
    if p_target is null or p_target = actor or not exists (
      select 1 from public.profiles p where p.id = p_target and p.setup_complete
    ) or not exists (
      select 1 from public.profiles p where p.id = actor and p.setup_complete
    ) then
      raise exception 'Student unavailable' using errcode = '42501';
    end if;
    insert into public.friendships(requester_id, recipient_id) values (actor, p_target);
  elsif p_action = 'accept' then
    update public.friendships set status = 'accepted', accepted_at = now()
      where id = p_relationship_id and recipient_id = actor and status = 'pending';
  elsif p_action = 'decline' then
    delete from public.friendships
      where id = p_relationship_id and recipient_id = actor and status = 'pending';
  elsif p_action = 'cancel' then
    delete from public.friendships
      where id = p_relationship_id and requester_id = actor and status = 'pending';
  elsif p_action = 'remove' then
    delete from public.friendships
      where id = p_relationship_id and actor in (requester_id, recipient_id) and status = 'accepted';
  else
    raise exception 'Unknown friendship action' using errcode = '22023';
  end if;

  if not found then
    raise exception 'Relationship changed or unavailable' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.change_friendship(text,uuid,uuid) from public, anon;
grant execute on function public.change_friendship(text,uuid,uuid) to authenticated;

-- Expose only relationship participants and their basic profile display fields.
-- The current photo must also satisfy the existing discovery visibility model.
create function public.list_friendships(p_after uuid default null)
returns table (
  relationship_id uuid, status text, direction text, created_at timestamptz,
  peer_id uuid, full_name text, university text, degree text, degree_level text,
  academic_major text, study_year smallint, avatar_path text
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  return query
    select f.id, f.status,
      case when f.requester_id = actor then 'outgoing' else 'incoming' end,
      f.created_at, p.id, p.full_name, p.university, p.degree, p.degree_level,
      p.academic_major, p.study_year,
      case when p.setup_complete
        and p.avatar_url ~ ('^' || p.id::text || '/[a-f0-9-]+[.](jpg|png|webp)$')
        then p.avatar_url end
    from public.friendships f
    join public.profiles p on p.id = case when f.requester_id = actor then f.recipient_id else f.requester_id end
    where actor in (f.requester_id, f.recipient_id)
      and (p_after is null or f.id > p_after)
    order by f.id limit 200;
end;
$$;
revoke all on function public.list_friendships(uuid) from public, anon;
grant execute on function public.list_friendships(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
