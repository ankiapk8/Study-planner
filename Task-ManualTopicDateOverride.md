# Task — Manually Override a Topic's Study Date

## What & Why

Currently every topic's First Study Date is auto-calculated by the scheduling algorithm
(spread evenly across the window). There is no way to pin a specific topic to a specific
day. This task lets the user drag or click a topic in the calendar detail panel and pick
a custom date, which overrides the algorithm for that topic only.

---

## Done Looks Like

- In the calendar day detail panel (the card that appears when you click a day), each
  topic card shows a small calendar icon + its current First Study Date
- Clicking that date opens an inline date picker on the card
- Picking a new date saves a "date override" for that topic
- The calendar immediately re-renders: that topic moves to its new day cell
- Second Study Date = custom date + 14 days (unchanged rule)
- Topics with a date override show a small pin/lock icon on their calendar chip
  so the user can tell they are manually placed
- An "×" button on the locked chip (or on the card) clears the override and returns
  the topic to its algorithm-computed date
- Date overrides persist to localStorage key `"topic-date-overrides"` as a
  `Record<topicId, YYYY-MM-DD>` map
- Overrides survive page refresh; they are cleared when the topic is deleted
- CSV export uses the overridden date for any pinned topics
- Save-as-Image reflects overridden positions

## Out of Scope

- Drag-and-drop between calendar cells (touch-unfriendly; date picker is sufficient)
- Overriding the Second Study Date independently

---

## Data Model

```ts
// localStorage key: "topic-date-overrides"
type DateOverrides = Record<string, string>; // topicId → "YYYY-MM-DD"

export function getDateOverrides(): DateOverrides {
  try {
    return JSON.parse(localStorage.getItem("topic-date-overrides") ?? "{}");
  } catch { return {}; }
}

export function setDateOverride(topicId: string, dateStr: string): void {
  const overrides = getDateOverrides();
  overrides[topicId] = dateStr;
  localStorage.setItem("topic-date-overrides", JSON.stringify(overrides));
}

export function clearDateOverride(topicId: string): void {
  const overrides = getDateOverrides();
  delete overrides[topicId];
  localStorage.setItem("topic-date-overrides", JSON.stringify(overrides));
}
```

---

## Changes Required

### 1. `lib/topics.ts` — threading overrides through scheduling

Add the helpers above.

Update `computeSchedule` to accept an optional `overrides` parameter:

```ts
export function computeSchedule(
  groups: SubjectGroup[],
  topicsMap: Record<string, Topic[]>,
  startDate?: Date,
  endDate?: Date,
  overrides?: Record<string, string>,   // ← new
): ScheduledItem[] {
```

Inside `computeSchedule`, after `assignDates` produces the base dates, apply overrides:

```ts
return scheduled.map(({ topic, firstDate, secondDate }, i) => {
  const override = overrides?.[topic.id];
  if (override) {
    const [y, m, d] = override.split("-").map(Number);
    const overriddenFirst = new Date(y, m - 1, d);
    const overriddenSecond = new Date(overriddenFirst);
    overriddenSecond.setDate(overriddenFirst.getDate() + 14);
    return {
      topic,
      subjectLabel: allEntries[i].subjectLabel,
      parentLabel: allEntries[i].parentLabel,
      storageKey: allEntries[i].storageKey,
      firstDate: overriddenFirst,
      secondDate: overriddenSecond,
      isPinned: true,          // ← new flag
    };
  }
  return {
    ...baseItem,
    isPinned: false,
  };
});
```

Add `isPinned: boolean` to `ScheduledItem` interface.

Update `generateAllSubjectsCSV`, `generateSeparatedCSVs` to also accept and apply
overrides in the same way.

---

### 2. `components/calendar-view.tsx` — date picker on topic card + pin indicator

Load overrides into state:

```ts
const [overrides, setOverrides] = useState<Record<string, string>>(
  () => getDateOverrides()
);
```

Pass overrides into `computeSchedule`:

```ts
const schedule = useMemo(
  () => computeSchedule(ALL_SUBJECT_GROUPS, topicsMap, startDate, endDate, overrides),
  [startDate, endDate, allTopicsData, overrides],
);
```

On each topic card in the detail panel, replace the static date display with:

```tsx
{/* Date row */}
<div className="flex items-center gap-2 mb-2">
  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
    {item.isPinned
      ? <Pin className="w-3 h-3 text-violet-500" />
      : <CalendarDays className="w-3 h-3" />}
    <span className={item.isPinned ? "text-violet-600 font-semibold" : ""}>
      {isoDate(item.firstDate)}
    </span>
  </div>
  <input
    type="date"
    defaultValue={isoDate(item.firstDate)}
    min={isoDate(startDate)}
    onChange={(e) => {
      if (!e.target.value) return;
      setDateOverride(item.topic.id, e.target.value);
      setOverrides(getDateOverrides());
    }}
    className="text-[10px] border border-border rounded px-1.5 py-0.5 bg-white text-foreground cursor-pointer"
  />
  {item.isPinned && (
    <button
      onClick={() => {
        clearDateOverride(item.topic.id);
        setOverrides(getDateOverrides());
      }}
      className="text-[10px] text-violet-600 hover:text-red-500 transition-colors"
      title="Reset to auto date"
    >
      × reset
    </button>
  )}
</div>
```

On calendar chip, show a pin indicator for pinned topics:

```tsx
<span className={`... ${item.isPinned ? "ring-1 ring-violet-400" : ""}`}>
  {item.topic.name}
  {item.isPinned && <span className="ml-0.5 opacity-70">📌</span>}
</span>
```

---

### 3. `pages/home.tsx` — pass overrides to CSV export

Load overrides and pass to export functions:

```ts
import { getDateOverrides, ... } from "@/lib/topics";

const handleExportAll = () => {
  const overrides = getDateOverrides();
  const csv = generateAllSubjectsCSV(ALL_SUBJECT_GROUPS, topicsMap, endDate, overrides);
  ...
};
```

---

## Relevant Files

```
artifacts/study-scheduler/src/lib/topics.ts
artifacts/study-scheduler/src/components/calendar-view.tsx
artifacts/study-scheduler/src/pages/home.tsx
```

## localStorage Keys

| Key | Purpose |
|---|---|
| `topic-date-overrides` | New — maps topicId → custom YYYY-MM-DD date |
