# Full Feature Improvement Plan — Final Year Study Planner

Complete audit of every feature in the app with prioritised improvements and
a ready-to-paste agent instruction for each one.

---

## How to use this document

Each section = one feature area.
Each improvement has:
- **What** — what needs to change
- **Why** — the user benefit
- **Agent prompt** — paste directly into an AI agent (attach relevant task files as context)

---

## 1. Topic Manager

### 1-A — Search & filter topics

**What:** Add a search bar + filter chips (by status, priority, difficulty) above the topic list on every TopicPage.
**Why:** Users with 20+ topics per subject cannot find topics quickly. Scrolling through a flat list is slow.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/topic-manager.tsx, add a search and filter
bar above the topic list. Add a text input that filters topics by name (case-insensitive).
Add filter chip buttons for Status (Not Started / In Progress / Done / Revised) and
Priority (High / Medium / Low) — clicking a chip toggles it, multiple chips = OR within
the same group. Show a "X results" count. Preserve existing add/edit/delete functionality.
Use only useState for local filter state — no API changes needed.
```

---

### 1-B — Bulk status/priority update

**What:** Checkboxes on each topic row + a "bulk action" toolbar that appears when any are checked, allowing batch status or priority changes.
**Why:** Updating 10 topics one-by-one after an exam session is tedious.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/topic-manager.tsx, add multi-select to the
topic list. Add a checkbox on each row. When ≥1 rows are checked, show a floating action
bar at the bottom of the list with two dropdowns: "Set Status →" and "Set Priority →".
Selecting an option applies the change to all checked topics in one upsertTopics() call.
Add a "Select All" / "Deselect All" button in the toolbar. Clear selection after applying.
```

---

### 1-C — Inline quick-edit (status and priority without opening the dialog)

**What:** Clicking a status or priority pill on a topic row toggles through its values inline without opening the full edit dialog.
**Why:** Updating status after studying should be one tap, not three.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/topic-manager.tsx, make the status and
priority pills on each topic row into clickable cycle-buttons. Status cycles:
Not Started → In Progress → Done → Revised → Not Started. Priority cycles:
High → Medium → Low → High. Each click calls saveTopicsToServer() immediately.
Show a brief "Saving…" spinner on the row while the mutation is pending. Keep the
full edit dialog for editing name, links, notes, etc.
```

---

### 1-D — Hardcoded date string fix

**What:** The info banner on every topic page still shows `"April 1–30, 2026"` hardcoded. It should show the actual schedule start and end dates.
**Why:** This is incorrect for any user who has set a custom schedule window.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/topic-manager.tsx, replace the hardcoded
date string "April 1–30, 2026" in the info banner with dynamic values. Import
getScheduleStartDate and getScheduleEndDate from @/lib/topics. Compute the window
and display "X topics spread across [start] – [end]". Use formatStartDate() for
display formatting. Also update the Export CSV handler to pass the end date to
generateSubjectCSV() so subject-level exports use the correct window.
```

---

## 2. Calendar View

### 2-A — Multi-month calendar when end date crosses a month boundary

**What:** When the schedule end date is in a different month than the start date, show additional month grids below the first one.
**Why:** A 6-week schedule currently truncates the second month's topics.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/calendar-view.tsx, support multi-month
display. Compute the list of distinct year-month pairs between startDate and endDate.
For each month, render a separate calendar grid section with its own month header and
day-of-week row. The byDay Map must key on full ISO date strings "YYYY-MM-DD" instead
of bare day numbers to avoid collisions across months. Update the selected-day detail
panel accordingly. Keep all existing features: priority chips, inline editing, overflow
count, save-as-image.
```

---

### 2-B — Week view toggle

**What:** A toggle button in the calendar header to switch between "Month View" and "Week View". Week view shows a 7-column grid for the current week, with more vertical space per cell.
**Why:** On mobile the month grid cells are very small. Week view gives room to read topic names fully.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/calendar-view.tsx, add a "Month / Week"
toggle button to the calendar header (use a ToggleGroup from shadcn). In week view,
show only the 7 days of the current week (starting Sunday). Add Prev / Next week
navigation arrows. Each cell in week view should be tall enough to show all topics
for that day without truncation. Show the full topic name, subject label, priority
chip, and status chip per topic. Keep month view as default.
```

