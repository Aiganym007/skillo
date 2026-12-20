begin;

-- =========================================
-- 1. Reviews
-- =========================================

create table public.reviews (
    id uuid primary key default gen_random_uuid(),

    reviewer_id uuid not null
        default auth.uid()
        references public.profiles(id) on delete cascade,

    reviewee_id uuid not null
        references public.profiles(id) on delete cascade,

    rating integer not null
        check (rating between 1 and 5),

    comment text not null
        check (
            char_length(trim(comment)) between 1 and 1000
        ),

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now(),

    constraint no_self_review
        check (reviewer_id <> reviewee_id),

    constraint unique_student_review
        unique (reviewer_id, reviewee_id)
);

create index reviews_reviewee_id_idx
on public.reviews(reviewee_id);


-- =========================================
-- 2. Notifications
-- =========================================

create table public.notifications (
    id uuid primary key default gen_random_uuid(),

    recipient_id uuid not null
        references auth.users(id) on delete cascade,

    actor_id uuid
        references auth.users(id) on delete set null,

    kind text not null
        check (
            kind in (
                'friend-request',
                'friend-accepted',
                'achievement',
                'review',
                'message'
            )
        ),

    entity_id text not null,

    created_at timestamptz not null default now(),

    read_at timestamptz
);

create index notifications_recipient_created_idx
on public.notifications(recipient_id, created_at desc);

create index notifications_unread_idx
on public.notifications(recipient_id)
where read_at is null;


-- =========================================
-- 3. Row Level Security
-- =========================================

alter table public.reviews
enable row level security;

alter table public.notifications
enable row level security;


-- =========================================
-- 4. Database permissions
-- =========================================

revoke all on public.reviews
from public, anon, authenticated;

revoke all on public.notifications
from public, anon, authenticated;

grant select, delete
on public.reviews
to authenticated;

grant insert (reviewee_id, rating, comment),
      update (rating, comment)
on public.reviews
to authenticated;

grant select
on public.notifications
to authenticated;

grant update (read_at)
on public.notifications
to authenticated;


-- =========================================
-- 5. Private schema
-- =========================================

create schema if not exists skillo_social_private;

revoke all on schema skillo_social_private
from public, anon, authenticated;

grant usage on schema skillo_social_private
to authenticated;


-- =========================================
-- 6. Determine eligible review candidates
-- =========================================

create function skillo_social_private.review_candidate_ids()
returns table (profile_id uuid)
language sql
stable
security definer
set search_path = ''
as $$

    with viewer as (
        select auth.uid() as uid
    ),

    finished_meetups as (
        select
            m.id,
            m.organizer_id,
            m.starts_at
                + m.duration_minutes * interval '1 minute'
                as ends_at
        from public.meetups m
        cross join viewer v
        where v.uid is not null
          and m.cancelled_at is null
          and m.starts_at
              + m.duration_minutes * interval '1 minute'
              <= now()
          and (
              m.organizer_id = v.uid
              or exists (
                  select 1
                  from public.meetup_participants p
                  where p.meetup_id = m.id
                    and p.profile_id = v.uid
                    and p.joined_at <= m.starts_at
                        + m.duration_minutes * interval '1 minute'
              )
          )
    ),

    candidates as (

        -- Confirmed friends

        select
            case
                when f.requester_id = v.uid
                then f.recipient_id
                else f.requester_id
            end as profile_id

        from public.friendships f
        cross join viewer v

        where f.status = 'accepted'
          and (
              f.requester_id = v.uid
              or f.recipient_id = v.uid
          )

        union

        -- Organizers of shared completed meetups

        select m.organizer_id
        from finished_meetups m

        union

        -- Participants of shared completed meetups

        select p.profile_id
        from public.meetup_participants p
        join finished_meetups m
          on m.id = p.meetup_id
        where p.joined_at <= m.ends_at
    )

    select distinct c.profile_id
    from candidates c
    cross join viewer v
    where v.uid is not null
      and c.profile_id <> v.uid;

$$;

revoke all on function
skillo_social_private.review_candidate_ids()
from public, anon, authenticated;

grant execute on function
skillo_social_private.review_candidate_ids()
to authenticated;


-- =========================================
-- 7. Get review candidates through API
-- =========================================

create function public.get_skillo_review_candidates()
returns table (
    id uuid,
    full_name text
)
language sql
stable
security invoker
set search_path = ''
as $$

    select
        p.id,
        p.full_name::text

    from public.profiles p

    join skillo_social_private.review_candidate_ids() c
      on c.profile_id = p.id

    order by p.full_name;

