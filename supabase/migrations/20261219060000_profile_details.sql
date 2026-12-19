-- Step 06. Run once on the existing Step 04 project.
begin;

alter table public.profiles
  add column degree text,
  add column study_year smallint check (study_year between 1 and 6),
  add column meeting_format text check (meeting_format in ('online','in_person','both')),
  add column available_days text[] not null default '{}'
    check (available_days <@ array['Mon','Tue','Wed','Thu','Fri','Sat','Sun']::text[]
           and cardinality(available_days) <= 7),
  add column setup_complete boolean not null default false,
  add column profile_revision integer not null default 0,
  add constraint completed_profile_basics check (not setup_complete or
    (coalesce(trim(full_name),'') <> '' and coalesce(trim(university),'') <> ''
      and coalesce(trim(degree),'') <> ''));

-- One row per membership. The same skill can be both taught and learned.
create table public.profile_tags (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('interest','teach','learn')),
  label text not null check (label = trim(label) and length(label) between 1 and 80),
  label_key text generated always as (lower(label)) stored,
  position integer not null check (position > 0),
  primary key (profile_id, kind, label_key)
);
create index profile_tags_lookup on public.profile_tags (label_key, kind, profile_id);
create index profiles_available_days on public.profiles using gin (available_days);

alter table public.profile_tags enable row level security;
revoke all on public.profile_tags from public, anon, authenticated;
grant select, insert, delete on public.profile_tags to authenticated;
create policy tags_read on public.profile_tags for select to authenticated using (true);
create policy tags_add on public.profile_tags for insert to authenticated
  with check (profile_id = (select auth.uid()));
create policy tags_remove on public.profile_tags for delete to authenticated
  using (profile_id = (select auth.uid()));

-- Existing profiles grants and owner RLS remain in force. Avoid stale multi-device writes.
create function public.save_skillo_profile(
  p_id uuid, p_revision integer, p_name text, p_university text, p_degree text,
  p_year integer, p_bio text, p_format text, p_days text[], p_avatar text,
  p_interests text[], p_teach text[], p_learn text[]
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  next_revision integer;
begin
  if auth.uid() is null or p_id is distinct from auth.uid() then
    raise exception 'Account mismatch' using errcode = '42501';
  end if;

  update public.profiles set
    full_name = trim(p_name), university = trim(p_university), degree = trim(p_degree),
    study_year = p_year, bio = p_bio, meeting_format = p_format,
    available_days = p_days, avatar_url = p_avatar, setup_complete = true,
    updated_at = now(), profile_revision = profile_revision + 1
  where id = p_id and profile_revision = p_revision
    and (avatar_url is not distinct from p_avatar or p_avatar is null
         or p_avatar ~ ('^' || p_id::text || '/[a-f0-9-]+[.](jpg|png|webp)$'))
  returning profile_revision into next_revision;

  if not found then
    raise exception 'Profile changed or unavailable' using errcode = 'P0002';
  end if;

  delete from public.profile_tags where profile_id = p_id;
  insert into public.profile_tags (profile_id, kind, label, position)
    select p_id, tags.kind, trim(item.label), item.ord
    from (values ('interest',p_interests), ('teach',p_teach), ('learn',p_learn)) tags(kind,labels)
    cross join lateral unnest(tags.labels) with ordinality as item(label,ord);
  return next_revision;
end;
$$;
revoke all on function public.save_skillo_profile(uuid,integer,text,text,text,integer,text,text,text[],text,text[],text[],text[]) from public, anon;
grant execute on function public.save_skillo_profile(uuid,integer,text,text,text,integer,text,text,text[],text,text[],text[],text[]) to authenticated;

-- Abort on a pre-existing bucket so its contents and visibility are never changed silently.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars','avatars',false,5242880,array['image/jpeg','image/png','image/webp']);

-- Restrictive policies also bound any existing permissive policies for this bucket.
create policy skillo_avatar_boundary on storage.objects as restrictive for all to public
  using (bucket_id <> 'avatars' or
    (select auth.uid())::text = split_part(name,'/',1))
  with check (bucket_id <> 'avatars' or
    ((select auth.uid())::text = split_part(name,'/',1)
      and name ~ '^[^/]+/[a-f0-9-]+[.](jpg|png|webp)$'));
create policy skillo_avatar_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and split_part(name,'/',1) = (select auth.uid())::text);
create policy skillo_avatar_create on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and split_part(name,'/',1) = (select auth.uid())::text);
create policy skillo_avatar_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and split_part(name,'/',1) = (select auth.uid())::text);

notify pgrst, 'reload schema';
commit;
