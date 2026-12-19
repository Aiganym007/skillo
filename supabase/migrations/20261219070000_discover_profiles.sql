-- Step 07. Apply after both Step 06 migrations.
begin;

-- Keep existing owner policies and grants. Limit even permissive read policies
-- to the owner; other students are visible only through the discovery RPC.
create policy skillo_profiles_owner_boundary on public.profiles
  as restrictive for all to public
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy skillo_tags_owner_boundary on public.profile_tags
  as restrictive for all to public
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));
revoke all on public.profiles, public.profile_tags from public, anon;
-- Preserve documented Step 04 authenticated privileges after revoking inherited grants.
grant select, insert, update on public.profiles to authenticated;

create index profiles_discoverable_id on public.profiles (id) where setup_complete;
create index profiles_discoverable_avatar on public.profiles using hash (avatar_url)
  where setup_complete and avatar_url is not null;

-- This function runs as the trusted migration owner to bypass owner-only RLS.
-- It returns only explicitly selected discovery fields, with ordered tag arrays.
create function public.discover_students(p_after uuid default null)
returns table (
  id uuid, full_name text, avatar_path text, university text, degree text,
  degree_level text, academic_major text, study_year smallint, bio text,
  interests text[], skills_to_teach text[], skills_to_learn text[],
  available_days text[], meeting_format text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name,
      case when p.avatar_url ~ ('^' || p.id::text || '/[a-f0-9-]+[.](jpg|png|webp)$')
        then p.avatar_url end,
      p.university, p.degree, p.degree_level, p.academic_major, p.study_year, p.bio,
      coalesce(tags.interests, '{}'::text[]),
      coalesce(tags.teach, '{}'::text[]),
      coalesce(tags.learn, '{}'::text[]),
      p.available_days, p.meeting_format
    from (
      select pr.* from public.profiles pr
      where pr.setup_complete and pr.id <> auth.uid()
        and (p_after is null or pr.id > p_after)
      order by pr.id limit 200
    ) p
    cross join lateral (
      select
        array_agg(t.label order by t.position, t.label_key) filter (where t.kind = 'interest') as interests,
        array_agg(t.label order by t.position, t.label_key) filter (where t.kind = 'teach') as teach,
        array_agg(t.label order by t.position, t.label_key) filter (where t.kind = 'learn') as learn
      from public.profile_tags t where t.profile_id = p.id
    ) tags
    order by p.id;
end;
$$;
revoke all on function public.discover_students(uuid) from public, anon;
grant execute on function public.discover_students(uuid) to authenticated;

-- Only the exact current avatar of a completed profile may be read by peers.
create function public.skillo_discoverable_avatar(p_path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.profiles p
    where p.setup_complete and p.avatar_url = p_path
      and p_path ~ ('^' || p.id::text || '/[a-f0-9-]+[.](jpg|png|webp)$')
  );
$$;
revoke all on function public.skillo_discoverable_avatar(text) from public, anon;
grant execute on function public.skillo_discoverable_avatar(text) to authenticated;

do $$
begin
  if not exists (select 1 from storage.buckets where id = 'avatars' and not public) then
    raise exception 'Expected existing private avatars bucket';
  end if;
end;
$$;

-- Replace the Step 06 all-command boundary with separate read/write boundaries.
-- Restrictive policies prevent unrelated permissive policies widening access.
drop policy skillo_avatar_boundary on storage.objects;
create policy skillo_avatar_select_boundary on storage.objects
  as restrictive for select to authenticated
  using (bucket_id <> 'avatars' or
    ((select auth.uid()) is not null and (
      (select auth.uid())::text = split_part(name,'/',1)
      or public.skillo_discoverable_avatar(name)
    )));
create policy skillo_avatar_anonymous_boundary on storage.objects
  as restrictive for select to anon
  using (bucket_id <> 'avatars');
create policy skillo_avatar_peer_read on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and public.skillo_discoverable_avatar(name));

create policy skillo_avatar_insert_boundary on storage.objects
  as restrictive for insert to public with check (
    bucket_id <> 'avatars' or (
      (select auth.uid())::text = split_part(name,'/',1)
      and name ~ '^[^/]+/[a-f0-9-]+[.](jpg|png|webp)$'
    ));
create policy skillo_avatar_update_boundary on storage.objects
  as restrictive for update to public
  using (bucket_id <> 'avatars' or (select auth.uid())::text = split_part(name,'/',1))
  with check (bucket_id <> 'avatars' or (
    (select auth.uid())::text = split_part(name,'/',1)
    and name ~ '^[^/]+/[a-f0-9-]+[.](jpg|png|webp)$'
  ));
create policy skillo_avatar_delete_boundary on storage.objects
  as restrictive for delete to public
  using (bucket_id <> 'avatars' or (select auth.uid())::text = split_part(name,'/',1));

notify pgrst, 'reload schema';
commit;
