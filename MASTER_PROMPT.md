# Final Year Study Planner — Master Build Prompt

Paste this into any AI agent to recreate the full app from scratch.

---

Build me a full-stack web study scheduler app for a final-year medical student.
Use React + Vite (TypeScript) for the frontend, Express (TypeScript) for the backend API,
PostgreSQL with Drizzle ORM for the database, and Replit Auth (OpenID Connect / PKCE)
for authentication. Use Tailwind CSS v4 + shadcn/ui components for styling.
Use TanStack Query (React Query) for all API calls.

─────────────────────────────────────────
AUTHENTICATION
─────────────────────────────────────────
- Use Replit Auth (OIDC with PKCE). Never show the word "Replit" in the UI.
- Backend routes: GET /api/login → redirect to OIDC provider,
  GET /api/callback → exchange code, upsert user to DB, create session,
  GET /api/logout → end session + redirect to OIDC end_session,
  GET /api/auth/user → return current user or null.
- Sessions stored in PostgreSQL `sessions` table (sid, sess jsonb, expire timestamp).
- Users stored in PostgreSQL `users` table (id varchar PK, email, first_name,
  last_name, profile_image_url, created_at, updated_at).
- Frontend: useAuth() hook that fetches /api/auth/user on mount.
  Returns { user, isLoading, isAuthenticated, login(), logout() }.
- AuthGate component: shows loading spinner, then a sign-in screen
  (with bullet-point feature list and a "Sign In to Continue" button)
  if not authenticated, otherwise renders children.
- WelcomeModal: shown once per user on first login (keyed by `welcomed-{userId}`
  in localStorage). Shows user avatar/initials, name, feature highlights, and
  an "Accept & Start Planning" button.
- User bar at top of home page: avatar or initials placeholder, name,
  "Final Year Medicine" subtitle, "Sign Out" ghost button.

─────────────────────────────────────────
DATA MODEL
─────────────────────────────────────────
Topic interface:
  id: string (random alphanumeric)
  name: string
  subject: string
  filesAndMedia: string (URL)
  videoLink: string (URL)
  universityLecturer: string
  amboss: string (URL)
  notes: string
  status: "Not Started" | "In Progress" | "Done" | "Revised"
  difficultyLevel: "Easy" | "Medium" | "Hard"
  priority: "Low" | "Medium" | "High"
  from: string

Topics stored in PostgreSQL `user_topics` table:
  user_id varchar NOT NULL → references users(id) ON DELETE CASCADE
  storage_key varchar NOT NULL
  topics jsonb NOT NULL DEFAULT '[]'
  updated_at timestamp with time zone
  PRIMARY KEY (user_id, storage_key)

API endpoints:
  GET  /api/topics               → returns { topics: Record<storageKey, Topic[]> } for authenticated user
  PUT  /api/topics/:storageKey   → upsert topics array for that key; returns { topics }

─────────────────────────────────────────
SUBJECT HIERARCHY (14 leaf subjects)
─────────────────────────────────────────
Home page shows 5 parent subject cards:

1. Sub Medicine (🩺) — storageKeys: dermatology, family, emergency, forensic, radiology
   Sub-page shows 5 child cards navigating to individual topic pages.
2. Psychiatric (🧠) — storageKey: psychiatric
   Single leaf, navigates directly to topic page.
3. Sub Surgery (🔬) — storageKeys: ent, ophthalmology, orthopedic, neurosurgery, urology
   Sub-page shows 5 child cards.
4. Pediatric (👶) — storageKey: pediatric
   Single leaf, navigates directly.
5. Gynecology (🌸) — storageKeys: gynecology, obstetric
   Sub-page shows 2 child cards.

