# Step 04 database baseline

The remote definitions have not been verified. The [Step 06 migration](20261219060000_profile_details.sql) requires an existing Step 04 installation. See the [setup instructions](../../README.md#step-06-profiles-and-photos). Do not reset the existing database or replay a baseline against it.

## Source definitions needed

Provide the original applied SQL including later changes, or a reviewed schema-only export of the Skillo objects. Include the following items.

- Schema ownership and privileges, extensions or other dependencies used by the application.
- Complete `public.profiles` definition including types, defaults, nullability, constraints, primary key, foreign key to `auth.users` with update and delete actions, and indexes.
- RLS enablement and force settings, every policy with roles, command, mode, USING and WITH CHECK expressions, and applicable grants, revokes and default privileges.
- Application functions with full bodies, owners, execution privileges, security mode and search path settings.
- Application triggers on profiles and Auth tables, including `on_auth_user_created`, with their timing, events, conditions and enabled state.

## Export guidance

With an authorized PostgreSQL connection configured locally through libpq, run the following from the repository root. Verify the target project first. Keep the export private and review function bodies for embedded secrets.

```sh
pg_dump --schema-only --schema=public --file=schema-export.sql
```

The public schema export omits triggers attached to `auth.users`. Run this read-only query in the project's Supabase SQL Editor to inspect the registration trigger and function.

```sql
SELECT pg_get_triggerdef(t.oid) AS trigger_definition,
       t.tgenabled AS enabled_state,
       pg_get_functiondef(t.tgfoid) AS function_definition,
       pg_get_userbyid(p.proowner) AS function_owner,
       p.proacl AS function_acl
FROM pg_catalog.pg_trigger AS t
JOIN pg_catalog.pg_proc AS p ON p.oid = t.tgfoid
WHERE t.tgrelid = 'auth.users'::regclass
  AND t.tgname = 'on_auth_user_created'
  AND NOT t.tgisinternal;
```

Include any additional application objects outside public separately. Exclude user records, credentials, tokens and Supabase-managed schema internals. Review the resulting migration against a disposable project before using it to provision new environments.

## Step 06 education update

Apply [20261219061000_profile_education.sql](20261219061000_profile_education.sql) once after the original profile migration. It preserves legacy degree text, adds a separate level and major, and exposes the authenticated version 2 RPC. Do not rerun the original profile migration on an existing installation.

## Step 07 discovery

After both Step 06 migrations, run [20261219070000_discover_profiles.sql](20261219070000_discover_profiles.sql) once in the existing project's SQL Editor. It keeps direct profile and tag access owner-bound, creates authenticated-only discovery and avatar-check functions, and replaces the previous avatar boundary with separate read and write restrictions. The migration checks that the avatars bucket is private. It preserves the existing profile tables, data, save functions and revision checks.

The discovery RPC intentionally runs as the trusted SQL Editor migration owner with a fixed empty search path, checks authentication explicitly, and returns only the declared discovery columns. See the [Step 07 documentation](../../README.md#step-07-discover-and-matching) for tests and live verification.

## Step 07.1 friendships

Apply [20261219071000_friendships.sql](20261219071000_friendships.sql) once after
the Step 07 discovery migration. It creates participant-only relationships with
a unique unordered pair and authenticated RPCs for listing and transitioning
them. Existing profiles, discovery and private Storage policies are reused.

## Step 08 meetups

Apply [20261219080000_meetups.sql](20261219080000_meetups.sql) once after
the Step 07.1 friendship migration. It creates protected meetup, participant
and recipient-specific notification tables. All meetup membership and organizer
operations use authenticated RPCs. The meetup row lock serializes capacity
changes, joins, leaves and cancellations. Public listing omits links and
locations; the detail RPC requires current registration. See the
[README](../../README.md#step-08-meetups) for setup, security and local test instructions.

## Step 09 messaging

Apply [20261219090000_messaging.sql](20261219090000_messaging.sql) once after
Step 08. It creates unique unordered conversations, per-member read and
change tracking, and persistent messages. Authenticated RPCs enforce
relationship state, single-introduction limits, idempotent sends, reply
ownership, edits and deletion. A friendship trigger retains introduction
blocks after declines/removal and emits change signals for existing chats.
Only `chat_members` is published to `supabase_realtime`, with owner-only
SELECT policies. The migration verifies that the Supabase-managed
`realtime.messages` table exists with RLS already enabled before creating chat
tables. Hosted Supabase delegates policy creation to the SQL Editor's
`postgres` role. See the [Supabase troubleshooting guide](https://supabase.com/kb/troubleshooting/realtime-must-be-owner-of-table-messages).
If the original migration rolled back on a table ownership error, run the
entire corrected migration. Configure Realtime private-channel authorization as
described in the [README](../../README.md#step-09-real-time-messaging).

## Step 10 global search

Apply [20261220010000_global_search.sql](20261220010000_global_search.sql) once
in SQL Editor as `postgres`, after Step 09. It creates the internal
`skillo_search` schema, a restricted multilingual alias catalog, normalized
lookup and `pg_trgm` indexes, and authenticated read-only RPCs
`search_skillo_students`, `search_skillo_skills`, and `search_skillo_meetups`.
The migration uses the installed `pg_trgm` extension schema or creates the
extension in `extensions` if needed. Existing records, grants, RLS policies
and private Storage remain intact. Authenticated users can execute only the
internal text transforms needed to maintain profile/tag expression indexes.
The alias table and other helpers remain restricted. No additional Realtime
settings are needed.
See the [README](../../README.md#step-10-global-search) for setup, ranking,
security and testing instructions. Future alias catalog changes should use
additional migrations.
