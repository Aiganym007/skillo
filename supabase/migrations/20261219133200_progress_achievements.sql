begin;

-- 1. Learning goals

create table public.learning_goals (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null
        default auth.uid()
        references auth.users(id) on delete cascade,

    skill text not null
        check (char_length(trim(skill)) between 1 and 100),

    milestone text not null
        check (char_length(trim(milestone)) between 1 and 500),

    deadline date not null,

    progress integer not null default 0
        check (progress between 0 and 100),

    created_at timestamptz not null default now(),

    completed_at timestamptz,

    check (
        (progress = 100) = (completed_at is not null)
    )
);

create index learning_goals_user_id_idx
on public.learning_goals(user_id);


-- 2. Achievement definitions

create table public.achievements (
    id text primary key,

    name text not null,

    description text not null,

    icon text not null,

    metric text not null,

    target integer not null check (target > 0)
);


-- 3. User achievements

create table public.user_achievements (
    user_id uuid not null
        references auth.users(id) on delete cascade,

    achievement_id text not null
        references public.achievements(id) on delete cascade,

    earned_at timestamptz not null default now(),

    primary key (user_id, achievement_id)
);


-- 4. Row Level Security

alter table public.learning_goals
enable row level security;

alter table public.achievements
enable row level security;

alter table public.user_achievements
enable row level security;


-- 5. Database permissions

revoke all on public.learning_goals
from public, anon, authenticated;

revoke all on public.achievements
from public, anon, authenticated;

revoke all on public.user_achievements
from public, anon, authenticated;

grant select, delete
on public.learning_goals
to authenticated;

grant insert (skill, milestone, deadline, progress),
      update (skill, milestone, deadline, progress)
on public.learning_goals
to authenticated;

grant select on public.achievements
to authenticated;

grant select on public.user_achievements
to authenticated;


-- 6. Learning goals policies

create policy "Users can view own goals"
on public.learning_goals
for select
to authenticated
using ((select auth.uid()) = user_id);


create policy "Users can create own goals"
on public.learning_goals
for insert
to authenticated
with check ((select auth.uid()) = user_id);


create policy "Users can update own goals"
on public.learning_goals
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);


create policy "Users can delete own goals"
on public.learning_goals
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- 7. Achievements policies

create policy "Students can view achievements"
on public.achievements
for select
to authenticated
using (true);


create policy "Users can view own earned achievements"
on public.user_achievements
for select
to authenticated
using ((select auth.uid()) = user_id);


-- 8. Initial achievements

insert into public.achievements
    (id, name, description, icon, metric, target)
values
    (
        'first_step',
        'First Step',
        'Complete your first learning goal',
        'Sprout',
        'completed_goals',
        1
    ),
    (
        'goal_getter',
        'Goal Getter',
        'Complete 5 learning goals',
        'Star',
        'completed_goals',
        5
    ),
    (
        'lifelong_learner',
        'Lifelong Learner',
        'Complete 10 learning goals',
        'GraduationCap',
        'completed_goals',
        10
    );


-- 9. Private schema for database triggers

create schema if not exists skillo_progress_private;

revoke all on schema skillo_progress_private
from public, anon, authenticated;


-- 10. Set goal completion date automatically

create function skillo_progress_private.set_goal_completion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    if new.progress = 100 then

        if tg_op = 'INSERT' then
            new.completed_at := now();

        elsif old.progress = 100 then
            new.completed_at := old.completed_at;

        else
            new.completed_at := now();

        end if;

    else
        new.completed_at := null;
    end if;

    return new;

end;
$$;


create trigger set_goal_completion_trigger
before insert or update
on public.learning_goals
for each row
execute function skillo_progress_private.set_goal_completion();


-- 11. Award achievements automatically

create function skillo_progress_private.award_goal_achievements()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    completed_count bigint;
begin

    -- Serialize achievement calculations for this user.

    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(new.user_id::text, 0)
    );

    select count(*)
    into completed_count
    from public.learning_goals
    where user_id = new.user_id
      and progress = 100;


    insert into public.user_achievements (
        user_id,
        achievement_id
    )
    select
        new.user_id,
        a.id
    from public.achievements a
    where a.metric = 'completed_goals'
      and a.target <= completed_count

    on conflict (user_id, achievement_id)
    do nothing;

    return new;

end;
$$;


create trigger award_goal_achievements_trigger
after insert or update of progress
on public.learning_goals
for each row
when (new.progress = 100)
execute function skillo_progress_private.award_goal_achievements();


-- Prevent direct execution by API users

revoke all on function
skillo_progress_private.set_goal_completion()
from public, anon, authenticated;

revoke all on function
skillo_progress_private.award_goal_achievements()
from public, anon, authenticated;

commit;