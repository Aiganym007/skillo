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
4. Sign out. Try an incorrect password and check that access stays blocked. Sign in with the correct password and expect `/dashboard`.
5. Refresh a protected page, check the identity on `/profile`, then sign out and revisit the page. Verify that switching accounts clears temporary edits.
6. Check translated messages in all three languages. Admin navigation is hidden and authenticated visits to `/admin` redirect to the dashboard pending role-based access control.

Profile edits are temporary until Step 06. Social features, AI and progress data remain previews.

## Project checks

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check application TypeScript |
| `npm run lint` | Run ESLint |
| `npm run build` | Build production assets in `dist/` |
| `npm run preview` | Serve the production build locally |
