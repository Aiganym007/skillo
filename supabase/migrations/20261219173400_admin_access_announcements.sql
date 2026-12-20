begin;

-- =========================================
-- 1. User roles
-- =========================================

create table public.user_roles (

    user_id uuid primary key
        references auth.users(id) on delete cascade,

    role text not null default 'student'
        check (role in ('student', 'admin')),

    assigned_at timestamptz not null default now()
);

alter table public.user_roles
enable row level security;

revoke all on public.user_roles
from public, anon, authenticated;


-- Users cannot assign admin roles through the API.


-- =========================================
-- 2. Private admin functions
-- =========================================

create schema if not exists skillo_admin_private;

revoke all on schema skillo_admin_private
from public, anon, authenticated;

grant usage on schema skillo_admin_private
to authenticated;


create function skillo_admin_private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$

    select exists (

        select 1
        from public.user_roles

        where user_id = (select auth.uid())
          and role = 'admin'

    );

$$;

revoke all on function
skillo_admin_private.is_admin()
from public, anon, authenticated;

grant execute on function
skillo_admin_private.is_admin()
to authenticated;


-- Return the current user's role

create function public.get_skillo_role()
returns text
language sql
stable
security invoker
set search_path = ''
as $$

    select case

        when skillo_admin_private.is_admin()
        then 'admin'

        else 'student'

    end;

$$;

revoke all on function
public.get_skillo_role()
from public, anon, authenticated;

grant execute on function
public.get_skillo_role()
to authenticated;


-- =========================================
-- 3. Announcements table
-- =========================================

create table public.announcements (

    id uuid primary key default gen_random_uuid(),

    title_en text not null
        check (char_length(trim(title_en)) between 1 and 120),

    title_ru text not null
        check (char_length(trim(title_ru)) between 1 and 120),

    title_kk text not null
        check (char_length(trim(title_kk)) between 1 and 120),

    body_en text not null
        check (char_length(trim(body_en)) between 1 and 1000),

    body_ru text not null
        check (char_length(trim(body_ru)) between 1 and 1000),

    body_kk text not null
        check (char_length(trim(body_kk)) between 1 and 1000),

    is_published boolean not null default false,

    created_by uuid
        default auth.uid()
        references auth.users(id) on delete set null,

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now()
);


-- =========================================
-- 4. Announcements permissions
-- =========================================

alter table public.announcements
enable row level security;

revoke all on public.announcements
from public, anon, authenticated;

grant select, delete
on public.announcements
to authenticated;

grant insert (
    title_en,
    title_ru,
    title_kk,
    body_en,
    body_ru,
    body_kk,
    is_published
)
on public.announcements
to authenticated;

grant update (
    title_en,
    title_ru,
    title_kk,
    body_en,
    body_ru,
    body_kk,
    is_published
)
on public.announcements
to authenticated;


-- =========================================
-- 5. Announcements RLS policies
-- =========================================

create policy "Students can read published announcements"
on public.announcements
for select
to authenticated
using (
    is_published = true
    or (select skillo_admin_private.is_admin())
);


create policy "Admins can create announcements"
on public.announcements
for insert
to authenticated
with check (
    (select skillo_admin_private.is_admin())

    and created_by = (select auth.uid())
);


create policy "Admins can update announcements"
on public.announcements
for update
to authenticated
using (
    (select skillo_admin_private.is_admin())
)
with check (
    (select skillo_admin_private.is_admin())
);


create policy "Admins can delete announcements"
on public.announcements
for delete
to authenticated
using (
    (select skillo_admin_private.is_admin())
);


-- =========================================
-- 6. Automatically update timestamps
-- =========================================

create function skillo_admin_private.set_announcement_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    new.updated_at := now();

    return new;

end;
$$;


create trigger skillo_announcement_updated_at
before update on public.announcements
for each row
execute function
skillo_admin_private.set_announcement_updated_at();


revoke all on function
skillo_admin_private.set_announcement_updated_at()
from public, anon, authenticated;


-- =========================================
-- 7. Review moderation
-- =========================================

create policy "Admins can moderate reviews"
on public.reviews
for delete
to authenticated
using (
    (select skillo_admin_private.is_admin())
);


-- =========================================
-- 8. Admin dashboard data
-- =========================================

create function skillo_admin_private.get_admin_snapshot()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin

    -- Always verify the administrator role.

    if not skillo_admin_private.is_admin() then

        raise exception 'Admin access required'
            using errcode = '42501';

    end if;


    return jsonb_build_object(

        'counts', jsonb_build_object(

            'users', (
                select count(*) from public.profiles
            ),

            'meetups', (
                select count(*) from public.meetups
            ),

            'reviews', (
                select count(*) from public.reviews
            ),

            'announcements', (
                select count(*) from public.announcements
            )

        ),

        'users', (

            select coalesce(
                jsonb_agg(
                    to_jsonb(u)
                    order by u.created_at desc
                ),
                '[]'::jsonb
            )

            from (

                select
                    p.id,
                    p.full_name,
                    p.university,
                    p.degree,
                    p.setup_complete,
                    p.created_at,

                    coalesce(
                        ur.role,
                        'student'
                    ) as role

                from public.profiles p

                left join public.user_roles ur
                    on ur.user_id = p.id

                order by p.created_at desc
                limit 100

            ) u

        ),

        'meetups', (

            select coalesce(
                jsonb_agg(
                    to_jsonb(m)
                    order by m.starts_at desc
                ),
                '[]'::jsonb
            )

            from (

                select
                    m.id,
                    m.title,
                    m.category,
                    m.starts_at,
                    m.cancelled_at,
                    p.full_name as organizer_name

                from public.meetups m

                left join public.profiles p
                    on p.id = m.organizer_id

                order by m.starts_at desc
                limit 100

            ) m

        ),

        'reviews', (

            select coalesce(
                jsonb_agg(
                    to_jsonb(r)
                    order by r.created_at desc
                ),
                '[]'::jsonb
            )

            from (

                select
                    r.id,
                    r.rating,
                    r.comment,
                    r.created_at,
                    author.full_name as reviewer_name,
                    recipient.full_name as reviewee_name

                from public.reviews r

                left join public.profiles author
                    on author.id = r.reviewer_id

                left join public.profiles recipient
                    on recipient.id = r.reviewee_id

                order by r.created_at desc
                limit 100

            ) r

        )

    );

end;
$$;


revoke all on function
skillo_admin_private.get_admin_snapshot()
from public, anon, authenticated;

grant execute on function
skillo_admin_private.get_admin_snapshot()
to authenticated;


-- =========================================
-- 9. Admin API
-- =========================================

create function public.get_skillo_admin_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$

    select skillo_admin_private.get_admin_snapshot();

$$;


revoke all on function
public.get_skillo_admin_snapshot()
from public, anon, authenticated;

grant execute on function
public.get_skillo_admin_snapshot()
to authenticated;


commit;