---

### 2-C — Today highlight and "jump to today" button

**What:** Highlight today's date cell with a distinct ring/background. Add a "Today" button in the calendar header that scrolls to and selects today.
**Why:** Users often want to see what they should study today without scanning the whole grid.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/calendar-view.tsx, highlight the current
date (today) with a primary-colored ring and slightly different background. Add a
"Today" button in the header that sets selectedDay to today's date number and scrolls
the detail panel into view. Compare dates using isoDate() to handle month boundaries
correctly. If today is outside the schedule window, show a subtle grey ring instead
of primary.
```

---

### 2-D — Topics-per-day load indicator in calendar header

**What:** Below the month grid, show a mini bar chart (one bar per day) representing the number of topics scheduled that day.
**Why:** Helps users spot overloaded days at a glance before they review individual cells.

**Agent prompt:**
```
Below the calendar grid in artifacts/study-scheduler/src/components/calendar-view.tsx,
add a compact load-indicator row with one vertical bar per day. Bar height scales with
topic count relative to the max-topics-per-day in the current view. Colour-code bars
by dominant priority (red/amber/blue). Hovering a bar shows a tooltip with the exact
count. Keep the bar row inside the calendarRef div so it appears in the saved image.
Use only CSS/Tailwind for the bars (no chart library needed).
```

---

## 3. Dashboard

### 3-A — Study streak counter

**What:** Track how many consecutive days the user has changed at least one topic status to "Done" or "Revised". Show as a 🔥 streak badge in the dashboard.
**Why:** Streaks are a powerful motivator to study daily.

**Agent prompt:**
```
Add a study streak feature. Store an activity log in localStorage key "study-activity"
as Record<"YYYY-MM-DD", boolean>. In calendar-view.tsx, whenever a topic's status is
changed to "Done" or "Revised" via handleTopicEdit, write today's date to the activity
log. In pages/home.tsx, compute the current streak (consecutive days ending today where
the date is in the log). Show a streak badge in the Dashboard section with a flame icon
and the streak count. Show "0 days" if no activity today or yesterday.
```

---

### 3-B — Estimated study time per subject

**What:** Each topic in the form can have an optional "Estimated Minutes" field. The dashboard shows total estimated study time remaining (sum of Not Started + In Progress topics) per subject.
**Why:** Students need to know how much clock time they are committing, not just topic counts.

**Agent prompt:**
```
Add an optional estimatedMinutes: number field (default 0) to the Topic interface in
artifacts/study-scheduler/src/lib/topics.ts. Add a numeric input for it in the TopicForm
in topic-manager.tsx (label: "Est. Study Time (mins)", min 0, max 300). In pages/home.tsx
dashboard, add a "Time Remaining" section showing per-subject bars with total minutes
for Not Started + In Progress topics. Format as "Xh Ym". Include it in CSV export as
a new column "Est. Minutes". Run codegen after adding it to the OpenAPI spec.
```

---

### 3-C — Progress over time chart

**What:** A simple line chart showing cumulative "Done + Revised" topic count over the last 14 days.
**Why:** Seeing trend progress is more motivating than a static count.

**Agent prompt:**
```
In pages/home.tsx, add a compact progress-over-time section inside the Dashboard panel.
Store a daily snapshot in localStorage key "progress-snapshots" as
Record<"YYYY-MM-DD", number> mapping each date to the completed (Done+Revised) count.
Write today's count every time the dashboard renders. Use this to draw a 14-day
sparkline: render a small SVG line chart (no library needed — just path + polyline
with Tailwind-styled axes). Show the 14-day change as "+N topics this fortnight".
```

---

### 3-D — Quick-update status from dashboard subject cards

**What:** Each subject card in the per-subject breakdown should have a small "→ Go to topics" link that jumps directly to that subject's topic page.
**Why:** Currently the subject navigation cards are at the bottom of the page, and there is no way to jump directly from the dashboard breakdown.

**Agent prompt:**
```
In pages/home.tsx, in the "Completion per Subject" breakdown section, add a small
"Go to topics →" link on each subject card row that calls setLocation(subject.path).
Style it as a subtle text-xs text-primary hover:underline cursor-pointer element
right-aligned on the row. This lets users jump directly from the dashboard stat to
the corresponding topic manager page.
```

---

## 4. Schedule Algorithm

### 4-A — Difficulty-weighted scheduling

**What:** Currently topics are ordered by priority only. Add an option (toggle in dashboard) to weight by difficulty as well: Hard topics get earlier dates, Easy topics get later dates within the same priority band.
**Why:** Harder topics need more preparation time. Scheduling them first gives the student more study passes before the exam.

**Agent prompt:**
```
In artifacts/study-scheduler/src/lib/topics.ts, update the sort inside computeSchedule
to optionally sort by difficulty after priority. Add a fourth sort key:
difficultyOrder = { Hard: 0, Medium: 1, Easy: 2 }. Add a boolean parameter
weightByDifficulty: boolean = false to computeSchedule. In pages/home.tsx, add a
small toggle switch "Weight by Difficulty" near the schedule start/end date pickers.
Persist the toggle choice to localStorage "weight-by-difficulty". Pass it into
computeSchedule and into generateAllSubjectsCSV / generateSeparatedCSVs.
```

---

### 4-B — Custom spacing for second study date

**What:** The second study date is hardcoded as First + 14 days. Let the user change this interval (7, 10, 14, 21, 30 days) from a small select in the dashboard.
**Why:** Spaced repetition intervals differ by subject difficulty and personal preference.

**Agent prompt:**
```
In artifacts/study-scheduler/src/lib/topics.ts, replace the hardcoded +14 days in
assignDates() with a configurable SPACING_KEY = "schedule-spacing-days". Add helpers
getSpacingDays(): number (default 14, reads localStorage) and setSpacingDays(n).
In pages/home.tsx dashboard header, add a small Select (options: 7, 10, 14, 21, 30)
next to the date pickers labelled "2nd study". When changed, save to localStorage
and increment calendarKey. Pass the spacing value into assignDates via all scheduling
and export functions.
```

---

## 5. Export

### 5-A — PDF export of dashboard

**What:** A "Save as PDF" button in the Dashboard section that captures the stats panel (not the calendar) as a printable PDF.
**Why:** Students want to share their progress summary with supervisors.

**Agent prompt:**
```
In pages/home.tsx, add a "Save PDF" button to the Dashboard section header (next to
the ChevronDown). Wrap the dashboard content div in a ref. On click, use html2canvas
to capture the dashboard panel (same approach as calendar-view.tsx save-as-image),
then create an <a> link with the PNG. For a true PDF, use the browser's print API:
call window.print() after injecting a @media print stylesheet that hides everything
except the dashboard div. Add a <style id="print-style"> tag dynamically with
@media print { body * { visibility: hidden } #dashboard-print { visibility: visible;
position: absolute; top: 0; left: 0; } }. Remove the style tag after printing.
```

---

### 5-B — Fix hardcoded filename date in topic-manager export

**What:** The CSV download filename in `topic-manager.tsx` is hardcoded as `revision-april-2026.csv`.
**Why:** It is always wrong for any month other than April 2026.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/topic-manager.tsx, fix the handleExport
function. Replace the hardcoded filename "revision-april-2026.csv" with a dynamic
filename using the current schedule start date: import getScheduleStartDate from
@/lib/topics, then build the filename as:
`${slug}-${getScheduleStartDate().toLocaleDateString("en-US",{month:"long",year:"numeric"}).toLowerCase().replace(/\s/g,"-")}.csv`
Also pass getScheduleEndDate(getScheduleStartDate()) as the second argument to
generateSubjectCSV so the per-subject export uses the correct window.
```

