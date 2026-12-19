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
4. In **Storage → Buckets → avatars**, verify private access, a 5 MiB limit and JPEG, PNG and WebP MIME types. Check that the project upload limit permits 5 MiB. Do not add a public read policy. Step 06 initially restricts avatar reads and writes to the owner. Step 07 changes peer visibility through the dedicated discovery interface described below.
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

## Step 07 Discover and matching

Discover loads completed profiles of other authenticated students through
`discover_students(p_after)`. It includes a read-only student profile, localized
match reasons, a score breakdown, search, filters and sorting. Search covers names,
skills, interests, university and major, including education aliases in all three
languages. Separate university, major, teach and learn filters combine with
meeting format, all selected weekdays and minimum score using AND. A student
with the "Both" meeting preference satisfies either individual format filter.
Selecting "Both" specifically requires that preference. Name sorting is
locale-aware. Equal scores or names use the student UUID as the tie-breaker.

Profile data is fetched on entry, when the account's profile revision changes,
and on Refresh. Search, filtering and language switching operate locally.
The RPC returns up to 200 profiles per request using a UUID cursor; avatar
signing uses batches of up to 100 paths. The current implementation keeps the
candidate set in memory for exact client-side ranking.

### Matching formula

Let (L_A,T_A) be the viewer's sets of wanted and offered skills, and (L_B,T_B)
the candidate's sets. All comparisons use unique nonempty labels after Unicode
NFKC normalization, lowercasing, trimming and collapsing whitespace. Skill
matching compares complete labels, including punctuation. No substring scoring
is used. For example, Java and JavaScript are different skills.

| Criterion | Maximum points | Normalized value |
| --- | ---: | --- |
| Skill compatibility | 50 | ½ × (indicator of nonempty L_A ∩ T_B + indicator of nonempty T_A ∩ L_B) |
| Interests | 15 | Size of intersection / size of union |
| Availability | 15 | Size of intersection / size of union, using valid weekday identifiers |
| Meeting format | 10 | 1 when both formats are specified and equal or either is Both, otherwise 0 |
| University | 10 | 1 when nonempty canonical university keys agree, otherwise 0 |

An empty union produces zero. Unknown or missing formats contribute zero.
University keys resolve unique exact English, Russian and Kazakh catalog names
or aliases to the stable English value. Ambiguous aliases and custom entries
compare as normalized literal text. Values stored in the database remain intact.

The total is **round(50 × skill + 15 × interest + 15 × availability + 10 × format + 10 × university)**,
clamped to [0,100]. Individual contributions are calculated before rounding.
Weights are defined in `src/services/discoverMatching.ts`.

Examples:

- Mutual complementary skills, identical nonempty interests and days,
  compatible formats, same university: 50 + 15 + 15 + 10 + 10 = **100**.
- One-directional exchange only: 25 points. No exchange: 0 skill points.
- Mutual skills, one of three distinct interests in common, two of four distinct
  days in common, compatible formats and different universities:
  50 + 5 + 7.5 + 10 + 0 = 72.5, rounded to **73**.

### Step 07 database migration

In the same Supabase project where both Step 06 migrations were applied, open
**SQL Editor → New query**. Paste the entire
[Step 07 migration](supabase/migrations/20261219070000_discover_profiles.sql)
and run it once before deploying the updated frontend.

The migration expects the existing Step 06 owner policies and private avatars
bucket. It adds restrictive owner-only boundaries to direct profile and tag
table access. The authenticated, read-only `discover_students` security-definer
RPC returns an explicit set of discovery fields and excludes incomplete profiles
and the caller. `skillo_discoverable_avatar` checks the exact current Storage
reference of completed profiles. Storage SELECT permits this reference and the
viewer's own files. Restrictive INSERT, UPDATE and DELETE policies require the
owner's UUID folder. Existing avatar settings, profile saving RPCs and revision
checks are retained. Neither function gives anonymous callers execution rights.

The bucket remains private. Signed URLs expire after 15 minutes. They are bearer
links while valid, so use Refresh if a photo has expired. Unreferenced files,
incomplete profiles' photos and external legacy URLs use the avatar fallback
for other students. Authenticated discovery is the current visibility model.
Account settings privacy toggles remain a demo until their later implementation.

### Testing

Run the following checks from the repository root.

```sh
npm run typecheck
npm run lint
npm run build
node --experimental-strip-types --test tests/*.test.mjs
```

Optional isolated integration checks use PGlite and Playwright installed in a
temporary directory. They require no live Supabase credentials.

- `PGLITE_MODULE=/absolute/path/to/pglite/dist/index.js node tests/discover.database.mjs`
  applies the migration chain to a simulated Step 04 baseline and tests database policies.
- Start Vite on localhost port 5197. Set `PLAYWRIGHT_MODULE` to the installed
  Playwright `index.mjs`, set `PLAYWRIGHT_BROWSERS_PATH` if using a custom
  browser installation, then run `node tests/discover.browser.mjs`. Set
  `BROWSER_ENGINE=webkit` to select WebKit. The harness intercepts the Supabase
  module and blocks external requests.

Live acceptance: create completed test profiles with complementary skills, one
incomplete profile and an unrelated account. Verify self/incomplete exclusion,
score reasons, search and filters, private profile viewing, avatar upload and
replacement, login/logout, setup/edit persistence, and language switching.
Verify signed URLs against the actual Storage API and check that other accounts
cannot modify profile/tag rows or write/delete avatar files. Make sure an anonymous
request to the discovery RPC is rejected.

### Known limitations

This version fetches all completed candidates to rank and filter them locally.
Larger datasets will benefit from server-side ranking and pagination. Changes from
other devices become visible on Refresh or re-entry into Discover. Signed URLs can
remain usable until expiration, while the current-reference policy prevents issuing
new peer URLs for an obsolete file. Skills entered as unrelated custom translations
are matched by their normalized literal labels. Discovery uses the existing
completion flag, and legacy education text is preserved. Other social, global search,
AI and progress features still use their existing previews.

## Step 07.1 Friends

Apply [20261219071000_friendships.sql](supabase/migrations/20261219071000_friendships.sql)
once in the existing Supabase SQL Editor after the Step 07 discovery migration.
The `friendships` table stores one unordered student pair, with real UUIDs and
pending or accepted status. Both users must have completed setup to send a
request. Only the recipient can accept or decline, only the sender can cancel,
and either friend can remove an accepted connection. Decline, cancel and remove
delete the relationship so a new request can be sent later. Each new request
has a unique ID to prevent a stale action affecting a later relationship.

Direct client access is read-only and participant-bound. The authenticated
`change_friendship` RPC performs transitions, and `list_friendships` returns
only the caller's relationships and their peers' basic display fields. Avatar
reads continue to follow Step 07's private Storage policy.

Discover, Friends, My Profile, dashboard and incoming friend-request
notifications share account-scoped relationship state. Successful actions
refresh immediately, and other devices refresh when the tab regains focus or
every 15 seconds while visible. Connection totals count accepted rows only.
Legacy standalone degree labels are formatted for display without updating the
stored values.

The local database harness now verifies the friendship migration and lifecycle
after Step 07. The browser harness also exercises request actions, shared page
state, profile count persistence and friendship load errors. Run the Step 07
test commands above. The hosted Supabase RPC and Storage API still require
live acceptance with two separate accounts.
