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

## Step 08 Meetups

After Step 07.1, apply [20261219080000_meetups.sql](supabase/migrations/20261219080000_meetups.sql)
once in the existing Supabase project's SQL Editor. It creates meetup,
participant and notification tables without modifying previous migrations.
If these names already exist, inspect the database before applying the migration.

Students with completed profiles can create and join meetups. Start time is
stored as `timestamptz` and submitted as UTC from local date/time inputs. The
display and availability-day filter use the browser's local timezone. An event
is upcoming until its start, in progress until its end, and completed thereafter.
A cancellation overrides the time-derived status.

Capacity includes the organizer (2–200 participants), duration is 15–480
minutes, and online meeting links require HTTPS. Organizers can edit or cancel
before the start. Registered students can leave before the start, preserving
the historical registration after the event. Cancellation retains the event
and its registrations. Removing a profile cascades its owned records and
participation via the foreign keys.

### Access and concurrency

- `save_meetup` validates organizer identity and profile completion, creates
  the organizer's registration, and saves edits with a revision check.
- `change_meetup` handles join, leave and cancellation. It locks the meetup row
  before checking capacity and updating membership. Membership changes also
  update the locked row, preventing stale snapshots under stricter isolation.
- `list_meetups` returns public metadata, organizer identity/photo reference,
  participant totals and the caller's registration flag. It omits private
  fields entirely. Upcoming and ongoing meetups are discoverable by authenticated
  users. Past and cancelled records remain accessible to their participants.
- `meetup_details` requires participation for private location, HTTPS link
  and roster. Private access details are hidden after cancellation or completion.
- `meetup_notifications` retains update/cancellation notices for registered
  participants. The authenticated recipient can read their own notices and
  mark them read using `read_meetup_notification`.

The base meetup and membership tables have RLS enabled and client grants revoked.
Authenticated RPCs have explicit authorization and a fixed search path. Avatar
access follows the Step 07 private Storage model. Organizer and participant
images are signed in batches and cached briefly. Public titles/descriptions
should contain no private meeting details.

### Application behavior

The Meetups page includes search by title, topic, description and organizer,
categories, meeting format, future starts, free spots, the viewer's available days and related
skills, as well as sorting. The organizer, joined and historical sections use the
same shared account-scoped data as the dashboard and profile. The dashboard
previews future registered meetups. Profile statistics count non-cancelled
registrations and distinguish organizers from other participants. They indicate
registration history because attendance is not verified. Discovery profile
modals and the existing search preview link to public meetup details.

Changes are refreshed immediately after actions and every 15 seconds while the
app is visible or on return to the tab. Affected members receive persistent
notices for organizer changes and cancellation. Notification display loads up
to 100 recent records. The meetup list uses UUID cursor pagination and retains
results in memory at the current scale.

### Verification

Run production, TypeScript, lint and tests:

```sh
npm run build
npm run typecheck
npm run lint
node --experimental-strip-types --test tests/*.test.mjs
```

The existing `tests/discover.database.mjs` now includes Step 08 in the full
migration chain. Run it with the optional PGlite installation as described
above. `tests/meetup-concurrency.mjs` additionally tests concurrent joins
using a disposable native PostgreSQL instance (install embedded-postgres in
a temporary directory, then set `EMBEDDED_POSTGRES_MODULE` to its absolute
`dist/index.js` path).

Start Vite on localhost port 5197 and run `tests/meetup.browser.mjs` and
`tests/discover.browser.mjs` with the optional Playwright module and browser
environment settings documented above. Both harnesses intercept the Supabase
client and block external network requests.

Live acceptance requires two completed accounts and an incomplete account.
Create a capacity-two meetup, join with the second account, check that the
organizer counts toward capacity, and try another join. Verify private details
before/after joining, edit date/location/format as organizer, confirm the member's
notification, test leaving, cancellation, historical records, refresh and login.
Verify the dashboard, profile and all three languages. Hosted Supabase API and
Storage behavior have not been tested during local development.

## Step 09 real-time messaging

Apply [20261219090000_messaging.sql](supabase/migrations/20261219090000_messaging.sql)
once after Step 08 in the existing Supabase project's SQL Editor. The migration
creates conversations, participant read tracking, messages, a message change
sequence, authenticated RPCs, a friendship-change trigger and Realtime policies.
It expects Supabase's built-in `realtime.messages` table, `realtime.topic()`
function and `supabase_realtime` publication. The managed table must already
have RLS enabled. The migration checks that setting through the PostgreSQL
catalog and fails transactionally if RLS is disabled or a required object is
missing. Previous migrations remain unchanged.

