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