---

### 5-C — Notion direct import instructions panel

**What:** After downloading a CSV, show a collapsible "How to import into Notion" step-by-step panel with screenshots/icons.
**Why:** Many users do not know how to import CSV into Notion. Drop-off at this step wastes the export feature.

**Agent prompt:**
```
In pages/home.tsx, inside the Export panel (below the two export buttons), add a
collapsible "Import into Notion" guide section. Use the existing CSS grid accordion
pattern. Content: 4 numbered steps with icons:
1. Open your Notion database page
2. Click ••• menu → Merge with CSV
3. Select the downloaded file
4. Map columns (Name, Status, Priority are auto-matched)
Add a note: "Tip: Create one Notion database per subject for best results."
No external dependencies needed.
```

---

## 6. Backup & Restore

### 6-A — Include end date and spacing in backup

**What:** The backup JSON currently only saves `scheduleStartDate`. It should also save `scheduleEndDate` and `scheduleSpacingDays`.
**Why:** Restoring a backup should fully restore the schedule configuration, not just the topics.

**Agent prompt:**
```
In artifacts/study-scheduler/src/lib/topics.ts, update the BackupData interface:
add scheduleEndDate: string | null and scheduleSpacingDays: number | null.
In exportBackup(), read and include localStorage values for SCHEDULE_END_KEY and
"schedule-spacing-days". In importBackup(), after parsing, return these fields.
In pages/home.tsx handleImportFile, after restoring topics, also restore
scheduleEndDate (localStorage.setItem) and scheduleSpacingDays if present in the
backup. Increment calendarKey after restore.
```