Route structure (wouter):
  /                          → Home
  /sub-medicine              → SubMedicine (5 child cards)
  /sub-medicine/dermatology  → TopicPage (storageKey="dermatology")
  /sub-medicine/family       → TopicPage (storageKey="family")
  /sub-medicine/emergency    → TopicPage (storageKey="emergency")
  /sub-medicine/forensic     → TopicPage (storageKey="forensic")
  /sub-medicine/radiology    → TopicPage (storageKey="radiology")
  /psychiatric               → TopicPage (storageKey="psychiatric")
  /sub-surgery               → SubSurgery (5 child cards)
  /sub-surgery/ent           → TopicPage (storageKey="ent")
  /sub-surgery/ophthalmology → TopicPage
  /sub-surgery/orthopedic    → TopicPage
  /sub-surgery/neurosurgery  → TopicPage
  /sub-surgery/urology       → TopicPage
  /pediatric                 → TopicPage (storageKey="pediatric")
  /gynecology                → Gynecology (2 child cards)
  /gynecology/gynecology     → TopicPage
  /gynecology/obstetric      → TopicPage

─────────────────────────────────────────
SCHEDULING ALGORITHM
─────────────────────────────────────────
- User picks a schedule start date (date picker, persisted to localStorage "schedule-start-date").
  Default = today.
- Schedule window = remaining days in the start date's month (inclusive).
- Sort all topics across ALL 14 subjects combined:
  1. Family Medicine always first (subject order override)
  2. Then by priority: High=0, Medium=1, Low=2
  3. Then by groupIndex (subject order)
  4. Then alphabetically by topic name
- Spread N topics over W window days:
  - If N <= W: topic i gets day offset i (one topic per day, some days empty)
  - If N > W: topic i gets day offset floor(i/N * W) (multiple topics per day)
  - Clamp to window-1 maximum
- First Study Date = startDate + dayOffset
- Second Study Date = First Study Date + 14 days
- Used for both the calendar display and the CSV export.

─────────────────────────────────────────
HOME PAGE FEATURES
─────────────────────────────────────────
Three collapsible accordion sections (CSS grid-template-rows animation, 300ms):

1. DASHBOARD (default: open)
   Header: BarChart3 icon + "Dashboard" label + date picker (input[type=date])
   for schedule start date + ChevronDown toggle.
   Content (when topics exist):
   - 4 stat cards: Total topics, High Priority (red), Completed/Done+Revised (green),
     Not Started (slate)
   - Overall progress bar (green fill) with legend (Not Started/In Progress/Done/Revised counts)
   - Priority breakdown segmented bar (red/amber/blue) with legend
   - Completion per Subject: for each subject with >0 topics, show icon+name+count,
     a segmented bar (emerald=Done, dark-green=Revised, amber=In Progress, grey=Not Started),
     and per-status pill counts below

2. EXPORT REVISION SCHEDULE (default: collapsed)
   Header: FileSpreadsheet icon, title, subtitle, ChevronDown.
   Content:
   - Two export buttons side by side:
     a) "Export All in One File" → single CSV with all 14 subjects combined
     b) "Export as ZIP (Separate Files)" → JSZip with one CSV per subject
   - CSV format (Notion-ready, UTF-8 BOM):
     Columns: Name, Subject, Parent Subject, Files and Media, Video Link,
     University Lecturer, Amboss, First Study Date, Second Study Date,
     Notes, Status, Difficulty Level, Priority, From
   - ZIP filename: "revision-schedule.zip"
   - CSV filename in ZIP: "{subject-slug}-{month-year}.csv"
   - All dates in YYYY-MM-DD format
   - Show column name pills at bottom as reference
   - Disable buttons when no topics exist

3. BACKUP & RESTORE (default: collapsed)
   Header: HardDriveDownload icon, title, subtitle, ChevronDown.
   Content:
   - "Download Backup" button → exports all topics as JSON:
     { version: 1, exportedAt: ISO string, scheduleStartDate: string|null,
       topics: Record<storageKey, Topic[]> }
     Filename: "study-planner-backup-YYYY-MM-DD.json"
   - "Choose Backup File" button → restores from JSON, upserts all storageKeys
     via PUT /api/topics/:storageKey, then reloads page after 1.2s
   - Show success (green + ShieldCheck icon) or error (red + TriangleAlert) status message

Below the 3 panels: animated calendar, then subject navigation cards.

─────────────────────────────────────────
ANIMATED CALENDAR VIEW
─────────────────────────────────────────
Full-month calendar grid showing the computed schedule.

