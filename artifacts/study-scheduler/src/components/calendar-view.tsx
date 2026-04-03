import { useState, useEffect, useMemo, useRef } from "react";
import {
  computeSchedule, ALL_SUBJECT_GROUPS, type ScheduledItem, type Priority,
  getScheduleStartDate, setScheduleStartDate, getScheduleWindowDays, isoDate,
} from "@/lib/topics";
import { CalendarDays, ImageDown, Loader2, X, CalendarClock, Download } from "lucide-react";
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
const PRIORITY_BADGE: Record<Priority, string> = {
  High: "bg-red-100 text-red-700", Medium: "bg-amber-100 text-amber-700", Low: "bg-blue-100 text-blue-700",
};

function dominantPriority(items: ScheduledItem[]): Priority {
  if (items.some(i => i.topic.priority === "High")) return "High";
  if (items.some(i => i.topic.priority === "Medium")) return "Medium";
  return "Low";
}

const MAX_VISIBLE = 3;

export default function CalendarView() {
  const [startDate, setStartDateState] = useState<Date>(() => getScheduleStartDate());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => { const t = setTimeout(() => setMounted(true), 50); return () => clearTimeout(t); }, []);

  const schedule = useMemo(() => computeSchedule(ALL_SUBJECT_GROUPS, startDate), [startDate]);

  const byDay = useMemo(() => {
    const map = new Map<number, ScheduledItem[]>();
    schedule.forEach(item => {
      const day = item.firstDate.getDate();
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(item);
    });
    return map;
  }, [schedule]);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number);
    const newDate = new Date(y, m - 1, d);
    setScheduleStartDate(newDate);
    setStartDateState(newDate);
    setSelectedDay(null);
  };

  const month = startDate.getMonth();
  const year = startDate.getFullYear();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDow = new Date(year, month, 1).getDay();
  const windowDays = getScheduleWindowDays(startDate);
  const startDay = startDate.getDate();
  const endDay = Math.min(startDay + windowDays - 1, daysInMonth);

  const cells: (number | null)[] = [
    ...Array(startDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const totalTopics = schedule.length;
  const selectedItems = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  const dateInputValue = isoDate(startDate);

  const handleSaveImage = async () => {
    if (!calendarRef.current) return;
    setDownloading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(calendarRef.current, {
        backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false,
      });
      const dataUrl = canvas.toDataURL("image/png");
      setPreviewUrl(dataUrl);
    } catch (err) {
      console.error("Failed to generate image:", err);
    } finally {
      setDownloading(false);
    }
  };

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const handleDownloadFromPreview = () => {
    if (!previewUrl) return;
    if (isIOS) {
      // Safari/iPadOS doesn't support <a download> for data URLs — open in new tab
      const w = window.open();
      if (w) {
        w.document.write(`<img src="${previewUrl}" style="max-width:100%;height:auto;" />`);
        w.document.close();
      }
    } else {
      const fileName = `study-schedule-${year}-${String(month + 1).padStart(2, "0")}.png`;
      const a = document.createElement("a");
      a.href = previewUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">

      {/* Image preview popup */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-in fade-in duration-200 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setPreviewUrl(null); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-in zoom-in-95 duration-200 overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <ImageDown className="w-4 h-4 text-primary" />
                <span className="font-semibold text-sm text-foreground">Schedule Image</span>
              </div>
              <button
                onClick={() => setPreviewUrl(null)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Image */}
            <div className="p-4 bg-muted/30 flex justify-center overflow-auto max-h-[55vh]">
              <img
                src={previewUrl}
                alt="Study Schedule"
                className="max-w-full h-auto rounded-lg shadow-md border border-border"
                style={{ touchAction: "pinch-zoom" }}
              />
            </div>

            {/* Footer actions */}
            <div className="px-5 py-4 border-t border-border flex flex-col gap-2.5">
              <Button onClick={handleDownloadFromPreview} className="w-full gap-2">
                <Download className="w-4 h-4" />
                {isIOS ? "Open Image to Save" : "Save Image"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {isIOS
                  ? <>📱 Tap <em>Open Image to Save</em>, then long-press the image and choose <em>Save to Photos</em></>
                  : <>💻 Click <em>Save Image</em> to download — or long-press the image above on mobile</>
                }
              </p>
              <Button variant="ghost" size="sm" onClick={() => setPreviewUrl(null)} className="w-full text-xs">
                Close
              </Button>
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
              {MONTH_NAMES[month]} {year} — Study Schedule
            </h2>
            <p className="text-xs text-muted-foreground">
              {totalTopics > 0
                ? `${totalTopics} topics · ${MONTH_NAMES[month]} ${startDay}–${endDay}`
                : "Add topics to see your schedule"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Start date picker */}
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <label className="text-xs text-muted-foreground font-medium whitespace-nowrap">Starts:</label>
            <input
              type="date"
              value={dateInputValue}
              onChange={handleDateChange}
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

      {/* Capturable calendar area */}
      <div ref={calendarRef} className="p-3 bg-white">
        <div className="text-center text-sm font-semibold text-foreground mb-2 select-none">
          {MONTH_NAMES[month]} {year} — Study Schedule
        </div>

        <div className="grid grid-cols-7 mb-1">
          {DAY_LABELS.map(d => (
            <div key={d} className="text-center text-[11px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`e-${idx}`} className="min-h-[52px]" />;

            const items = byDay.get(day) ?? [];
            const hasTopics = items.length > 0;
            const priority = hasTopics ? dominantPriority(items) : null;
            const isSelected = selectedDay === day;
            const visible = items.slice(0, MAX_VISIBLE);
            const overflow = items.length - MAX_VISIBLE;
            const isBeforeStart = day < startDay;
            const cellIndex = idx - startDow;
            const delay = mounted ? `${cellIndex * 12}ms` : "0ms";

            return (
              <button
                key={day}
                onClick={() => hasTopics ? setSelectedDay(isSelected ? null : day) : undefined}
                style={{ animationDelay: delay, opacity: mounted ? undefined : 0 }}
                className={[
                  "min-h-[52px] rounded-lg flex flex-col p-1.5 text-left relative border",
                  "transition-all duration-150",
                  mounted ? "animate-in fade-in zoom-in-95" : "",
                  isBeforeStart ? "opacity-40" : "",
                  isSelected && priority
                    ? `${PRIORITY_CELL_BG[priority]} ring-2 ring-offset-1 ${PRIORITY_TEXT[priority]} ring-current`
                    : hasTopics
                      ? `${PRIORITY_CELL_BG[priority!]} border-transparent hover:ring-1 hover:ring-current ${PRIORITY_TEXT[priority!]} cursor-pointer`
                      : "bg-transparent border-transparent cursor-default",
                ].join(" ")}
              >
                <span className={`text-[11px] font-bold leading-none mb-1 ${
                  hasTopics ? PRIORITY_TEXT[priority!] : "text-muted-foreground/50"
                }`}>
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

      {/* Selected day detail */}
      {selectedDay !== null && selectedItems.length > 0 && (
        <div className={`mx-3 mb-3 rounded-lg border p-3 animate-in fade-in slide-in-from-top-2 duration-200 ${PRIORITY_CELL_BG[dominantPriority(selectedItems)]}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-foreground">
              {MONTH_NAMES[month]} {selectedDay}, {year} · {selectedItems.length} topic{selectedItems.length !== 1 ? "s" : ""}
            </span>
            <button onClick={() => setSelectedDay(null)} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            {selectedItems.map((item, i) => (
              <div key={item.topic.id} style={{ animationDelay: `${i * 40}ms` }}
                className="flex items-start gap-2 animate-in fade-in slide-in-from-left-2 duration-150">
                <span className={`mt-1 shrink-0 w-1.5 h-1.5 rounded-full ${PRIORITY_BG[item.topic.priority]}`} />
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-medium text-foreground block">{item.topic.name}</span>
                  <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                    <span className="text-[10px] text-muted-foreground">{item.subjectLabel}</span>
                    <span className="text-[10px] text-muted-foreground">·</span>
                    <span className={`text-[10px] font-medium px-1 py-0.5 rounded ${PRIORITY_BADGE[item.topic.priority]}`}>{item.topic.priority}</span>
                    <span className="text-[10px] text-muted-foreground">·</span>
                    <span className="text-[10px] text-muted-foreground">{item.topic.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