### Supabase Dashboard configuration

1. In the existing project open **SQL Editor → New query**, use the `postgres`
   role, paste the complete migration and run it once. If the earlier version
   failed with `must be owner of table messages` and rolled back, retry the
   complete corrected file. Supabase manages the ownership and RLS setting of
   `realtime.messages` and delegates policy creation to `postgres`. See the
   [Supabase troubleshooting guide](https://supabase.com/kb/troubleshooting/realtime-must-be-owner-of-table-messages).
2. In **Table Editor**, verify `chat_conversations`, `chat_members` and
   `chat_messages`. RLS must remain enabled.
3. In the database Publications settings, open `supabase_realtime` and
   verify `public.chat_members` is enabled. Message bodies are deliberately
   excluded from the publication.
4. Open **Realtime Settings** and disable **Allow public access** so clients
   must use authorized private channels. The migration defines the
   `skillo-chat:<account UUID>` and `skillo-typing:<conversation UUID>`
   policies on `realtime.messages`. Existing unrelated channels are outside
   these topic-specific policies. No service-role key is needed.

Supabase's [Realtime authorization guide](https://supabase.com/docs/guides/realtime/authorization)
and [Postgres Changes guide](https://supabase.com/docs/guides/realtime/postgres-changes)
describe these settings. Private broadcast authorization is evaluated at
channel join/token refresh. The app closes typing subscriptions when
friendship access changes. Message writes always recheck authorization
in PostgreSQL.

### Database rules

One unordered profile pair identifies a conversation. Participant rows
hold monotonic read-through cursors and change versions. Accepted friends can
send messages. An outgoing pending request permits one introduction for the
pair, before the first acceptance. Cancelling, declining, deleting a message
or resending a friend request cannot reset the introduction allowance.
A decline or friendship removal preserves blocking state even if the chat
had no messages. Empty closed chats are hidden from the inbox. Accepting
a new friendship restores ordinary messaging. Existing messages remain
readable by their participants.

`open_chat` uses relationship locking and a unique pair. `send_chat_message`
uses the authenticated sender, a conversation lock, a per-sender advisory
transaction lock and a client-generated message UUID. The send limit is 40
messages per minute per sender, with a 4,000 Unicode character limit. Retries
with the same UUID return the same stored message. Edit requires a current
accepted friendship and the expected message change number. Own messages
can be deleted at any time as explicit soft-deletion tombstones. The original
body is removed on deletion, and replies reference a message in the same
conversation. Edits to the same message are limited to one per two seconds.

Only participants can read conversation/message records. Each member can read
their own tracking row and cannot directly write any messaging table.
`read_chat` advances the authenticated member's cursor to a real message
number without changing their peer's cursor. Read counts omit deleted
messages. `list_chats` returns participant-only summaries, unread totals,
relationship state and peer read cursor. `chat_message_page` provides
recent-first pages (50 messages), literal message-body search, and
incremental changes (100 rows). `chat_peer_profile` exposes the same
completed-profile visibility as Discover.

### Realtime and frontend behavior

The authenticated account provider subscribes to INSERT and UPDATE changes
on its own `chat_members` rows through Supabase Realtime. Every send, edit,
delete, read receipt and relationship transition updates participant versions.
The app refreshes summaries and requests only message changes for the active
conversation, merging by UUID and change number. Messages themselves are not
broadcast. Up-to-date data is reconciled on reconnect and browser focus.
Disconnected sessions retry through a 10-second fallback interval. Typing is
transient broadcast on an accepted friends' private conversation channel,
expires automatically after 3.5 seconds, and is not stored in chat tables.

The existing header search preview links to real conversations by student name.
Menu, mobile navigation, Dashboard, NotificationBell and Messages share the
same accepted-account unread count. Message requests contribute once to that
count; the corresponding friendship notification is suppressed when an
incoming conversation already contains a message. Read receipts are sent
only when the active chat is focused, visible and scrolled near the latest
messages. Older history is paginated and preserves scroll position; new
messages while reading older history show a jump-to-latest indicator.

Real messaging is the default. The optional Demo Mode has visibly marked,
isolated in-memory conversations, separate unread badges and no Supabase
message writes. Draft text survives conversation switches during a page visit.
Account switching remounts the provider and cleans up subscriptions/caches.

Messages persist in PostgreSQL across browser sessions, logout/login,
development server restarts and deployments. The migration does not clear
existing data. Explicit user edits and soft deletions change stored history.
Deleting an account through the profile foreign keys cascades conversations
and their messages; ordinary friendship removal never deletes a chat.

### Verification

```sh
npm run build
npm run typecheck
npm run lint
node --experimental-strip-types --test tests/*.test.mjs
```

The full `tests/discover.database.mjs` migration chain now includes messaging,
RLS and a simulated Realtime schema. Run with the optional PGlite module
described above. `tests/chat-concurrency.mjs` uses disposable native
PostgreSQL and checks concurrent conversation creation and introductory
sending. The optional Playwright `tests/messaging.browser.mjs` uses two
authenticated fixture tabs and a simulated Realtime event transport.
Run against localhost port 5197 with the same browser environment variables
documented for Step 08. The prior meetup and Discover browser tests reuse
the isolated Supabase fixture.

Live acceptance needs two completed profiles and a third unauthorized account.
Test pending introduction, request acceptance, unread counts on a different
page, typed messages, read receipts, replies/edits/deletion, reconnect,
friendship removal/restoration, refresh/login, older pages and Demo Mode.
Verify the private channel settings, actual hosted Realtime delivery, and
that a third-party account cannot subscribe to or read another conversation.

### Known limitations

This step does not implement delivery acknowledgement separate from sent/read,
attachments, group chats, voice or video. Chat summaries are paginated from
PostgreSQL and kept in memory; large inboxes may benefit from server-side
inbox pagination and more targeted unread queries. Recent messages load first;
server search pages older results. Drafts are local to the page session.
Signed avatar URLs use the existing Step 07 private Storage model.

## Step 10 global search

The application header now provides authenticated live suggestions on desktop
and mobile, with full results at `/search`. Students, skills and meetups use
real database records. Use the tabs and filters to narrow results, open a
student profile, send or respond to a friend request, open an eligible private
conversation, or view and join or leave a meetup. Search never retrieves chat
messages or conversation previews. In-conversation search remains in Messages.
The skill drilldown shows students teaching or learning the exact normalized
skill and upcoming meetups with a relevant topic.

### Supabase setup

1. Ensure Steps 06–09 have already been applied to the existing project.
2. Open **SQL Editor → New query** in the same Supabase project, use the
   `postgres` role, paste the entire
   [20261220010000_global_search.sql](supabase/migrations/20261220010000_global_search.sql)
   file and run it once. The transaction creates an internal search schema,
   alias catalog, search indexes and three authenticated RPCs. It enables
   the supported `pg_trgm` extension if needed, using an existing installation
   regardless of its schema. If the project disallows extension creation,
   enable `pg_trgm` in **Database → Extensions** before retrying the full file.
   Existing profiles, tags, meetups, friendships, messaging, private Storage
   and previously applied migrations are preserved.
3. Verify `search_skillo_students`, `search_skillo_skills`, and
   `search_skillo_meetups` exist in the public schema. The `skillo_search` schema
   is internal and requires no Data API configuration. Existing Step 09
   Realtime and private channel settings continue to apply.
4. Start the frontend and sign in as a completed student. Search for a real
   peer or meetup. The search error state indicates a connection or RPC issue
   and can be retried. No environment variable changes are required.

The extension supports indexed literal substring and trigram candidate search.
See [Supabase extensions](https://supabase.com/docs/guides/database/extensions)
and [PostgreSQL pg_trgm](https://www.postgresql.org/docs/current/pgtrgm.html).

### Ranking, normalization and filters

Text is normalized with Unicode NFKC, whitespace collapse, trimming and case
folding. The catalog snapshot comes from the existing `src/data/education.ts`
and the curated groups in `src/data/searchAliases.ts`. It covers canonical
university and academic major names, their EN/RU/KZ aliases, common skills,
meetup categories and formats. Original profile and meetup text is displayed.
Aliases support known equivalents, including KBTU / КБТУ / ҚБТУ, Programming /
Программирование / Бағдарламалау, and English / Английский / Ағылшын тілі.
Unknown labels remain searchable as entered. Translation coverage is limited to the maintained alias catalog. Other text
uses literal and local fuzzy matching.
Future catalog updates should include a new migration to synchronize the
private alias snapshot with the frontend catalog.

For each field, the direct relevance scores are 100 for an exact normalized
match, 80 for a prefix, 60 for a literal partial match and 40 for one edit
(insertion, deletion, substitution or adjacent transposition) in a word of
at least four characters. Known aliases use the applicable score minus 5.
A known alias cannot fuzzy-match a different known group. Biography and
meetup description use literal matching. If the complete query does not
match strongly, all space-separated words can match different fields and the
weakest word's score minus 10 is considered. The best applicable score wins.
Single-character queries require an exact label match. Literal highlights are
rendered as React text and `mark` elements.

Student ordering is relevance descending, existing Step 07 compatibility
score descending, then UUID ascending. The database implements the same
50/15/15/10/10 compatibility formula as `computeMatch` for global ordering
and minimum-score filtering; the UI reuses `computeMatch` for matching
reasons. Text relevance is the primary ranking criterion. Future compatibility
formula changes require a forward migration and updated parity tests. Student filters combine university, major, teaching and
learning skill, format, all selected days, and minimum compatibility.

Skills are grouped by normalized canonical label, counting distinct
completed peers per teaching or learning role. Java and JavaScript have
separate keys and counts. A partial query may return both at different
relevance levels; exact drilldown and known-skill filters distinguish them.
Skills rank by relevance, distinct student count, then normalized key.
Meetup topic matching for skill drilldown uses exact aliases or whole phrases;
only upcoming non-cancelled events qualify. Skill filters combine teaching,
learning and upcoming meetup availability.

Meetup ordering is relevance, then upcoming / running / completed / cancelled,
then start time and UUID. Personal past and cancelled meetups remain visible
only to participants, consistent with `list_meetups`. Category, format, local
calendar date and available capacity filters combine. Actual meetup details
and participation continue to use the Step 08 authorized RPCs.

### Security and performance

The three search functions are read-only, authenticated security-definer RPCs
with fixed search paths, explicit field projections and authorization checks.
Student search excludes the viewer and incomplete profiles. Skill counts and
previews use that same discoverable population. Meetup responses omit private
links and locations, including for members, and follow existing visibility.
No new table grants or permissions on existing profiles, chat, friendship or
meetup data are introduced. The private alias table has RLS enabled and no
client privileges. Authenticated profile and tag writes have schema usage and
execute rights on the two pure text normalization functions required for
expression-index maintenance. Catalog and ranking helpers stay restricted. Avatars use the existing private signed URL workflow.

Typing is debounced by 300 ms. The quick dropdown requests three rows per
category and All requests four per category. Category pages request 20 rows
with server-side filters, exact counts and stable ordering. RPC limits are
1–40 rows, 120 normalized query characters, 4 KB of filters, and offsets up to
10,000. Empty text without a selected skill does not issue a search request.
Indexed trigram candidates and normalized tag lookups narrow work before
ranking; when the database collation cannot produce trigrams for a fuzzy
term, the database falls back to direct ranking. Large broad queries and exact
counts can still require scanning many authorized records. Offset pages are
stable for an unchanged data snapshot; inserts, edits and deletes can shift
page boundaries. Hosted performance at production scale still needs measuring.

Requests are aborted on changes, and stale results are ignored. Short-lived
results and avatar URLs are cached within a mounted account. Search refreshes
on account profile changes, meetup revisions/participation changes, window
focus and every 30 seconds while active; friendship state comes directly from
the shared friendship context. Recent searches store at most eight terms per
account in local browser storage. They are cleared from the search dropdown.
Account switching remounts account-scoped state. No search history is sent to
Supabase as a separate record.

### Testing

- `npm run build`, `npm run typecheck`, `npm run lint`.
- `node --experimental-strip-types --test tests/*.test.mjs` exercises matching,
  education, meetups, messaging and search utilities.
- `PGLITE_MODULE=/absolute/path/to/@electric-sql/pglite/dist/index.js node --experimental-strip-types tests/discover.database.mjs`
  applies Steps 06–10 to disposable PostgreSQL fixtures with `pg_trgm`, and
  exercises authorization, index-assisted candidates, alias counts, rankings,
  filters, pagination, score parity and existing feature regressions.
- With Vite running on `127.0.0.1:5197` and Playwright installed, run
  `PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/global-search.browser.mjs`.
  Also run `tests/discover.browser.mjs`, `tests/meetup.browser.mjs` and
  `tests/messaging.browser.mjs` with the same environment. Set
  `BROWSER_ENGINE=webkit` to use WebKit if available. Browser tests intercept
  Supabase and block external requests, while the database tests run locally.

Hosted verification after migration: use two completed profiles and one
incomplete profile. Search names, university abbreviations, majors and
skills in all three languages. Try a typo, compare Java and JavaScript,
combine filters, navigate result pages, open profiles, send/accept a friend
request and open messaging. Join and leave a search-result meetup and confirm
its private details are visible only to participants. Test an empty search,
no results, keyboard navigation, mobile search, clear history, account
switching, and refresh. Confirm canceled meetups remain visible only to
members, and existing profiles, messages and meetups remain available.
