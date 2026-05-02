# Task — Manual Schedule Start & Finish Date

## What & Why

Currently the schedule window is fixed: it starts on the user-chosen start date and ends
automatically on the last day of that same month. The finish date cannot be changed.

This task makes the **finish date fully manual**, independent of the month boundary.
The user sets both a start and an end date. The schedule spreads all topics evenly
across that custom window. Calendar, dashboard, and CSV export all respect the new range.

---

## Done Looks Like

- The dashboard header shows two date pickers: **Start date** and **End date**
- The calendar header also shows both date pickers (already shows Start; add End)
- Changing either date immediately regenerates the schedule
- End date is validated: must be ≥ start date; if the user picks an invalid end date it snaps back
- The schedule window (days) = (endDate − startDate) + 1, replacing the old "rest of month" logic
- Topics are spread evenly across the custom window using the same algorithm (N ≤ W → 1 per day; N > W → compressed)
- Second Study Date is still First Study Date + 14 days (unchanged)
- The calendar shows all days from start through end, greying out days outside the window
- If start and end are in **different months**, the calendar shows a multi-month view
  (or at minimum shows the start month and marks the overflow clearly)
- The home page header subtitle reads: **"Schedule: [Start] → [End]"**
- The dashboard stat area shows the window duration in days (e.g. "30-day window")
- Both dates persist to localStorage and survive page refresh
- CSV export uses the new custom window
- All existing inline-editing, Save as Image, and backup features keep working

---

## Out of Scope

- Per-topic custom date overrides
- Recurring or repeating schedules
- Multi-month calendar grid spanning more than two months

---

## Changes Required

### 1. `lib/topics.ts` — new helpers

Add a second localStorage key and helpers for the end date:

```ts
const SCHEDULE_END_KEY = "schedule-end-date";

export function getScheduleEndDate(startDate: Date): Date {
  try {
    const stored = localStorage.getItem(SCHEDULE_END_KEY);
    if (stored) {
      const d = new Date(stored);
      if (!isNaN(d.getTime()) && d >= startDate) return d;
    }
  } catch {}
  // Default: last day of start date's month (preserves existing behaviour)
  return new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
}

export function setScheduleEndDate(date: Date): void {
  localStorage.setItem(SCHEDULE_END_KEY, date.toISOString());
}
```

Update `getScheduleWindowDays` to accept an optional end date:

```ts
// OLD (remove):
export function getScheduleWindowDays(startDate: Date): number {
  const lastDay = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
  return Math.max(lastDay.getDate() - startDate.getDate() + 1, 1);
}

// NEW:
export function getScheduleWindowDays(startDate: Date, endDate?: Date): number {
  const end = endDate ?? getScheduleEndDate(startDate);
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.floor((end.getTime() - startDate.getTime()) / msPerDay) + 1;
  return Math.max(days, 1);
}
```

Update `computeSchedule`, `generateAllSubjectsCSV`, `generateSeparatedCSVs`, and
`generateGroupCSV` to pass `endDate` through to `getScheduleWindowDays` so they all
use the same custom window.

---

### 2. `components/calendar-view.tsx` — add end date picker

Add end date state alongside start date:

```ts
const [endDate, setEndDateState] = useState<Date>(() => getScheduleEndDate(startDate));
```

Add `handleEndDateChange`:
```ts
const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  if (!e.target.value) return;
  const [y, m, d] = e.target.value.split("-").map(Number);
  const newEnd = new Date(y, m - 1, d);
  if (newEnd < startDate) return; // reject invalid
  setScheduleEndDate(newEnd);
  setEndDateState(newEnd);
  setSelectedDay(null);
};
```

In the calendar header, add the end date picker next to the existing start date picker:
```tsx
<div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
  <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
  <label className="text-xs text-muted-foreground font-medium whitespace-nowrap">Ends:</label>
  <input
    type="date"
    value={isoDate(endDate)}
    min={isoDate(startDate)}
    onChange={handleEndDateChange}
    className="text-xs font-medium text-foreground bg-transparent border-none outline-none cursor-pointer"
  />
</div>
```

