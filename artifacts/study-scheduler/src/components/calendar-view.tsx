import { useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  computeSchedule, ALL_SUBJECT_GROUPS, type ScheduledItem, type Priority, type Status, type Topic,
  getScheduleStartDate, setScheduleStartDate, getScheduleEndDate, setScheduleEndDate,
  getScheduleWindowDays, isoDate, getSpacingDays, getWeightByDifficulty, writeStudyActivity,
} from "@/lib/topics";
import {
  useGetAllTopics,
  useUpsertTopics,
  getGetAllTopicsQueryKey,
} from "@workspace/api-client-react";
import { CalendarDays, ImageDown, Loader2, X, CalendarClock, Download, Pencil, ExternalLink, Video, BookOpen, FileText, StickyNote, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const PRIORITY_BG: Record<Priority, string> = { High: "bg-red-500", Medium: "bg-amber-400", Low: "bg-blue-400" };
const PRIORITY_CHIP: Record<Priority, string> = {
  High: "bg-red-100 text-red-800 border-red-200",
  Medium: "bg-amber-100 text-amber-800 border-amber-200",
  Low: "bg-blue-100 text-blue-800 border-blue-200",
};
const PRIORITY_CELL_BG: Record<Priority, string> = {
  High: "bg-red-50 border-red-200",
  Medium: "bg-amber-50 border-amber-200",
  Low: "bg-blue-50 border-blue-200",
};
const PRIORITY_TEXT: Record<Priority, string> = { High: "text-red-700", Medium: "text-amber-700", Low: "text-blue-700" };
const PRIORITY_BTN: Record<Priority, string> = {
  High: "bg-red-100 text-red-700 border-red-200 hover:bg-red-200",
  Medium: "bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200",
  Low: "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200",
};
const PRIORITY_BTN_ACTIVE: Record<Priority, string> = {
  High: "bg-red-500 text-white border-red-500",
  Medium: "bg-amber-400 text-white border-amber-400",
  Low: "bg-blue-400 text-white border-blue-400",
};
const STATUS_BTN: Record<Status, string> = {
  "Not Started": "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200",
  "In Progress": "bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-200",
  "Done": "bg-green-100 text-green-700 border-green-200 hover:bg-green-200",
  "Revised": "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200",
};
const STATUS_BTN_ACTIVE: Record<Status, string> = {
  "Not Started": "bg-gray-500 text-white border-gray-500",
  "In Progress": "bg-yellow-400 text-white border-yellow-400",
  "Done": "bg-green-500 text-white border-green-500",
  "Revised": "bg-blue-400 text-white border-blue-400",
};

function dominantPriority(items: ScheduledItem[]): Priority {
  if (items.some(i => i.topic.priority === "High")) return "High";
  if (items.some(i => i.topic.priority === "Medium")) return "Medium";
  return "Low";
}

const MAX_VISIBLE = 3;
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
const STATUSES: Status[] = ["Not Started", "In Progress", "Done", "Revised"];

function ensureUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return s;
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

function getMonthsBetween(startDate: Date, endDate: Date): { year: number; month: number }[] {
  const result: { year: number; month: number }[] = [];
  let y = startDate.getFullYear();
  let m = startDate.getMonth();
  const endY = endDate.getFullYear();
  const endM = endDate.getMonth();
  while (y < endY || (y === endY && m <= endM)) {
    result.push({ year: y, month: m });
    m++;
    if (m > 11) { m = 0; y++; }
  }
  return result;
}

interface CalendarViewProps {
  initialStartDate?: Date;
  initialEndDate?: Date;
  onRangeChange?: (start: Date, end: Date) => void;
}

export default function CalendarView({ initialStartDate, initialEndDate, onRangeChange }: CalendarViewProps) {
  const queryClient = useQueryClient();
  const [startDate, setStartDateState] = useState<Date>(() => initialStartDate ?? getScheduleStartDate());
  const [endDate, setEndDateState] = useState<Date>(() => {
    if (initialEndDate) return initialEndDate;
    const s = getScheduleStartDate();
    return getScheduleEndDate(s);
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const calendarRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const monthPickerRef = useRef<HTMLDivElement>(null);
  const [visibleMonthKey, setVisibleMonthKey] = useState<string>("");

  const today = useMemo(() => {
    const d = new Date();
    return { day: d.getDate(), month: d.getMonth(), year: d.getFullYear(), iso: isoDate(d) };
  }, []);

  useEffect(() => { const t = setTimeout(() => setMounted(true), 50); return () => clearTimeout(t); }, []);

  const { data: allTopicsData } = useGetAllTopics();
  const topicsMap = (allTopicsData?.topics ?? {}) as Record<string, Topic[]>;

  const { mutate: upsertTopics } = useUpsertTopics({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAllTopicsQueryKey() });
      },
    },
  });

  const spacing = useMemo(() => getSpacingDays(), []);
  const weightByDifficulty = useMemo(() => getWeightByDifficulty(), []);

  const schedule = useMemo(
    () => computeSchedule(ALL_SUBJECT_GROUPS, topicsMap, startDate, endDate, spacing, weightByDifficulty),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startDate, endDate, allTopicsData, spacing, weightByDifficulty],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, ScheduledItem[]>();
    schedule.forEach(item => {
      const key = isoDate(item.firstDate);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    });
    return map;
  }, [schedule]);

  const allMonths = useMemo(() => getMonthsBetween(startDate, endDate), [startDate, endDate]);

  useLayoutEffect(() => {
    if (allMonths.length <= 1) return;
    const observers: IntersectionObserver[] = [];
    const ratios = new Map<string, number>();
    allMonths.forEach(({ year, month }) => {
      const key = `${year}-${month}`;
      const el = document.getElementById(`month-${year}-${month}`);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          ratios.set(key, entry.intersectionRatio);
          let best = "";
          let bestRatio = -1;
          ratios.forEach((r, k) => { if (r > bestRatio) { bestRatio = r; best = k; } });
          setVisibleMonthKey(best);
        },
        { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1.0] },
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach(o => o.disconnect());
  }, [allMonths]);

  const handleJumpToMonth = useCallback((year: number, month: number) => {
    const el = document.getElementById(`month-${year}-${month}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number);
    const newDate = new Date(y, m - 1, d);
    setScheduleStartDate(newDate);
    setStartDateState(newDate);
    if (newDate > endDate) {
      const newEnd = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
      setScheduleEndDate(newEnd);
      setEndDateState(newEnd);
      onRangeChange?.(newDate, newEnd);
    } else {
      onRangeChange?.(newDate, endDate);
    }
    setSelectedDay(null);
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number);
    const newEnd = new Date(y, m - 1, d);
    if (newEnd < startDate) return;
    setScheduleEndDate(newEnd);
    setEndDateState(newEnd);
    onRangeChange?.(startDate, newEnd);
    setSelectedDay(null);
  };

  const handleTopicEdit = useCallback((storageKey: string, topicId: string, changes: Partial<{ priority: Priority; status: Status }>) => {
    const topics = (topicsMap[storageKey] ?? []) as Topic[];
    const updated = topics.map(t => t.id === topicId ? { ...t, ...changes } : t);
    upsertTopics({ storageKey, data: { topics: updated } });
    if (changes.status === "Done" || changes.status === "Revised") {
      writeStudyActivity();
    }
  }, [topicsMap, upsertTopics]);

  const totalTopics = schedule.length;
  const windowDays = getScheduleWindowDays(startDate, endDate);
  const crossesMonth = endDate.getMonth() !== startDate.getMonth() || endDate.getFullYear() !== startDate.getFullYear();
  const endLabel = endDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: endDate.getFullYear() !== startDate.getFullYear() ? "numeric" : undefined });

  const todayIsInWindow = today.iso >= isoDate(startDate) && today.iso <= isoDate(endDate);
  const todayInCalendar = allMonths.some(m => m.year === today.year && m.month === today.month);

  const handleJumpToToday = useCallback(() => {
    if (!todayInCalendar) return;
    setSelectedDay(today.iso);
    setTimeout(() => {
      const monthEl = document.getElementById(`month-${today.year}-${today.month}`);
      monthEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }, [todayInCalendar, today.iso, today.year, today.month]);

  const dateInputValue = isoDate(startDate);

  const closePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handleSaveImage = async () => {
    if (!calendarRef.current) return;
    setDownloading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(calendarRef.current, {
        backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false,
      });
      canvas.toBlob((blob) => {
        if (!blob) return;
        const name = `study-schedule-${isoDate(startDate)}-to-${isoDate(endDate)}.png`;
        const url = URL.createObjectURL(blob);
        setFileName(name);
        setPreviewUrl(url);
        setDownloading(false);
      }, "image/png");
    } catch (err) {
      console.error("Failed to generate image:", err);
      setDownloading(false);
    }
  };

  const selectedItems = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  const renderMonthGrid = (year: number, month: number, isFirst: boolean) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDow = new Date(year, month, 1).getDay();
    const windowStart = isoDate(startDate);
    const windowEnd = isoDate(endDate);

    const cells: (number | null)[] = [
      ...Array(startDow).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    while (cells.length % 7 !== 0) cells.push(null);

    return (
      <div key={`${year}-${month}`} id={`month-${year}-${month}`} className="mb-4">
        {allMonths.length > 1 && (
          isFirst ? (
            <div className="text-center mb-3 select-none">
              <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
                {MONTH_NAMES[month]} {year}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3 mt-2 mb-3 select-none">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground px-1">
                {MONTH_NAMES[month]} {year}
              </span>
              <div className="flex-1 h-px bg-border" />
            </div>
          )
        )}
        <div className="grid grid-cols-7">
          {DAY_LABELS.map(d => (
            <div key={d} className="text-center text-[11px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`e-${year}-${month}-${idx}`} className="min-h-[52px]" />;

            const cellIso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const items = byDay.get(cellIso) ?? [];
            const hasTopics = items.length > 0;
            const priority = hasTopics ? dominantPriority(items) : null;
            const isSelected = selectedDay === cellIso;
            const visible = items.slice(0, MAX_VISIBLE);
            const overflow = items.length - MAX_VISIBLE;
            const isBeforeWindow = cellIso < windowStart;
            const isAfterWindow = cellIso > windowEnd;
            const isOutOfWindow = isBeforeWindow || isAfterWindow;
            const cellIndex = idx - startDow;
            const delay = mounted ? `${cellIndex * 12}ms` : "0ms";
            const isToday = cellIso === today.iso;

            return (
              <button
                key={cellIso}
                onClick={() => hasTopics ? setSelectedDay(isSelected ? null : cellIso) : undefined}
                style={{ animationDelay: delay, opacity: mounted ? undefined : 0 }}
                className={[
                  "min-h-[52px] rounded-lg flex flex-col p-1.5 text-left relative border",
                  "transition-all duration-150",
                  mounted ? "animate-in fade-in zoom-in-95" : "",
                  isOutOfWindow ? "opacity-40" : "",
                  isSelected && priority
                    ? `${PRIORITY_CELL_BG[priority]} ring-2 ring-offset-1 ${PRIORITY_TEXT[priority]} ring-current`
                    : isToday && todayIsInWindow
                      ? `${hasTopics ? PRIORITY_CELL_BG[priority!] : "bg-primary/5"} border-transparent ring-2 ring-offset-1 ring-primary ${hasTopics ? "cursor-pointer" : "cursor-default"}`
                      : isToday
                        ? "bg-slate-50 border-slate-300 ring-2 ring-offset-1 ring-slate-400"
                        : hasTopics
                          ? `${PRIORITY_CELL_BG[priority!]} border-transparent hover:ring-1 hover:ring-current ${PRIORITY_TEXT[priority!]} cursor-pointer`
                          : "bg-transparent border-transparent cursor-default",
                ].join(" ")}
              >
                <span className={[
                  "text-[11px] font-bold leading-none mb-1",
                  isToday
                    ? "text-primary"
                    : hasTopics
                      ? PRIORITY_TEXT[priority!]
                      : "text-muted-foreground/50",
                ].join(" ")}>
                  {day}
                </span>

                {visible.map(item => (
                  <span
                    key={item.topic.id}
                    className={`block text-[9px] leading-tight px-1 py-0.5 rounded border truncate mb-0.5 font-medium ${PRIORITY_CHIP[item.topic.priority]}`}
                    title={item.topic.name}
                  >
                    {item.topic.name}
                  </span>
                ))}

                {overflow > 0 && (
                  <span className={`text-[9px] font-semibold ${PRIORITY_TEXT[priority!]} opacity-70`}>
                    +{overflow} more
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">

      {/* Image preview popup */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-in fade-in duration-200 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closePreview(); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <ImageDown className="w-4 h-4 text-primary" />
                <span className="font-semibold text-sm text-foreground">Schedule Image</span>
              </div>
              <button onClick={closePreview} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-muted/30 flex justify-center overflow-auto max-h-[55vh]">
              <img
                src={previewUrl}
                alt="Study Schedule"
                className="max-w-full h-auto rounded-lg shadow-md border border-border select-none"
                style={{ touchAction: "pinch-zoom", WebkitUserSelect: "none" }}
              />
            </div>
            <div className="px-5 py-4 border-t border-border flex flex-col gap-2.5">
              <a
                href={previewUrl}
                download={fileName}
                className="inline-flex items-center justify-center gap-2 w-full rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" />
                Save Image
              </a>
              <p className="text-center text-xs text-muted-foreground">
                📱 On iPad / iPhone, long-press the image above and choose <em>Save to Photos</em>
              </p>
              <button onClick={closePreview} className="w-full text-xs text-muted-foreground hover:text-foreground py-1 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar header */}
      <div className="px-5 py-3 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-primary shrink-0" />
          <div>
            <h2 className="font-semibold text-foreground text-sm">
              {allMonths.length > 1
                ? `${MONTH_NAMES[allMonths[0].month]} – ${MONTH_NAMES[allMonths[allMonths.length - 1].month]} ${allMonths[allMonths.length - 1].year}`
                : `${MONTH_NAMES[allMonths[0]?.month ?? startDate.getMonth()]} ${allMonths[0]?.year ?? startDate.getFullYear()}`} — Study Schedule
            </h2>
            <p className="text-xs text-muted-foreground">
              {totalTopics > 0
                ? `${totalTopics} topics · ${windowDays} day window${crossesMonth ? ` (ends ${endLabel})` : ` · ends ${endLabel}`} · 2nd study +${spacing}d`
                : "Add topics to see your schedule"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <label className="text-xs text-muted-foreground font-medium whitespace-nowrap">Start:</label>
            <input
              type="date"
              value={dateInputValue}
              onChange={handleDateChange}
              className="text-xs font-medium text-foreground bg-transparent border-none outline-none cursor-pointer"
            />
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <label className="text-xs text-muted-foreground font-medium whitespace-nowrap">End:</label>
            <input
              type="date"
              value={isoDate(endDate)}
              min={dateInputValue}
              onChange={handleEndDateChange}
              className="text-xs font-medium text-foreground bg-transparent border-none outline-none cursor-pointer"
            />
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs">
            {(["High", "Medium", "Low"] as Priority[]).map(p => (
              <span key={p} className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${PRIORITY_BG[p]}`} />
                <span className="text-muted-foreground">{p}</span>
              </span>
            ))}
          </div>

          <Button
            size="sm" variant="outline"
            onClick={handleJumpToToday}
            disabled={!todayInCalendar}
            className="gap-1.5 text-xs h-8"
            title="Jump to today"
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            Today
          </Button>

          <Button
            size="sm" variant="outline"
            onClick={handleSaveImage}
            disabled={downloading || totalTopics === 0}
            className="gap-1.5 text-xs h-8"
          >
            {downloading
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Generating…</>
              : <><ImageDown className="w-3.5 h-3.5" />Save as Image</>}
          </Button>
        </div>
      </div>

      {/* Month picker strip — only shown when schedule spans multiple months */}
      {allMonths.length > 1 && (
        <div
          ref={monthPickerRef}
          className="sticky top-0 z-10 border-b border-border bg-white/95 backdrop-blur-sm px-3 py-2 flex gap-1 overflow-x-auto scrollbar-none"
        >
          {allMonths.map(({ year, month }) => {
            const key = `${year}-${month}`;
            const isActive = visibleMonthKey === key;
            return (
              <button
                key={key}
                onClick={() => handleJumpToMonth(year, month)}
                className={[
                  "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                ].join(" ")}
              >
                {MONTH_NAMES[month].slice(0, 3)} {year !== allMonths[0].year ? year : ""}
              </button>
            );
          })}
        </div>
      )}

      {/* Capturable calendar area — all months stacked */}
      <div ref={calendarRef} className="p-3 bg-white">
        {allMonths.length === 1 && (
          <div className="text-center text-sm font-semibold text-foreground mb-2 select-none">
            {MONTH_NAMES[allMonths[0].month]} {allMonths[0].year} — Study Schedule
          </div>
        )}
        {allMonths.map(({ year, month }, idx) => renderMonthGrid(year, month, idx === 0))}
      </div>

      {/* Selected day detail — with inline editing */}
      {selectedDay !== null && selectedItems.length > 0 && (() => {
        const [selYear, selMonth, selDayNum] = selectedDay.split("-").map(Number);
        const domPriority = dominantPriority(selectedItems);
        return (
          <div ref={detailRef} className={`mx-3 mb-3 rounded-lg border p-3 animate-in fade-in slide-in-from-top-2 duration-200 ${PRIORITY_CELL_BG[domPriority]}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-foreground">
                {MONTH_NAMES[selMonth - 1]} {selDayNum}, {selYear} · {selectedItems.length} topic{selectedItems.length !== 1 ? "s" : ""}
              </span>
              <button onClick={() => setSelectedDay(null)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {selectedItems.map((item, i) => (
                <div key={item.topic.id} style={{ animationDelay: `${i * 40}ms` }}
                  className="animate-in fade-in slide-in-from-left-2 duration-150 bg-white/70 rounded-lg border border-white/80 p-2.5">
                  <div className="flex items-start gap-2 mb-2">
                    <Pencil className="w-3 h-3 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-foreground block">{item.topic.name}</span>
                      <span className="text-[10px] text-muted-foreground">{item.subjectLabel} · {item.parentLabel}</span>
                    </div>
                  </div>

                  {(item.topic.filesAndMedia || item.topic.videoLink || item.topic.amboss || item.topic.notes) && (
                    <div className="mb-2 space-y-1">
                      {item.topic.filesAndMedia && (
                        <a href={ensureUrl(item.topic.filesAndMedia)} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[10px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-1 hover:bg-blue-100 transition-colors truncate">
                          <FileText className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.topic.filesAndMedia}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0 ml-auto" />
                        </a>
                      )}
                      {item.topic.videoLink && (
                        <a href={ensureUrl(item.topic.videoLink)} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[10px] font-medium text-red-700 bg-red-50 border border-red-200 rounded px-2 py-1 hover:bg-red-100 transition-colors truncate">
                          <Video className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.topic.videoLink}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0 ml-auto" />
                        </a>
                      )}
                      {item.topic.amboss && (
                        <a href={ensureUrl(item.topic.amboss)} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 hover:bg-emerald-100 transition-colors truncate">
                          <BookOpen className="w-3 h-3 shrink-0" />
                          <span className="truncate">{item.topic.amboss}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0 ml-auto" />
                        </a>
                      )}
                      {item.topic.notes && (
                        <div className="flex items-start gap-1.5 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                          <StickyNote className="w-3 h-3 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{item.topic.notes}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mb-1.5">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1">Priority</p>
                    <div className="flex gap-1 flex-wrap">
                      {PRIORITIES.map(p => (
                        <button key={p}
                          onClick={() => handleTopicEdit(item.storageKey, item.topic.id, { priority: p })}
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border transition-colors ${
                            item.topic.priority === p ? PRIORITY_BTN_ACTIVE[p] : PRIORITY_BTN[p]
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1">Status</p>
                    <div className="flex gap-1 flex-wrap">
                      {STATUSES.map(s => (
                        <button key={s}
                          onClick={() => handleTopicEdit(item.storageKey, item.topic.id, { status: s })}
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border transition-colors ${
                            item.topic.status === s ? STATUS_BTN_ACTIVE[s] : STATUS_BTN[s]
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(item.topic.estimatedMinutes ?? 0) > 0 && (
                    <p className="text-[10px] text-muted-foreground mt-1.5">
                      Est. study time: {Math.floor((item.topic.estimatedMinutes ?? 0) / 60) > 0
                        ? `${Math.floor((item.topic.estimatedMinutes ?? 0) / 60)}h ${(item.topic.estimatedMinutes ?? 0) % 60}m`
                        : `${item.topic.estimatedMinutes}m`}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {selectedItems.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-2">No topics scheduled for this day.</p>
            )}
          </div>
        );
      })()}

      {selectedDay !== null && selectedItems.length === 0 && (
        <div ref={detailRef} className="mx-3 mb-3 rounded-lg border border-border bg-muted/20 p-4 text-center">
          <p className="text-sm text-muted-foreground">No topics scheduled for this day.</p>
        </div>
      )}
    </div>
  );
}
