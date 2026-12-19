# Skillo

Skillo is a student skill-exchange and networking app built with React, TypeScript, Vite, Tailwind CSS and Supabase. The interface supports English, Russian and Kazakh.

## Local setup

Use Node.js 22.12 or later in the 22.x series and npm. From the repository root, install dependencies and create a local configuration if one does not already exist.

```sh
npm ci
cp -n .env.example .env
```

In the Supabase dashboard, copy the project URL into `VITE_SUPABASE_URL` and the publishable key into `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env`. Vite exposes these variables to browsers. Keep database passwords, access tokens and secret or service-role keys out of the frontend.

Run `npm run dev` and open the URL printed by Vite. Restart Vite after changing the environment. Set the same two variables in your deployment environment before building.

## Supabase configuration

Use an existing configured Skillo project. The [migration notes](supabase/migrations/README.md) explain the missing database baseline. A fresh Supabase project needs that baseline before profile loading can work.

Enable email and password authentication. Configure the Auth site URL and allowed redirects for the app origins you use. For local development, check the port printed by Vite. Use a reachable mailbox when email confirmation is enabled.

The app uses one client in `src/lib/supabase.ts`. Registration supplies `full_name` as user metadata for the existing `on_auth_user_created` trigger. The frontend reads the current account's row from `public.profiles` by UUID. Keep RLS enabled and anonymous profile access disabled.

## Verify authentication

1. Open a private window and visit `/profile`. Expect a redirect to `/login`.
2. Register at `/register` with a full name, email and password of at least eight characters. With an immediate session, expect `/setup`. Otherwise, follow the confirmation email and sign in if needed.
3. Check that the Auth user and profile have the same UUID and that the profile contains the submitted name.
4. Sign out. Try an incorrect password and check that access stays blocked. Sign in with the correct password and expect `/setup` for incomplete profiles or `/dashboard` for completed profiles.
5. Refresh a protected page, check the identity on `/profile`, then sign out and revisit the page. Verify that switching accounts clears temporary edits.
6. Check translated messages in all three languages. Admin navigation is hidden and authenticated visits to `/admin` redirect to the dashboard pending role-based access control.

## Step 06 profiles and photos

1. In the existing Supabase project, confirm that Step 04 is installed, including the profile creation trigger and authenticated profile read and owner update policies. Check that the `avatars` bucket and Step 06 objects do not already exist.
2. In **SQL Editor → New query**, paste the entire [Step 06 migration](supabase/migrations/20261219060000_profile_details.sql) and run it once. It creates the bucket and policies in the same transaction. A name collision aborts the transaction. Inspect the existing object before proceeding.
3. In **Table Editor**, confirm the new profile columns and `profile_tags`. Existing accounts start with `setup_complete = false`. Sign in and save the prefilled setup form. Check the profile UUID, revision, tags, availability and format after refreshing.
4. In **Storage → Buckets → avatars**, verify private access, a 5 MiB limit and JPEG, PNG and WebP MIME types. Check that the project upload limit permits 5 MiB. Do not add a public read policy. Only the owner can read or change files under their UUID. Other authenticated users can read profile and tag records for future matching.
5. Upload, replace and remove a photo, saving each time. Check the UUID folder after each operation. The database stores the object path in `avatar_url`. Storage requests and the profile transaction are separate. If a connection fails, check the current path before cleaning up any unreferenced files.

Social features, AI and progress data remain previews.

### Education fields

After the original Step 06 migration, run [the education migration](supabase/migrations/20261219061000_profile_education.sql) once in the same project's SQL Editor. If Step 06 is already applied, run only the education migration. Deploy the updated frontend after the migration succeeds.

The new RPC `save_skillo_profile_v2` stores `degree_level` and `academic_major` separately. The old RPC and free-text `degree` remain available. Existing users can retain their previous entry or explicitly select a level and major. The app never guesses a level from legacy text.

[Education options](src/data/education.ts) use stable English catalog values, localized display names and search aliases. Keep the first field stable when adding alternative names. Institutions were curated using the [Kazakhstan eGov directory](https://egov.kz/cms/ru/articles/university_degree/2Fvusi_rk). Major categories draw on the [higher education classifier](https://adilet.zan.kz/rus/docs/V1800017565). The suggestions are a local convenience list. Custom entries remain available.

## Project checks

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check application TypeScript |
| `npm run lint` | Run ESLint |
| `npm run build` | Build production assets in `dist/` |
| `npm run preview` | Serve the production build locally |
