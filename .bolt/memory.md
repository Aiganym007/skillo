# Project memory

## Product intent & audience

- **Skillo** — social platform for university students: interest matching, skill sharing, friendship, community meetups, personal development. Explicitly not a dating app; skill exchange is never required to make friends.
- Slogan: "Find your people. Share your skills. Grow together."
- Audience: university students; tone should feel peer-to-peer and community-oriented.

## Brand personality & voice

- Friendly, youthful, premium, community-focused — never romantic/dating-adjacent framing.
- Fictional realistic student profiles for demo data.

## Visual design & UX direction

- Colors: primary `#7254D5`, secondary `#A78BFA`, background `#F8F7FC`, text `#1F2937`; white cards with subtle borders and shadows.
- Font: Plus Jakarta Sans. Rounded corners, clean typography, consistent spacing.
- Avoid excessive gradients and unnecessary animations.
- Desktop sidebar navigation; responsive bottom/tab nav on mobile.
- Global chrome: logo, search with Students/Skills/Meetups tabs, EN/RU/KK language switcher, notifications dropdown, avatar + account menu.
- Consistent buttons, forms, cards, modals; loading/empty/error states required everywhere.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript, Tailwind, React Router, lucide-react icons; `@/` path alias. (Global styling/icon/package rules live in `.bolt/prompt`.)
- 14 pages: Landing, Login/Registration, Profile Setup, Discover, Meetups, Friends, Messages, Skillo AI, My Progress, Dashboard, Achievements, My Profile, Settings, Admin Panel.
- Structure: separated `pages/`, `components/`, `layouts/`, `types/`, `services/`, mock data; i18n structure for EN (default), RU, KK.
- Current stage: frontend-only with mock data; data resets on reload. Admin CRUD actions are in-memory and labeled preview-only. No fake auth or fake AI as production features; no payments; no backend/DB; future integration targets an existing external Supabase project (do NOT use Bolt Database).
- Completed this turn: Progress (goals + progress bars + timeline), Achievements (featured + earned/in-progress badges), My Profile (inline edit), Settings (language, toggles, password-change placeholder), Admin Panel (5 tabs), full router wiring; typecheck and production build pass.
- Technical notes: language context (`useLanguage`/`t`) must be invoked in layout components (mobile nav previously referenced `t` without the hook); a student lookup service requires a one-time index initialization at startup for `getStudent` to work.

## Open questions & assumptions

- UI behavior unverified by click-through — awaiting user review of preview.
- Supabase schema/auth wiring deferred; assumption: mock services will be swapped for real backend behind the same service interfaces.
- Exact i18n copy for RU/KK not yet user-reviewed.
- Password-change in Settings is a placeholder; real flow pending Supabase auth integration.