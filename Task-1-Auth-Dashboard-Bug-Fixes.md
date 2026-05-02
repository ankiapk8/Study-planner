# Task 1 — Auth, Dashboard, and Bug Fixes

## What & Why

Add Replit Auth to protect the app, create a dashboard landing page, allow users to pick a custom schedule start date, and fix a Tailwind CSS color compatibility error that crashes the app.

---

## Done Looks Like

- The app loads without any overlay error about "oklab" color functions
- Unauthenticated visitors see a landing/login page with a "Log in" button
- After logging in, users are redirected to the dashboard
- The dashboard shows overall study progress: total topics, counts by status (Not Started / In Progress / Done / Revised), and a per-subject breakdown
- The dashboard has a date picker input that lets the user set the schedule start date (defaults to today); changing it regenerates the study schedule from that date
- The schedule calendar and CSV export both use the user-selected start date, not a hardcoded one
- The nav/header shows the logged-in user's name and a "Log out" button
- All existing routes (subject and topic pages) remain accessible only when authenticated; unauthenticated requests redirect to the login page
- The auth session persists across page reloads

## Out of Scope

- Migrating localStorage data to the backend database
- Per-user data isolation (topics remain shared in localStorage for now)
- Mobile auth

---

## Tasks

### 1. Fix the oklab / Tailwind color error
The app crashes with "Attempting to parse an unsupported color function 'oklab'" from the Vite HMR error overlay. This is caused by Tailwind CSS v4 defaulting to oklch/oklab color space which some browser/Vite combinations cannot parse.

Fix by adding a PostCSS plugin:
- Install `@csstools/postcss-oklab-function` as a devDependency in the study-scheduler artifact
- Create `artifacts/study-scheduler/postcss.config.js`:
  ```js
  export default {
    plugins: {
      "@tailwindcss/vite": {},
      "@csstools/postcss-oklab-function": { preserve: false },
    },
  };
  ```
- This converts all oklch/oklab colors to compatible rgb/hsl at build time

---

### 2. Backend auth setup
Follow the Replit Auth skill:
- Add auth endpoints to the OpenAPI spec and run codegen
- Copy the auth DB schema (sessions table + users table) and push with `drizzle-kit push`
- Copy the server auth lib (`lib/auth.ts`), middleware (`authMiddleware.ts`), and routes (`routes/auth.ts`)
- Wire up `app.ts` in this order: cors → cookieParser → express.json → authMiddleware → router
- Mount the auth router in `routes/index.ts` under `/api`

Required DB tables:
```sql
-- Sessions (mandatory for Replit Auth)
sessions (sid varchar PK, sess jsonb NOT NULL, expire timestamp NOT NULL)
Index on expire column.

-- Users
users (
  id varchar PK DEFAULT gen_random_uuid(),
  email varchar UNIQUE,
  first_name varchar,
  last_name varchar,
  profile_image_url varchar,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
)
```

Auth routes to expose under `/api`:
- `GET /login` — start OIDC PKCE flow, redirect to provider
- `GET /callback` — exchange code, upsert user to DB, create session, set cookie, redirect
- `GET /logout` — delete session, clear cookie, redirect to OIDC end_session
- `GET /auth/user` — return `{ user }` or `{ user: null }`

---

### 3. Frontend auth integration
- Copy the `replit-auth-web` browser package into `lib/replit-auth-web/`
- Add it as a workspace dependency in `artifacts/study-scheduler/package.json`
- Update both tsconfig files with the new `@workspace/replit-auth-web` reference
- Create `useAuth()` hook (fetches `GET /api/auth/user` on mount):
  ```ts
  // Returns:
  { user: AuthUser | null, isLoading: boolean, isAuthenticated: boolean,
    login: () => void, logout: () => void }
  // login() → window.location.href = "/api/login?returnTo={BASE_URL}"
  // logout() → window.location.href = "/api/logout"
  ```
- Create `AuthGate` component:
  - If `isLoading`: show centered spinner
  - If not authenticated: show sign-in screen with feature bullet list + "Sign In to Continue" button
  - If authenticated: render children
- Wrap the app's `<Router>` in `<AuthGate>` inside `App.tsx`
- Show a first-login `WelcomeModal` (keyed by `welcomed-{userId}` in localStorage):
  - User avatar or initials, name, feature highlights, "Accept & Start Planning" button

---

### 4. Configurable schedule start date
- Replace any hardcoded start date with a value from localStorage key `"schedule-start-date"`
- Default = today (not a hardcoded month/year)
- Helper functions in `lib/topics.ts`:
  ```ts
  getScheduleStartDate(): Date   // reads localStorage, falls back to new Date()
  setScheduleStartDate(d: Date)  // writes to localStorage
  getScheduleWindowDays(start: Date): number  // remaining days in that month
  isoDate(d: Date): string       // "YYYY-MM-DD"
  ```
- All schedule generation (`computeSchedule`, CSV exports) must call `getScheduleStartDate()` — no hardcoded dates
- Add `calendarKey` state that increments when the date changes, forcing `<CalendarView>` to remount with the new date

---

### 5. Dashboard page
Build (or redesign) the `/` home page as a dashboard:

**Stats section** — 4 cards:
- Total topics (blue)
- High Priority count (red)
- Completed = Done + Revised (green)
- Not Started (slate)

**Progress bar** — overall completion % with color-coded legend (Not Started / In Progress / Done / Revised)

**Priority breakdown** — segmented bar (High=red, Medium=amber, Low=blue) with legend

**Completion per subject** — for each parent subject with >0 topics:
- Icon + name + total count + completion %
- Segmented bar: Done (emerald) / Revised (dark green) / In Progress (amber) / Not Started (grey remainder)
- Per-status pill counts below the bar

**Schedule start date picker** — `<input type="date">` in the dashboard header row, persists to localStorage, triggers schedule regeneration

**Subject navigation cards** — 5 parent-subject buttons linking to sub-pages

All data pulled from the existing topic utilities (localStorage or API).

---

### 6. Header / nav update
- Show logged-in user's display name and profile avatar (or initials fallback) in a top bar
- Show "Sign Out" ghost button that calls `logout()`
- Subtitle: "Final Year Medicine"

---

## Relevant Files

```
artifacts/study-scheduler/vite.config.ts
artifacts/study-scheduler/postcss.config.js       ← new
artifacts/study-scheduler/src/App.tsx
artifacts/study-scheduler/src/lib/topics.ts
artifacts/study-scheduler/src/components/auth-gate.tsx        ← new
artifacts/study-scheduler/src/components/welcome-modal.tsx    ← new
artifacts/study-scheduler/src/pages/home.tsx
artifacts/api-server/src/app.ts
artifacts/api-server/src/lib/auth.ts              ← new
artifacts/api-server/src/middlewares/authMiddleware.ts        ← new
artifacts/api-server/src/routes/auth.ts           ← new
artifacts/api-server/src/routes/index.ts
lib/db/src/schema/auth.ts                         ← new
lib/db/src/schema/index.ts
lib/api-spec/openapi.yaml
lib/replit-auth-web/src/use-auth.ts               ← new
lib/replit-auth-web/src/index.ts                  ← new
```
