import { useState, useEffect, useMemo } from "react";
import { computeSchedule, ALL_SUBJECT_GROUPS, type ScheduledItem, type Priority } from "@/lib/topics";
import { X, CalendarDays } from "lucide-react";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const PRIORITY_BG: Record<Priority, string> = {
  High: "bg-red-500",
  Medium: "bg-amber-400",
  Low: "bg-blue-400",
};

const PRIORITY_LIGHT: Record<Priority, string> = {
  High: "bg-red-50 border-red-200",
  Medium: "bg-amber-50 border-amber-200",
  Low: "bg-blue-50 border-blue-200",
};

const PRIORITY_TEXT: Record<Priority, string> = {
  High: "text-red-700",
  Medium: "text-amber-700",
  Low: "text-blue-700",
};

const PRIORITY_BADGE: Record<Priority, string> = {
  High: "bg-red-100 text-red-700",
  Medium: "bg-amber-100 text-amber-700",
  Low: "bg-blue-100 text-blue-700",
};

function dominantPriority(items: ScheduledItem[]): Priority {
  if (items.some(i => i.topic.priority === "High")) return "High";
  if (items.some(i => i.topic.priority === "Medium")) return "Medium";
  return "Low";
}

export default function CalendarView() {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const schedule = useMemo(() => computeSchedule(ALL_SUBJECT_GROUPS), []);

  const byDay = useMemo(() => {
    const map = new Map<number, ScheduledItem[]>();
    schedule.forEach(item => {
      const day = item.firstDate.getDate();
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(item);
    });
    return map;
  }, [schedule]);

  const totalTopics = schedule.length;

  // April 1 2026 = Wednesday = day index 3
  const startDow = new Date(2026, 3, 1).getDay();
  const daysInApril = 30;

  const cells: (number | null)[] = [
    ...Array(startDow).fill(null),
    ...Array.from({ length: daysInApril }, (_, i) => i + 1),
  ];

  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedItems = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  return (
    <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-primary" />
          <div>
            <h2 className="font-semibold text-foreground text-sm">April 2026 — Study Schedule</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {totalTopics > 0
                ? `${totalTopics} topics distributed across the month`
                : "Add topics to subjects to see them appear here"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {(["High", "Medium", "Low"] as Priority[]).map(p => (
            <span key={p} className="flex items-center gap-1">
              <span className={`w-2.5 h-2.5 rounded-full ${PRIORITY_BG[p]}`} />
              <span className="text-muted-foreground">{p}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {DAY_LABELS.map(d => (
            <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }

            const items = byDay.get(day) ?? [];
            const hasTopics = items.length > 0;
            const priority = hasTopics ? dominantPriority(items) : null;
            const isSelected = selectedDay === day;
            const isToday = day === 1 && new Date().getMonth() === 3 && new Date().getFullYear() === 2026;

            const cellIndex = idx - startDow;
            const delay = mounted ? `${cellIndex * 18}ms` : "0ms";

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(isSelected ? null : day)}
                style={{
                  animationDelay: delay,
                  opacity: mounted ? undefined : 0,
                }}
                className={`
                  aspect-square rounded-lg flex flex-col items-center justify-center relative
                  transition-all duration-200 text-xs font-medium border
                  ${mounted ? "animate-in fade-in zoom-in-95" : ""}
                  ${isSelected
                    ? priority
                      ? `${PRIORITY_LIGHT[priority]} border-current ring-2 ring-offset-1 ${PRIORITY_TEXT[priority]} ring-current`
                      : "bg-primary/10 border-primary text-primary ring-2 ring-offset-1 ring-primary"
                    : hasTopics
                      ? `${PRIORITY_LIGHT[priority!]} border-transparent hover:border-current hover:scale-105 cursor-pointer ${PRIORITY_TEXT[priority!]}`
                      : "bg-transparent border-transparent text-muted-foreground hover:bg-muted/50 cursor-default"
                  }
                  ${isToday ? "ring-2 ring-primary ring-offset-1" : ""}
                `}
              >
                <span className={`text-xs font-semibold leading-none ${hasTopics ? "" : "text-muted-foreground/60"}`}>
                  {day}
                </span>
                {hasTopics && (
                  <span className={`mt-1 text-[10px] font-bold leading-none`}>
                    {items.length}
                  </span>
                )}
                {hasTopics && (
                  <span
                    className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${PRIORITY_BG[priority!]}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Selected day detail panel */}
        {selectedDay !== null && (
          <div
            className={`
              mt-3 rounded-lg border p-3 animate-in fade-in slide-in-from-top-2 duration-200
              ${selectedItems.length > 0 && priority
                ? PRIORITY_LIGHT[dominantPriority(selectedItems)]
                : "bg-muted/40 border-border"
              }
            `}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-foreground">
                April {selectedDay}, 2026
              </span>
              <div className="flex items-center gap-2">
                {selectedItems.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {selectedItems.length} topic{selectedItems.length !== 1 ? "s" : ""}
                  </span>
                )}
                <button
                  onClick={() => setSelectedDay(null)}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {selectedItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">No topics scheduled for this day.</p>
            ) : (
              <div className="space-y-1.5">
                {selectedItems.map((item, i) => (
                  <div
                    key={item.topic.id}
                    style={{ animationDelay: `${i * 40}ms` }}
                    className="flex items-start gap-2 animate-in fade-in slide-in-from-left-2 duration-150"
                  >
                    <span className={`mt-0.5 shrink-0 w-1.5 h-1.5 rounded-full ${PRIORITY_BG[item.topic.priority]}`} />
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-medium text-foreground leading-snug block truncate">
                        {item.topic.name}
                      </span>
                      <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                        <span className="text-[10px] text-muted-foreground">{item.subjectLabel}</span>
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className={`text-[10px] font-medium ${PRIORITY_BADGE[item.topic.priority]} px-1 py-0.5 rounded`}>
                          {item.topic.priority}
                        </span>
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className="text-[10px] text-muted-foreground">{item.topic.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