Pass `endDate` to `computeSchedule` and `getScheduleWindowDays`:
```ts
const schedule = useMemo(
  () => computeSchedule(ALL_SUBJECT_GROUPS, topicsMap, startDate, endDate),
  [startDate, endDate, allTopicsData],
);
const windowDays = getScheduleWindowDays(startDate, endDate);
```

Update the subtitle in the calendar header:
```tsx
`${totalTopics} topics · ${formatDateRange(startDate, endDate)}`
// e.g. "May 1 – Jun 14"
```

When start and end are in different months, show a note or extend the grid.
The simplest approach: show the start month's calendar grid normally and add a line:
```tsx
{endDate.getMonth() !== startDate.getMonth() && (
  <p className="text-xs text-muted-foreground text-center pb-2">
    Schedule continues into {MONTH_NAMES[endDate.getMonth()]} {endDate.getFullYear()}
    (ends {endDate.toLocaleDateString("en-US", { month: "long", day: "numeric" })})
  </p>
)}
```

---

### 3. `pages/home.tsx` — sync end date with dashboard

Add end date state:
```ts
const [endDate, setEndDateState] = useState<Date>(() => getScheduleEndDate(startDate));
```

Add `handleEndDateChange` (same validation as calendar view).

In the dashboard header row, add the end date picker beside the existing start date picker:
```tsx
<label className="text-xs text-muted-foreground hidden sm:block">End:</label>
<input
  type="date"
  value={isoDate(endDate)}
  min={isoDate(startDate)}
  onChange={handleEndDateChange}
  className="text-xs border border-border rounded-md px-2 py-1 bg-white ..."
/>
```

Update `handleStartDateChange` to also snap the end date forward if start > end:
```ts
if (newDate > endDate) {
  const newEnd = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
  setScheduleEndDate(newEnd);
  setEndDateState(newEnd);
}
```

Update the home page header subtitle:
```tsx
// Before: "...revision schedule starting {startLabel}"
// After:
<p className="text-muted-foreground text-sm mt-1">
  Schedule <strong>{startLabel}</strong> → <strong>{endLabel}</strong>
  {" "}({windowDays} day{windowDays !== 1 ? "s" : ""})
</p>
```

Pass `endDate` into `generateAllSubjectsCSV` and `generateSeparatedCSVs` calls:
```ts
const csv = generateAllSubjectsCSV(ALL_SUBJECT_GROUPS, topicsMap, endDate);
```

Increment `calendarKey` when either start or end date changes.

---

### 4. Dashboard stat — window duration

Add a fifth stat card (or replace the existing subtitle) showing the schedule length:

```tsx
<div className="rounded-lg border border-border bg-indigo-50 p-3">
  <div className="flex items-center gap-1.5 mb-1">
    <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
    <span className="text-xs text-muted-foreground font-medium">Window</span>
  </div>
  <p className="text-2xl font-bold text-indigo-600">{windowDays}</p>
  <p className="text-[11px] text-muted-foreground">days</p>
</div>
```

---

### 5. Validation rules

| Condition | Behaviour |
|---|---|
| End date < Start date | Reject silently; keep previous end date |
| Start date changed past end date | Auto-advance end date to last day of new start month |
| Window > 365 days | Cap at 365; show a small warning chip |
| Same start and end date | Allowed (1-day window) |

---

## Relevant Files

```
artifacts/study-scheduler/src/lib/topics.ts            ← add getScheduleEndDate, setScheduleEndDate; update getScheduleWindowDays
artifacts/study-scheduler/src/components/calendar-view.tsx  ← add end date picker + state
artifacts/study-scheduler/src/pages/home.tsx           ← add end date picker + state + pass to exports
```

---

## localStorage Keys

| Key | Purpose |
|---|---|
| `schedule-start-date` | Already exists — schedule start |
| `schedule-end-date` | New — schedule end (default = last day of start month) |
