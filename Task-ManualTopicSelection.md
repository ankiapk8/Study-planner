# Task — Manual Topic Selection for Schedule

## What & Why

Currently every topic across all 14 subjects is automatically included in the schedule.
There is no way to include only a subset. This task adds a topic-selection mode where the
user can pick exactly which topics appear in the calendar, CSV export, and dashboard stats.
Unselected topics are tracked but excluded from the schedule.

---

## Done Looks Like

- A new "Schedule Topics" button on the home page (near the calendar) opens a full-screen
  or slide-over selection panel
- The panel lists all topics grouped by parent subject → sub-subject
- Each topic row has a checkbox; selected topics are included in the schedule
- Controls at the top: "Select All", "Deselect All", per-subject "Select All / Deselect All"
- A search/filter input lets the user find topics by name
- Filter chips: All / High Priority / Not Started / Specific subject
- "Apply" closes the panel and regenerates the calendar with only the selected topics
- The calendar header shows "X of Y topics selected" when not all are selected
- An orange/amber badge on the "Schedule Topics" button shows how many are excluded
- Selected topic IDs persist to localStorage key `"schedule-topic-selection"` as
  `string[]` (array of topic IDs). When the key is absent or empty, ALL topics are
  included (default / backwards-compatible behaviour)
- "Reset to All" button in the panel clears the selection so all topics are included again
- CSV export only exports selected topics
- Dashboard stats reflect only selected topics

## Out of Scope

- Re-ordering topics within the calendar (see the separate date-override task)
- Per-subject separate selection saved across sessions independently
- Syncing selection to the server database

---

## Data Model

```ts
// localStorage key: "schedule-topic-selection"
// null / absent = all topics included (default)
// string[] = only these topic IDs are included

export function getTopicSelection(): string[] | null {
  try {
    const raw = localStorage.getItem("schedule-topic-selection");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as string[];
  } catch { return null; }
}

export function setTopicSelection(ids: string[]): void {
  localStorage.setItem("schedule-topic-selection", JSON.stringify(ids));
}

export function clearTopicSelection(): void {
  localStorage.removeItem("schedule-topic-selection");
}

// Helper: apply selection to a topicsMap
export function applyTopicSelection(
  topicsMap: Record<string, Topic[]>,
  selection: string[] | null,
): Record<string, Topic[]> {
  if (!selection) return topicsMap;
  const set = new Set(selection);
  return Object.fromEntries(
    Object.entries(topicsMap).map(([key, topics]) => [
      key,
      topics.filter(t => set.has(t.id)),
    ])
  );
}
```

---

## New Component: `TopicSelectionPanel`

File: `artifacts/study-scheduler/src/components/topic-selection-panel.tsx`

```
Props:
  topicsMap: Record<string, Topic[]>
  selection: string[] | null        // null = all
  onApply: (ids: string[] | null) => void
  onClose: () => void

Structure:
  - Fixed full-screen overlay (z-40) with white slide-over panel (max-w-lg, right side)
  - Header: "Select Schedule Topics" + count badge + X close button
  - Toolbar: Search input | "Select All" | "Deselect All" | "Reset to All"
  - Filter chips: All | High | Medium | Low | Not Started | In Progress | Done | Revised
  - Scrollable list of parent-subject sections, each collapsible:
      Parent header: icon + name + subject checkbox (tri-state) + "X/Y" count
      Child rows: checkbox + topic name + priority chip + status chip
  - Sticky footer: "X topics selected" + Cancel + Apply buttons
```

Behaviour:
- Initialises `localSelection` from `selection` prop (or all IDs if null)
- Tri-state parent checkbox: checked if all children selected, indeterminate if some
- Search filters the visible list (does not change selection)
- Filter chips further narrow the visible list
- Cancel resets to original; Apply calls `onApply(localSelection)`

---

## Changes Required

### 1. `lib/topics.ts` — new selection helpers

Add `getTopicSelection`, `setTopicSelection`, `clearTopicSelection`, `applyTopicSelection`
as described above.

---

### 2. `pages/home.tsx` — selection state + panel trigger

Add state:

```ts
const [topicSelection, setTopicSelection] = useState<string[] | null>(
  () => getTopicSelection()
);
const [showSelectionPanel, setShowSelectionPanel] = useState(false);
```

Build the filtered map for all schedule/export operations:

```ts
const filteredTopicsMap = useMemo(
  () => applyTopicSelection(topicsMap, topicSelection),
  [topicsMap, topicSelection]
);
```

Use `filteredTopicsMap` everywhere instead of `topicsMap`:
- `computeSchedule` call (through calendar)
- `generateAllSubjectsCSV`
- `generateSeparatedCSVs`
- Dashboard stat calculations (`allTopics`, `subjectCounts`)

Add a button near the calendar:

```tsx
<button
  onClick={() => setShowSelectionPanel(true)}
  className="flex items-center gap-1.5 text-xs border border-border rounded-lg px-3 py-1.5 bg-white hover:bg-muted/40 transition-colors"
>
  <ListChecks className="w-3.5 h-3.5 text-primary" />
  Schedule Topics
  {topicSelection !== null && (
    <span className="ml-1 bg-amber-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">
      {totalTopics - topicSelection.length} excluded
    </span>
  )}
</button>
```

Calendar header when subset selected:

```tsx
{topicSelection !== null && (
  <span className="text-xs text-amber-600 font-medium">
    {topicSelection.length} of {totalTopics} topics in schedule
  </span>
)}
```

Handle apply from panel:

```ts
const handleSelectionApply = (ids: string[] | null) => {
  if (ids === null) {
    clearTopicSelection();
    setTopicSelection(null);
  } else {
    setTopicSelection(ids);
    setTopicSelection(ids);
    setTopicSelection(ids);
    setTopicSelection(ids);
  }
  setCalendarKey(k => k + 1);
  setShowSelectionPanel(false);
};
```

Render panel:

```tsx
{showSelectionPanel && (
  <TopicSelectionPanel
    topicsMap={topicsMap}
    selection={topicSelection}
    onApply={handleSelectionApply}
    onClose={() => setShowSelectionPanel(false)}
  />
)}
```

---

### 3. `components/calendar-view.tsx` — accept filtered map

Pass `topicsMap` prop to `CalendarView` instead of fetching internally,
OR add a `selectionFilter` prop and apply it inside the component.

Simplest approach: add an optional `overrideTopicsMap` prop:

```ts
interface CalendarViewProps {
  overrideTopicsMap?: Record<string, Topic[]>;
}
```

When provided, use it instead of `allTopicsData?.topics`.

---

### 4. Export description update

In the Export panel description, note when a subset is active:

```tsx
<p className="text-xs text-muted-foreground">
  {topicSelection !== null
    ? `Exporting ${topicSelection.length} selected topics (${totalTopics - topicSelection.length} excluded).`
    : "Dates calculated from all topics combined — one shared calendar."}
</p>
```

---

## Relevant Files

```
artifacts/study-scheduler/src/lib/topics.ts                        ← new helpers
artifacts/study-scheduler/src/components/topic-selection-panel.tsx ← new component
artifacts/study-scheduler/src/components/calendar-view.tsx         ← optional prop
artifacts/study-scheduler/src/pages/home.tsx                       ← selection state + panel
```

## localStorage Keys

| Key | Purpose |
|---|---|
| `schedule-topic-selection` | New — array of selected topic IDs (null = all) |