---

### 6-B — Auto-backup reminder

**What:** Show a non-intrusive banner at the top of the home page if the user has not downloaded a backup in more than 7 days.
**Why:** If a user loses their session or clears browser data without a server account, they lose everything.

**Agent prompt:**
```
In pages/home.tsx, track last backup time in localStorage key "last-backup-at"
(ISO date string). In exportBackup() in topics.ts, write this key after creating
the download. In home.tsx, on mount, check if last-backup-at is more than 7 days
ago (or absent). If so, show a dismissible amber banner below the user bar:
"Tip: You haven't downloaded a backup in 7+ days. Protect your data →"
with a "Download Backup" button that calls exportBackup() and a "Dismiss" X button
that sets last-backup-at to today without downloading.
```

---

## 7. Topic Pages (Sub-pages)

### 7-A — Topic count badges on subject cards (home page)

**What:** Each subject card on the home page shows topic count and completion % as a badge.
**Why:** Users currently cannot see how populated each subject is without navigating to it.

**Agent prompt:**
```
In pages/home.tsx, update the 5 subject navigation cards at the bottom of the page.
For each card, read topicsMap to compute: total topic count, and completed (Done+Revised)
count. Show a badge on each card with "X topics" and a small segmented progress bar
(same pattern as the per-subject dashboard bars). If a subject has 0 topics, show
"No topics yet" in muted text. Import topicsMap from the existing useGetAllTopics
hook already in scope.
```

---

### 7-B — Topic count badges on sub-page subject cards

**What:** Same as 7-A but for the sub-pages (SubMedicine, SubSurgery, Gynecology) which show child subject cards.
**Why:** Consistency — the sub-pages currently show no data on the cards.

**Agent prompt:**
```
In pages/sub-medicine.tsx, pages/sub-surgery.tsx, and pages/gynecology.tsx, add
useGetAllTopics() to each page. For each child subject card, compute and display the
topic count and a compact status breakdown (same coloured pills as the dashboard).
Add a small progress bar under each card label. Use the same pattern already working
in pages/home.tsx subjectCounts logic.
```

---

