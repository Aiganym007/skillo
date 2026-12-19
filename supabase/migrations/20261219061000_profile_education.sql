-- Run once after 20261219060000. Preserve the legacy degree field and original RPC.
begin;

alter table public.profiles
  add column degree_level text check (degree_level in ('bachelor','master','phd','other')),
  add column academic_major text check (trim(academic_major) <> ''),
  add constraint education_pair check ((degree_level is null) = (academic_major is null));

-- Old profiles can retain their original degree until their owner supplies both new fields.
alter table public.profiles
  drop constraint completed_profile_basics,
  add constraint completed_profile_basics check (not setup_complete or
    (coalesce(trim(full_name),'') <> '' and coalesce(trim(university),'') <> ''
      and (coalesce(trim(degree),'') <> '' or
           (degree_level is not null and academic_major is not null))));

create index profiles_university_lookup on public.profiles (lower(left(university, 160)));
create index profiles_major_lookup on public.profiles (lower(left(academic_major, 160)), degree_level);

create function public.save_skillo_profile_v2(
  p_id uuid, p_revision integer, p_name text, p_university text, p_degree_level text, p_major text,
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
    full_name = trim(p_name), university = trim(p_university), degree_level = p_degree_level, academic_major = trim(p_major),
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
revoke all on function public.save_skillo_profile_v2(uuid,integer,text,text,text,text,integer,text,text,text[],text,text[],text[],text[]) from public, anon;
grant execute on function public.save_skillo_profile_v2(uuid,integer,text,text,text,text,integer,text,text,text[],text,text[],text[],text[]) to authenticated;

notify pgrst, 'reload schema';
commit;