$$;

revoke all on function
public.get_skillo_review_candidates()
from public, anon, authenticated;

grant execute on function
public.get_skillo_review_candidates()
to authenticated;


-- =========================================
-- 8. Reviews policies
-- =========================================

create policy "Students can view reviews"
on public.reviews
for select
to authenticated
using (true);


create policy "Students can create eligible reviews"
on public.reviews
for insert
to authenticated
with check (
    reviewer_id = (select auth.uid())

    and exists (
        select 1

        from skillo_social_private.review_candidate_ids() c

        where c.profile_id = reviewee_id
    )
);


create policy "Authors can update own reviews"
on public.reviews
for update
to authenticated
using (
    reviewer_id = (select auth.uid())
)
with check (
    reviewer_id = (select auth.uid())
);


create policy "Authors can delete own reviews"
on public.reviews
for delete
to authenticated
using (
    reviewer_id = (select auth.uid())
);


-- =========================================
-- 9. Notifications policies
-- =========================================

create policy "Users can view own notifications"
on public.notifications
for select
to authenticated
using (
    recipient_id = (select auth.uid())
);


create policy "Users can mark own notifications as read"
on public.notifications
for update
to authenticated
using (
    recipient_id = (select auth.uid())
)
with check (
    recipient_id = (select auth.uid())
);


-- =========================================
-- 10. Student average rating
-- =========================================

create view public.student_ratings
with (security_invoker = true)
as

select
    reviewee_id as student_id,
    round(avg(rating), 1) as average_rating,
    count(*) as review_count

from public.reviews

group by reviewee_id;

revoke all on public.student_ratings
from public, anon, authenticated;

grant select on public.student_ratings
to authenticated;


-- =========================================
-- 11. Update review timestamp
-- =========================================

create function skillo_social_private.set_review_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    new.updated_at := now();

    return new;

end;
$$;

create trigger skillo_review_updated_at_trigger
before update on public.reviews
for each row
execute function
skillo_social_private.set_review_updated_at();


-- =========================================
-- 12. New review notification
-- =========================================

create function skillo_social_private.notify_new_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    insert into public.notifications (
        recipient_id,
        actor_id,
        kind,
        entity_id
    )
    values (
        new.reviewee_id,
        new.reviewer_id,
        'review',
        new.id::text
    );

    return new;

end;
$$;

create trigger skillo_new_review_notification
after insert on public.reviews
for each row
execute function
skillo_social_private.notify_new_review();


-- =========================================
-- 13. Achievement notification
-- =========================================

create function skillo_social_private.notify_new_achievement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    insert into public.notifications (
        recipient_id,
        kind,
        entity_id
    )
    values (
        new.user_id,
        'achievement',
        new.achievement_id
    );

    return new;

end;
$$;

create trigger skillo_achievement_notification
after insert on public.user_achievements
for each row
execute function
skillo_social_private.notify_new_achievement();


-- =========================================
-- 14. Friendship notifications
-- =========================================

create function skillo_social_private.notify_friendship()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    previous_status text := null;
begin

    if tg_op = 'UPDATE' then
        previous_status := old.status;
    end if;

    if new.status = 'pending'
       and previous_status is distinct from new.status
    then

        insert into public.notifications (
            recipient_id,
            actor_id,
            kind,
            entity_id
        )
        values (
            new.recipient_id,
            new.requester_id,
            'friend-request',
            new.id::text
        );

    elsif new.status = 'accepted'
       and previous_status is distinct from new.status
    then

        insert into public.notifications (
            recipient_id,
            actor_id,
            kind,
            entity_id
        )
        values (
            new.requester_id,
            new.recipient_id,
            'friend-accepted',
            new.id::text
        );

    end if;

    return new;

end;
$$;

create trigger skillo_friendship_notification
after insert or update of status
on public.friendships
for each row
execute function
skillo_social_private.notify_friendship();


-- =========================================
-- 15. Import existing achievement history
-- =========================================

insert into public.notifications (
    recipient_id,
    kind,
    entity_id,
    created_at
)
select
    user_id,
    'achievement',
    achievement_id,
    earned_at

from public.user_achievements;


-- =========================================
-- 16. Restrict direct trigger execution
-- =========================================

revoke all on function
skillo_social_private.set_review_updated_at()
from public, anon, authenticated;

revoke all on function
skillo_social_private.notify_new_review()
from public, anon, authenticated;

revoke all on function
skillo_social_private.notify_new_achievement()
from public, anon, authenticated;

revoke all on function
skillo_social_private.notify_friendship()
from public, anon, authenticated;

commit;