### 7-C — Breadcrumb navigation consistency

**What:** The breadcrumb in `topic-page.tsx` goes "Home / Sub Medicine / Dermatology". Sub-pages like `sub-medicine.tsx` have no breadcrumb at all.
**Why:** Users cannot see where they are when navigating sub-pages.

**Agent prompt:**
```
In pages/sub-medicine.tsx, pages/sub-surgery.tsx, and pages/gynecology.tsx, add a
breadcrumb row at the top using the same pattern as topic-page.tsx:
small "Home / Sub Medicine" text with hover:underline buttons calling setLocation("/")
and a back arrow button. This mirrors the existing breadcrumb pattern from
TopicPage exactly. No new components needed.
```

---

## 8. Mobile UX

### 8-A — Bottom navigation bar on mobile

**What:** On screens smaller than `md`, show a fixed bottom navigation bar with 3 tabs: Home, Schedule (calendar), and Subjects.
**Why:** The home page is very long on mobile. Reaching the calendar requires scrolling past the dashboard.

**Agent prompt:**
```
Create artifacts/study-scheduler/src/components/bottom-nav.tsx. Render a fixed
bottom bar (bottom-0 left-0 right-0 z-50 bg-white border-t) only on screens < md
(use the existing useMobile hook). Three tabs:
1. Home (LayoutDashboard icon) → scrolls to top / navigates to "/"
2. Calendar (CalendarDays icon) → scrolls to the calendar section (use a ref via
   a context or a custom event)
3. Subjects (BookOpen icon) → scrolls to subject cards section
Highlight the active tab. Add it to App.tsx inside AuthGate. On non-home routes,
tab 1 navigates to "/" and tabs 2/3 do the same.
```

---

### 8-B — Swipe-to-delete on topic rows (mobile)

**What:** On touch devices, swiping left on a topic row reveals a red "Delete" button.
**Why:** The delete icon is small on mobile; swipe-to-delete is the standard pattern on touch devices.

**Agent prompt:**
```
In artifacts/study-scheduler/src/components/topic-manager.tsx, add swipe-to-delete
to topic rows. Use touch events (onTouchStart, onTouchMove, onTouchEnd) to track
horizontal swipe distance. If the user swipes left > 60px, translate the row left
and reveal a red delete button behind it. Tapping the delete button calls deleteTopic().
Swiping right or tapping elsewhere resets the row. Use useState to track swipe state
per topic id. No new dependencies — pure CSS transform + React touch handlers.
```

---

## 9. Authentication & Settings

### 9-A — User preferences page

**What:** A `/settings` route with user preferences: display name override, default priority for new topics, default status for new topics, preferred spacing days.
**Why:** Every user shares the same defaults right now. A settings page makes the app feel personal.

**Agent prompt:**
```
Create artifacts/study-scheduler/src/pages/settings.tsx. Add a route "/settings" in
App.tsx. The page has a back arrow to home and three preference sections:
1. Display — name override (stored in localStorage "display-name-override")
2. New Topic Defaults — default Status and Priority select (stored in localStorage
   "default-topic-status" and "default-topic-priority")
3. Schedule — spacing days select (7/10/14/21/30, stored in "schedule-spacing-days")
Read these localStorage values in TopicForm initial state and in assignDates().
Add a Settings gear icon button in the user bar in home.tsx that navigates to /settings.
```

---

### 9-B — Session expiry graceful handling

**What:** When a fetch returns 401 (session expired), the app currently shows a blank spinner. It should redirect to the login screen with a "Session expired — please sign in again" message.
**Why:** Users get confused by the loading spinner that never resolves.

**Agent prompt:**
```
In lib/api-client-react/src/custom-fetch.ts, check the response status. If status
is 401, dispatch a custom window event "auth:expired". In artifacts/study-scheduler/
src/components/auth-gate.tsx, add a useEffect that listens for "auth:expired" and
calls logout() (from useAuth). Before logging out, store a flag in sessionStorage
"session-expired=true". In auth-gate.tsx sign-in screen, check this flag and show
a banner "Your session expired. Please sign in again." then clear the flag.
```