Features:
- Date picker in header to change start date (synced with dashboard date picker)
- "Save as Image" button → html2canvas → canvas.toBlob() → createObjectURL
  → preview modal with download link (works on iPad/Safari)
- Each day cell color-coded by dominant priority (High=red, Medium=amber, Low=blue)
- Up to 3 topic name chips per cell, "+N more" for overflow
- Days before start date are 40% opacity
- Clicking a day with topics opens an inline detail panel below the grid
- Detail panel shows per-topic cards:
  - Topic name + subject/parent label
  - Clickable resource links:
    - filesAndMedia → blue pill with FileText icon
    - videoLink → red pill with Video icon
    - amboss → emerald pill with BookOpen icon
    - notes → amber non-link box with StickyNote icon
    - All raw URLs auto-prepend https:// if missing protocol
  - Priority toggle buttons (High/Medium/Low) → instantly saves via PUT API
  - Status toggle buttons (Not Started/In Progress/Done/Revised) → instantly saves
- Cells animate in on mount with staggered fade-in + zoom-in-95 (delay = cellIndex * 12ms)
- Calendar is wrapped in a ref div for html2canvas capture

─────────────────────────────────────────
TOPIC MANAGER (per leaf subject page)
─────────────────────────────────────────
- 3 stat cards: Total Topics, Not Started, High Priority
- "Add Topic" button → Dialog modal with full topic form
- "Export CSV" button → downloads subject-specific CSV
- Topic form fields:
  Topic Name* (required), Status (select), Priority (select),
  Difficulty Level (select), University Lecturer (text),
  Files and Media URL (text), Video Link URL (text),
  Amboss URL (text), From/Source (text), Notes (textarea 3 rows)
- Topic list rows: name + status/priority/difficulty colored pills,
  lecturer, from, clickable Files/Video/Amboss links, truncated notes,
  pencil (edit) and trash (delete) icon buttons
- Loading spinner while fetching; "Saving…" indicator while PUT is in flight

─────────────────────────────────────────
LOCALSTORAGE MIGRATION
─────────────────────────────────────────
On first authenticated load, check all 14 localStorage keys (topics-{storageKey}).
If any have data AND migration flag "topics_migrated_v1" is not set:
- Upload each key via PUT /api/topics/:storageKey
- On completion: remove all localStorage topic keys, set the migration flag
- One-time migration so users don't lose pre-auth data

─────────────────────────────────────────
TECH STACK SUMMARY
─────────────────────────────────────────
Frontend:
  - React 18 + TypeScript + Vite
  - Tailwind CSS v4 + @csstools/postcss-oklab-function (preserve:false) for oklch fix
  - shadcn/ui (Button, Input, Label, Dialog, Select, Textarea, Toaster, Tooltip)
  - lucide-react icons
  - wouter for routing
  - @tanstack/react-query for all API state
  - html2canvas for calendar screenshot
  - jszip for ZIP export

Backend:
  - Express + TypeScript + pino (structured logging)
  - openid-client for OIDC/PKCE
  - Drizzle ORM + drizzle-kit for PostgreSQL
  - cookie-parser, cors
  - Zod for request/response validation

Database: PostgreSQL
  Tables: sessions, users, user_topics

API contract: OpenAPI-first with Orval codegen
  Generates: React Query hooks (useGetAllTopics, useUpsertTopics, getGetAllTopicsQueryKey)
             + Zod validation schemas for all request/response types

Monorepo structure (pnpm workspaces):
  artifacts/study-scheduler  — React/Vite frontend
  artifacts/api-server       — Express backend (port 8080)
  lib/db                     — Drizzle schema + DB client
  lib/api-spec               — OpenAPI YAML
  lib/api-client-react       — Orval-generated React Query hooks
  lib/api-zod                — Orval-generated Zod schemas
  lib/replit-auth-web        — useAuth() hook shared library

Collapsible accordion pattern used for all expandable sections:
  <div style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
       className="grid transition-[grid-template-rows] duration-300 ease-in-out">
    <div className="overflow-hidden">
      {content}
    </div>
  </div>
  ChevronDown rotates 180° when open:
  className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}