---

## 10. API & Backend

### 10-A — User preferences stored server-side

**What:** A `user_preferences` table and `GET/PUT /api/preferences` endpoint to persist schedule settings (start date, end date, spacing days) in the database instead of only localStorage.
**Why:** Right now a user who opens the app on a different device (or clears browser data) loses all schedule settings. Topics are already server-side; settings should be too.

**Agent prompt:**
```
Add a user_preferences table to lib/db/src/schema/: columns user_id (PK, FK to users),
preferences JSONB (default {}), updated_at. Add to OpenAPI spec:
GET /api/preferences → returns { preferences: { scheduleStartDate, scheduleEndDate,
spacingDays, weightByDifficulty } }
PUT /api/preferences → body { preferences: object }, upserts row.
Run codegen. In pages/home.tsx, on load: fetch preferences and merge with localStorage
(server wins). On any setting change: debounced PUT to /api/preferences. This gives
full cross-device sync for schedule settings.
```

---

### 10-B — Bulk delete endpoint

**What:** `DELETE /api/topics/:storageKey` endpoint that removes all topics for a given key.
**Why:** There is no way to clear a subject's topics from the API. Users can workaround by sending `PUT` with an empty array but this is not explicit.

**Agent prompt:**
```
In artifacts/api-server/src/routes/topics.ts, add a DELETE handler for
"/topics/:storageKey". Require authentication. Delete the row from user_topics where
userId = req.user.id AND storageKey = req.params.storageKey. Return 204 No Content.
Add the endpoint to lib/api-spec/openapi.yaml. Run codegen. In topic-manager.tsx,
add a "Clear All Topics" button (with a confirmation AlertDialog) that calls the new
delete endpoint and then invalidates the query.
```

---

## Summary & Priority Order

| # | Feature | Impact | Effort | Do First |
|---|---|---|---|---|
| 1-D | Fix hardcoded date string | High | Tiny | ✅ Yes |
| 5-B | Fix hardcoded export filename | High | Tiny | ✅ Yes |
| 7-A | Topic count badges on home cards | High | Small | ✅ Yes |
| 2-C | Today highlight + Jump to Today | High | Small | ✅ Yes |
| 1-C | Inline quick-edit status/priority | High | Small | ✅ Yes |
| 3-D | Go-to-topics link on dashboard | Med | Tiny | ✅ Yes |
| 1-A | Search & filter topics | High | Medium | Soon |
| 4-B | Custom spacing days | High | Medium | Soon |
| 6-A | End date in backup | Med | Small | Soon |
| 7-B | Badges on sub-pages | Med | Small | Soon |
| 7-C | Breadcrumbs on sub-pages | Med | Small | Soon |
| 2-A | Multi-month calendar | High | Large | Plan |
| 1-B | Bulk status update | Med | Medium | Plan |
| 3-A | Study streak | Med | Medium | Plan |
| 4-A | Difficulty-weighted scheduling | Med | Medium | Plan |
| 9-A | Settings page | Med | Medium | Plan |
| 8-A | Bottom nav (mobile) | Med | Medium | Plan |
| 10-A | Server-side preferences | High | Large | Plan |
| 3-B | Estimated study time | Med | Large | Later |
| 2-B | Week view toggle | Med | Large | Later |
| 9-B | Session expiry handling | Med | Small | Later |
| 5-A | PDF export of dashboard | Low | Medium | Later |
| 5-C | Notion import guide | Low | Small | Later |
| 6-B | Auto-backup reminder | Low | Small | Later |
| 10-B | Bulk delete endpoint | Low | Small | Later |
| 3-C | Progress chart | Med | Large | Later |
| 8-B | Swipe-to-delete mobile | Low | Medium | Later |
| 2-D | Load indicator bar chart | Low | Medium | Later |
