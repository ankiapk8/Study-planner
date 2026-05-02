import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { useQueryClient } from "@tanstack/react-query";
import CalendarView from "@/components/calendar-view";
import {
  generateAllSubjectsCSV,
  generateSeparatedCSVs,
  downloadCSV,
  downloadZip,
  exportBackup,
  importBackup,
  ALL_SUBJECT_GROUPS,
  getScheduleStartDate,
  setScheduleStartDate,
  getScheduleEndDate,
  setScheduleEndDate,
  getScheduleWindowDays,
  isoDate,
  getSpacingDays,
  setSpacingDays,
  getWeightByDifficulty,
  setWeightByDifficulty,
  computeStreak,
  getLastBackupAt,
  getStudyActivityLog,
  type SubjectGroup,
  type Topic,
} from "@/lib/topics";
import {
  useGetAllTopics,
  useUpsertTopics,
  getGetAllTopicsQueryKey,
  useGetPreferences,
  useUpsertPreferences,
} from "@workspace/api-client-react";
import {
  BookOpen, ChevronRight, ChevronDown, Download, FileSpreadsheet, CheckCircle2, Files,
  Loader2, BarChart3, Target, AlertCircle, Clock, TrendingUp, LogOut, User,
  HardDriveDownload, HardDriveUpload, ShieldCheck, TriangleAlert, Settings, Flame,
  ChevronUp, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface SubjectConfig {
  label: string;
  icon: string;
  description: string;
  path: string;
  bg: string;
  border: string;
  text: string;
  barColor: string;
  keys: string[];
  groups: SubjectGroup[];
}

const SUBJECTS: SubjectConfig[] = [
  {
    label: "Sub Medicine",
    icon: "🩺",
    description: "Dermatology · Family · Emergency · Forensic · Radiology",
    path: "/sub-medicine",
    bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", barColor: "bg-blue-500",
    keys: ["dermatology", "family", "emergency", "forensic", "radiology"],
    groups: [
      { storageKey: "dermatology", subjectLabel: "Dermatology", parentLabel: "Sub Medicine" },
      { storageKey: "family", subjectLabel: "Family", parentLabel: "Sub Medicine" },
      { storageKey: "emergency", subjectLabel: "Emergency", parentLabel: "Sub Medicine" },
      { storageKey: "forensic", subjectLabel: "Forensic", parentLabel: "Sub Medicine" },
      { storageKey: "radiology", subjectLabel: "Radiology", parentLabel: "Sub Medicine" },
    ],
  },
  {
    label: "Psychiatric",
    icon: "🧠",
    description: "Mental health and psychiatry topics",
    path: "/psychiatric",
    bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-700", barColor: "bg-purple-500",
    keys: ["psychiatric"],
    groups: [{ storageKey: "psychiatric", subjectLabel: "Psychiatric", parentLabel: "Psychiatric" }],
  },
  {
    label: "Sub Surgery",
    icon: "🔬",
    description: "ENT · Ophthalmology · Orthopedic · Neurosurgery · Urology",
    path: "/sub-surgery",
    bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-700", barColor: "bg-orange-500",
    keys: ["ent", "ophthalmology", "orthopedic", "neurosurgery", "urology"],
    groups: [
      { storageKey: "ent", subjectLabel: "ENT", parentLabel: "Sub Surgery" },
      { storageKey: "ophthalmology", subjectLabel: "Ophthalmology", parentLabel: "Sub Surgery" },
      { storageKey: "orthopedic", subjectLabel: "Orthopedic", parentLabel: "Sub Surgery" },
      { storageKey: "neurosurgery", subjectLabel: "Neurosurgery", parentLabel: "Sub Surgery" },
      { storageKey: "urology", subjectLabel: "Urology", parentLabel: "Sub Surgery" },
    ],
  },
  {
    label: "Pediatric",
    icon: "👶",
    description: "Pediatrics and child health topics",
    path: "/pediatric",
    bg: "bg-green-50", border: "border-green-200", text: "text-green-700", barColor: "bg-green-500",
    keys: ["pediatric"],
    groups: [{ storageKey: "pediatric", subjectLabel: "Pediatric", parentLabel: "Pediatric" }],
  },
  {
    label: "Gynecology",
    icon: "🌸",
    description: "Gynecology · Obstetric",
    path: "/gynecology",
    bg: "bg-pink-50", border: "border-pink-200", text: "text-pink-700", barColor: "bg-pink-500",
    keys: ["gynecology", "obstetric"],
    groups: [
      { storageKey: "gynecology", subjectLabel: "Gynecology", parentLabel: "Gynecology" },
      { storageKey: "obstetric", subjectLabel: "Obstetric", parentLabel: "Gynecology" },
    ],
  },
];

type ExportMode = "idle" | "downloading" | "done";

function pct(a: number, b: number) {
  return b === 0 ? 0 : Math.round((a / b) * 100);
}

function fmtMins(mins: number): string {
  const h = Math.floor(Math.max(0, mins) / 60);
  const m = Math.max(0, mins) % 60;
  return `${h}h ${m}m`;
}

export default function Home() {
  const [, setLocation] = useLocation();
  const [exportAllState, setExportAllState] = useState<ExportMode>("idle");
  const [exportSepState, setExportSepState] = useState<ExportMode>("idle");
  const [downloadProgress, setDownloadProgress] = useState<string[]>([]);
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();

  const { data: allTopicsData } = useGetAllTopics();
  const topicsMap = (allTopicsData?.topics ?? {}) as Record<string, Topic[]>;

  const { mutate: upsertTopics } = useUpsertTopics({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAllTopicsQueryKey() });
      },
    },
  });

  const allTopics: Topic[] = useMemo(() =>
    SUBJECTS.flatMap(s => s.keys.flatMap(k => topicsMap[k] ?? [])), [topicsMap]);

  const totalTopics = allTopics.length;

  const highCount = useMemo(() => allTopics.filter(t => t.priority === "High").length, [allTopics]);
  const medCount = useMemo(() => allTopics.filter(t => t.priority === "Medium").length, [allTopics]);
  const lowCount = useMemo(() => allTopics.filter(t => t.priority === "Low").length, [allTopics]);

  const notStarted = useMemo(() => allTopics.filter(t => t.status === "Not Started").length, [allTopics]);
  const inProgress = useMemo(() => allTopics.filter(t => t.status === "In Progress").length, [allTopics]);
  const done = useMemo(() => allTopics.filter(t => t.status === "Done").length, [allTopics]);
  const revised = useMemo(() => allTopics.filter(t => t.status === "Revised").length, [allTopics]);
  const completed = done + revised;

  const totalRemainingMins = useMemo(() =>
    allTopics.filter(t => t.status === "Not Started" || t.status === "In Progress")
      .reduce((sum, t) => sum + (t.estimatedMinutes ?? 0), 0),
  [allTopics]);

  const subjectCounts = useMemo(() => SUBJECTS.map(s => {
    const topics = s.keys.flatMap(k => topicsMap[k] ?? []);
    const count = topics.length;
    const ns = topics.filter(t => t.status === "Not Started").length;
    const ip = topics.filter(t => t.status === "In Progress").length;
    const dn = topics.filter(t => t.status === "Done").length;
    const rv = topics.filter(t => t.status === "Revised").length;
    const comp = dn + rv;
    const remainingMins = topics.filter(t => t.status === "Not Started" || t.status === "In Progress")
      .reduce((sum, t) => sum + (t.estimatedMinutes ?? 0), 0);
    return { ...s, count, notStarted: ns, inProgress: ip, done: dn, revised: rv, completed: comp, remainingMins };
  }), [topicsMap]);

  const [startDate, setStartDateState] = useState<Date>(() => getScheduleStartDate());
  const [endDate, setEndDateState] = useState<Date>(() => {
    const s = getScheduleStartDate();
    return getScheduleEndDate(s);
  });
  const [spacing, setSpacingState] = useState<number>(() => getSpacingDays());
  const [weightByDiff, setWeightByDiffState] = useState<boolean>(() => getWeightByDifficulty());
  const [calendarKey, setCalendarKey] = useState(0);

  const { data: prefsData } = useGetPreferences({
    query: { queryKey: ["preferences", user?.id], enabled: !!user },
  });
  const { mutate: upsertPrefs } = useUpsertPreferences();
  const prefsSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (prefsSyncTimerRef.current) clearTimeout(prefsSyncTimerRef.current);
    };
  }, []);

  const schedulePrefSync = useCallback((
    s: Date, e: Date, sp: number, wd: boolean,
  ) => {
    if (prefsSyncTimerRef.current) clearTimeout(prefsSyncTimerRef.current);
    prefsSyncTimerRef.current = setTimeout(() => {
      upsertPrefs({
        data: {
          preferences: {
            scheduleStartDate: isoDate(s),
            scheduleEndDate: isoDate(e),
            spacingDays: sp,
            weightByDifficulty: wd,
          },
        },
      });
    }, 1000);
  }, [upsertPrefs]);

  const prefsAppliedForRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!user || !prefsData) return;
    if (prefsAppliedForRef.current === user.id) return;
    prefsAppliedForRef.current = user.id;
    if (prefsSyncTimerRef.current) {
      clearTimeout(prefsSyncTimerRef.current);
      prefsSyncTimerRef.current = null;
    }
    const p = prefsData.preferences;
    let changed = false;
    if (p.scheduleStartDate) {
      const parts = p.scheduleStartDate.split("-").map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(d.getTime())) {
        setScheduleStartDate(d);
        setStartDateState(d);
        changed = true;
      }
    }
    if (p.scheduleEndDate) {
      const parts = p.scheduleEndDate.split("-").map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(d.getTime())) {
        setScheduleEndDate(d);
        setEndDateState(d);
        changed = true;
      }
    }
    if (p.spacingDays != null) {
      setSpacingDays(p.spacingDays);
      setSpacingState(p.spacingDays);
      changed = true;
    }
    if (p.weightByDifficulty != null) {
      setWeightByDifficulty(p.weightByDifficulty);
      setWeightByDiffState(p.weightByDifficulty);
      changed = true;
    }
    if (changed) setCalendarKey(k => k + 1);
  }, [user, prefsData]);

  const startLabel = startDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const endLabel = endDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const windowDays = getScheduleWindowDays(startDate, endDate);

  const [activityVersion, setActivityVersion] = useState(0);
  useEffect(() => {
    const handler = () => setActivityVersion(v => v + 1);
    window.addEventListener("study-activity-updated", handler);
    return () => window.removeEventListener("study-activity-updated", handler);
  }, []);

  const streak = useMemo(() => computeStreak(), [activityVersion]);
  const activityLog = useMemo(() => getStudyActivityLog(), [activityVersion]);

  const [backupDismissed, setBackupDismissed] = useState(false);
  const showBackupReminder = useMemo(() => {
    if (backupDismissed || totalTopics === 0) return false;
    const last = getLastBackupAt();
    if (!last) return false;
    const daysSince = (Date.now() - last.getTime()) / (1000 * 60 * 60 * 24);
    return daysSince > 7;
  }, [backupDismissed, totalTopics]);

  const [notionGuideOpen, setNotionGuideOpen] = useState(false);

  const handleStartDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number);
    const newDate = new Date(y, m - 1, d);
    setScheduleStartDate(newDate);
    setStartDateState(newDate);
    let newEnd = endDate;
    if (newDate > endDate) {
      newEnd = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
      setScheduleEndDate(newEnd);
      setEndDateState(newEnd);
    }
    setCalendarKey(k => k + 1);
    schedulePrefSync(newDate, newEnd, spacing, weightByDiff);
  }, [endDate, spacing, weightByDiff, schedulePrefSync]);

  const handleEndDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number);
    const newEnd = new Date(y, m - 1, d);
    if (newEnd < startDate) return;
    setScheduleEndDate(newEnd);
    setEndDateState(newEnd);
    setCalendarKey(k => k + 1);
    schedulePrefSync(startDate, newEnd, spacing, weightByDiff);
  }, [startDate, spacing, weightByDiff, schedulePrefSync]);

  const handleSpacingChange = useCallback((val: string) => {
    const n = Number(val);
    setSpacingDays(n);
    setSpacingState(n);
    setCalendarKey(k => k + 1);
    schedulePrefSync(startDate, endDate, n, weightByDiff);
  }, [startDate, endDate, weightByDiff, schedulePrefSync]);

  const handleWeightToggle = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setWeightByDifficulty(e.target.checked);
    setWeightByDiffState(e.target.checked);
    setCalendarKey(k => k + 1);
    schedulePrefSync(startDate, endDate, spacing, e.target.checked);
  }, [startDate, endDate, spacing, schedulePrefSync]);

  const handleCalendarRangeChange = useCallback((start: Date, end: Date) => {
    setStartDateState(start);
    setEndDateState(end);
    schedulePrefSync(start, end, spacing, weightByDiff);
  }, [spacing, weightByDiff, schedulePrefSync]);

  const handleExportAll = () => {
    const csv = generateAllSubjectsCSV(ALL_SUBJECT_GROUPS, topicsMap, endDate, spacing, weightByDiff);
    if (!csv) return;
    downloadCSV(csv, `final-year-revision-schedule.csv`);
    setExportAllState("done");
    setTimeout(() => setExportAllState("idle"), 3000);
  };

  const handleExportSeparated = async () => {
    const files = generateSeparatedCSVs(ALL_SUBJECT_GROUPS, topicsMap, endDate, spacing, weightByDiff);
    if (files.length === 0) return;
    setExportSepState("downloading");
    setDownloadProgress(files.map(f => f.parentLabel));
    await downloadZip(files, `revision-schedule.zip`);
    setExportSepState("done");
    setTimeout(() => { setExportSepState("idle"); setDownloadProgress([]); }, 4000);
  };

  const importRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const [dashOpen, setDashOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const json = await file.text();
    const result = importBackup(json);

    if (!result.ok || !result.data) {
      setImportStatus({ ok: false, message: result.message });
      return;
    }

    setIsImporting(true);
    setImportStatus(null);

    try {
      const entries = Object.entries(result.data.topics);
      await Promise.all(
        entries.map(([storageKey, topics]) =>
          new Promise<void>((resolve, reject) => {
            upsertTopics(
              { storageKey, data: { topics: topics as Topic[] } },
              { onSuccess: () => resolve(), onError: reject },
            );
          }),
        ),
      );

      if (result.data.scheduleStartDate) {
        localStorage.setItem("schedule-start-date", result.data.scheduleStartDate);
      }

      if (result.data.scheduleEndDate) {
        localStorage.setItem("schedule-end-date", result.data.scheduleEndDate);
        const d = new Date(result.data.scheduleEndDate);
        if (!isNaN(d.getTime())) setEndDateState(d);
      }

      if (result.data.scheduleSpacingDays != null) {
        localStorage.setItem("schedule-spacing-days", String(result.data.scheduleSpacingDays));
        setSpacingState(result.data.scheduleSpacingDays);
      }

      if (result.data.scheduleStartDate) {
        const d = new Date(result.data.scheduleStartDate);
        if (!isNaN(d.getTime())) setStartDateState(d);
      }

      setCalendarKey(k => k + 1);
      queryClient.invalidateQueries({ queryKey: getGetAllTopicsQueryKey() });
      setImportStatus({ ok: true, message: "Backup restored successfully." });
      setTimeout(() => window.location.reload(), 1200);
    } catch {
      setImportStatus({ ok: false, message: "Failed to restore backup. Please try again." });
    } finally {
      setIsImporting(false);
    }
  };

  const displayName = (() => {
    try { return localStorage.getItem("settings-display-name") || null; } catch { return null; }
  })();

  const userName = displayName ??
    (user?.firstName ? `${user.firstName}${user.lastName ? " " + user.lastName : ""}` : user?.email ?? "Student");

  return (
    <div className="min-h-screen bg-background pb-4">
      <div className="max-w-3xl mx-auto px-4 py-10">

        {/* Backup reminder banner */}
        {showBackupReminder && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-center gap-3">
            <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-sm text-amber-800 flex-1">
              It's been over a week since your last backup. Download one to keep your data safe.
            </p>
            <button
              onClick={() => { exportBackup(ALL_SUBJECT_GROUPS, topicsMap); }}
              className="text-xs font-semibold text-amber-700 border border-amber-400 rounded-md px-2.5 py-1 hover:bg-amber-100 transition-colors shrink-0"
            >
              Download Now
            </button>
            <button onClick={() => setBackupDismissed(true)} className="text-amber-500 hover:text-amber-700 transition-colors shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* User bar */}
        {user && (
          <div className="flex items-center justify-between mb-6 bg-white rounded-xl border border-border shadow-sm px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              {user.profileImageUrl ? (
                <img src={user.profileImageUrl} alt="avatar" className="w-8 h-8 rounded-full" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-foreground leading-none">{userName}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Final Year Medicine</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setLocation("/settings")} className="gap-1.5 text-xs text-muted-foreground">
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={logout} className="gap-1.5 text-xs text-muted-foreground">
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </Button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <BookOpen className="w-7 h-7 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Final Year Study Planner</h1>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Schedule <strong>{startLabel}</strong> → <strong>{endLabel}</strong>
            <span className="text-muted-foreground/70"> · {windowDays} day{windowDays !== 1 ? "s" : ""}</span>
          </p>
        </div>

        {/* ─── Dashboard ─────────────────────────────────────────────────── */}
        <div className="mb-6 rounded-xl border border-border bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center gap-2">
            <button
              onClick={() => setDashOpen(o => !o)}
              className="flex items-center gap-2 flex-1 min-w-0 hover:opacity-70 transition-opacity text-left"
            >
              <BarChart3 className="w-4 h-4 text-primary shrink-0" />
              <h2 className="font-semibold text-sm text-foreground">Dashboard</h2>
              {streak > 0 && (
                <span className="flex items-center gap-0.5 text-xs font-semibold text-orange-600 bg-orange-50 border border-orange-200 rounded-full px-2 py-0.5 shrink-0">
                  <Flame className="w-3 h-3" /> {streak} day{streak !== 1 ? "s" : ""}
                </span>
              )}
            </button>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              <label htmlFor="start-date-picker" className="text-xs text-muted-foreground hidden sm:block">Start:</label>
              <input
                id="start-date-picker"
                type="date"
                value={isoDate(startDate)}
                onChange={handleStartDateChange}
                className="text-xs border border-border rounded-md px-2 py-1 bg-white text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
              />
              <label htmlFor="end-date-picker" className="text-xs text-muted-foreground hidden sm:block">End:</label>
              <input
                id="end-date-picker"
                type="date"
                value={isoDate(endDate)}
                min={isoDate(startDate)}
                onChange={handleEndDateChange}
                className="text-xs border border-border rounded-md px-2 py-1 bg-white text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
              />
              <label htmlFor="spacing-picker" className="text-xs text-muted-foreground hidden sm:block">Spacing (days):</label>
              <input
                id="spacing-picker"
                type="number"
                min={1}
                max={365}
                value={spacing}
                onChange={e => {
                  const n = parseInt(e.target.value, 10);
                  if (!isNaN(n) && n > 0) handleSpacingChange(String(n));
                }}
                className="text-xs border border-border rounded-md px-2 py-1 bg-white text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 w-16"
              />
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hidden sm:flex" title="Weight Hard topics earlier within each priority tier">
                <span className="relative inline-flex items-center">
                  <input
                    type="checkbox"
                    checked={weightByDiff}
                    onChange={handleWeightToggle}
                    className="sr-only peer"
                  />
                  <span className="w-7 h-4 rounded-full border border-border bg-muted peer-checked:bg-primary transition-colors duration-200" />
                  <span className="absolute left-0.5 top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-3" />
                </span>
                <span className={weightByDiff ? "text-primary font-medium" : ""}>Hard first</span>
              </label>
              <ChevronDown
                onClick={() => setDashOpen(o => !o)}
                className={`w-4 h-4 text-muted-foreground transition-transform duration-300 cursor-pointer ${dashOpen ? "rotate-180" : ""}`}
              />
            </div>
          </div>

          <div style={{ gridTemplateRows: dashOpen ? "1fr" : "0fr" }} className="grid transition-[grid-template-rows] duration-300 ease-in-out">
            <div className="overflow-hidden">
          {totalTopics === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-muted-foreground">No topics added yet. Click a subject below to get started.</p>
            </div>
          ) : (
            <div className="p-5 space-y-5">
              {/* Stat cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-border bg-primary/5 p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs text-muted-foreground font-medium">Total</span>
                  </div>
                  <p className="text-2xl font-bold text-primary">{totalTopics}</p>
                  <p className="text-[11px] text-muted-foreground">topics</p>
                </div>

                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                    <span className="text-xs text-muted-foreground font-medium">High Priority</span>
                  </div>
                  <p className="text-2xl font-bold text-red-600">{highCount}</p>
                  <p className="text-[11px] text-muted-foreground">{pct(highCount, totalTopics)}% of total</p>
                </div>

                <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    <span className="text-xs text-muted-foreground font-medium">Completed</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600">{completed}</p>
                  <p className="text-[11px] text-muted-foreground">Done + Revised</p>
                </div>

                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-xs text-muted-foreground font-medium">Time Remaining</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">{fmtMins(totalRemainingMins)}</p>
                  <p className="text-[11px] text-muted-foreground">Not Started + In Progress</p>
                </div>
              </div>

              {/* Activity heatmap — 8 weeks */}
              {(() => {
                const today = new Date();
                // Align grid start to Monday 8 weeks back from current Monday
                const dow = today.getDay(); // 0=Sun
                const offsetToMonday = dow === 0 ? 6 : dow - 1;
                const thisMonday = new Date(today);
                thisMonday.setDate(today.getDate() - offsetToMonday);
                const gridStart = new Date(thisMonday);
                gridStart.setDate(thisMonday.getDate() - 7 * 7); // 7 full previous weeks
                // 56 cells: 8 weeks × 7 days, column-major (Mon→Sun top-to-bottom, oldest week left)
                const cells = Array.from({ length: 56 }, (_, i) => {
                  const col = Math.floor(i / 7); // week index 0-7
                  const row = i % 7;             // day-of-week 0=Mon
                  const d = new Date(gridStart);
                  d.setDate(gridStart.getDate() + col * 7 + row);
                  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                  const isTodayCell = d.toDateString() === today.toDateString();
                  const isFuture = d > today;
                  return { d, key, active: !!activityLog[key], isTodayCell, isFuture };
                });
                const activeDays = cells.filter(c => c.active).length;
                // Month labels: show month name at the first column of each new month
                const monthLabels: (string | null)[] = Array.from({ length: 8 }, (_, col) => {
                  const d = new Date(gridStart);
                  d.setDate(gridStart.getDate() + col * 7);
                  const prevD = col === 0 ? null : new Date(gridStart);
                  if (prevD) prevD.setDate(gridStart.getDate() + (col - 1) * 7);
                  const isNewMonth = col === 0 || (prevD && d.getMonth() !== prevD.getMonth());
                  return isNewMonth ? d.toLocaleDateString("en-US", { month: "short" }) : null;
                });
                return (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-medium text-foreground flex items-center gap-1">
                        <Flame className="w-3 h-3 text-orange-500" /> 8-Week Activity
                      </p>
                      <span className="text-[11px] text-muted-foreground">
                        {activeDays} active day{activeDays !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      {/* Day-of-week labels */}
                      <div className="flex flex-col gap-0.5 justify-around pt-5 shrink-0">
                        {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
                          <span key={i} className="text-[9px] text-muted-foreground leading-none w-2 text-center">{l}</span>
                        ))}
                      </div>
                      {/* 8 week columns */}
                      <div className="flex gap-0.5 overflow-x-auto">
                        {Array.from({ length: 8 }, (_, col) => (
                          <div key={col} className="flex flex-col gap-0.5">
                            <span className="text-[9px] text-muted-foreground leading-none h-4 flex items-center">
                              {monthLabels[col] ?? ""}
                            </span>
                            {Array.from({ length: 7 }, (_, row) => {
                              const cell = cells[col * 7 + row];
                              return (
                                <div
                                  key={row}
                                  title={`${cell.d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}${cell.active ? " — studied ✓" : ""}`}
                                  className={[
                                    "w-3 h-3 rounded-sm transition-colors",
                                    cell.isFuture ? "bg-muted/40" :
                                    cell.active ? "bg-green-500" :
                                    cell.isTodayCell ? "bg-primary/20 ring-1 ring-primary/50" :
                                    "bg-muted",
                                  ].join(" ")}
                                />
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 mt-1.5 justify-end">
                      <span className="text-[9px] text-muted-foreground">No activity</span>
                      <span className="w-3 h-3 rounded-sm bg-muted" />
                      <span className="w-3 h-3 rounded-sm bg-green-500" />
                      <span className="text-[9px] text-muted-foreground">Studied</span>
                    </div>
                  </div>
                );
              })()}

              {/* Progress bar */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-foreground flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Overall Progress
                  </span>
                  <span className="text-xs font-semibold text-green-600">{pct(completed, totalTopics)}% complete</span>
                </div>
                <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all duration-500"
                    style={{ width: `${pct(completed, totalTopics)}%` }}
                  />
                </div>
                <div className="flex gap-3 mt-1.5 flex-wrap">
                  {[
                    { label: "Not Started", val: notStarted, color: "bg-slate-300" },
                    { label: "In Progress", val: inProgress, color: "bg-amber-400" },
                    { label: "Done", val: done, color: "bg-emerald-400" },
                    { label: "Revised", val: revised, color: "bg-green-600" },
                  ].map(s => (
                    <span key={s.label} className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <span className={`w-2 h-2 rounded-full ${s.color}`} />
                      {s.label} ({s.val})
                    </span>
                  ))}
                </div>
              </div>

              {/* Priority breakdown */}
              <div>
                <p className="text-xs font-medium text-foreground mb-1.5 flex items-center gap-1">
                  <Target className="w-3 h-3" /> Priority Breakdown
                </p>
                <div className="h-3 rounded-full overflow-hidden flex gap-px bg-muted">
                  {highCount > 0 && (
                    <div
                      className="h-full bg-red-500 transition-all duration-500"
                      style={{ width: `${pct(highCount, totalTopics)}%` }}
                      title={`High: ${highCount}`}
                    />
                  )}
                  {medCount > 0 && (
                    <div
                      className="h-full bg-amber-400 transition-all duration-500"
                      style={{ width: `${pct(medCount, totalTopics)}%` }}
                      title={`Medium: ${medCount}`}
                    />
                  )}
                  {lowCount > 0 && (
                    <div
                      className="h-full bg-blue-400 transition-all duration-500"
                      style={{ width: `${pct(lowCount, totalTopics)}%` }}
                      title={`Low: ${lowCount}`}
                    />
                  )}
                </div>
                <div className="flex gap-3 mt-1.5">
                  {[
                    { label: "High", val: highCount, color: "bg-red-500" },
                    { label: "Medium", val: medCount, color: "bg-amber-400" },
                    { label: "Low", val: lowCount, color: "bg-blue-400" },
                  ].map(p => (
                    <span key={p.label} className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <span className={`w-2 h-2 rounded-full ${p.color}`} />
                      {p.label} ({p.val})
                    </span>
                  ))}
                </div>
              </div>

              {/* Per-subject breakdown */}
              <div>
                <p className="text-xs font-medium text-foreground mb-2">Completion per Subject</p>
                <div className="space-y-3">
                  {subjectCounts.filter(s => s.count > 0).map(s => (
                    <div key={s.label}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm">{s.icon}</span>
                          <span className="text-xs font-medium text-foreground">{s.label}</span>
                          <span className="text-[11px] text-muted-foreground">({s.count})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setLocation(s.path)}
                            className="text-xs text-primary hover:underline leading-none"
                          >
                            Go to topics →
                          </button>
                          <span className="text-[11px] font-semibold text-green-600">{pct(s.completed, s.count)}%</span>
                        </div>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted overflow-hidden flex">
                        {s.done > 0 && (
                          <div
                            className="h-full bg-emerald-400 transition-all duration-500"
                            style={{ width: `${pct(s.done, s.count)}%` }}
                            title={`Done: ${s.done}`}
                          />
                        )}
                        {s.revised > 0 && (
                          <div
                            className="h-full bg-green-600 transition-all duration-500"
                            style={{ width: `${pct(s.revised, s.count)}%` }}
                            title={`Revised: ${s.revised}`}
                          />
                        )}
                        {s.inProgress > 0 && (
                          <div
                            className="h-full bg-amber-400 transition-all duration-500"
                            style={{ width: `${pct(s.inProgress, s.count)}%` }}
                            title={`In Progress: ${s.inProgress}`}
                          />
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-1 flex-wrap gap-x-2">
                        <div className="flex gap-2.5 flex-wrap">
                          {[
                            { label: "Not Started", val: s.notStarted, color: "bg-slate-300" },
                            { label: "In Progress", val: s.inProgress, color: "bg-amber-400" },
                            { label: "Done", val: s.done, color: "bg-emerald-400" },
                            { label: "Revised", val: s.revised, color: "bg-green-600" },
                          ].filter(st => st.val > 0).map(st => (
                            <span key={st.label} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <span className={`w-1.5 h-1.5 rounded-full ${st.color}`} />
                              {st.label} ({st.val})
                            </span>
                          ))}
                        </div>
                        <span className="flex items-center gap-1 text-[10px] text-violet-600 font-medium shrink-0">
                          <Clock className="w-3 h-3" />
                          Time Remaining: {fmtMins(s.remainingMins)}
                        </span>
                      </div>
                    </div>
                  ))}
                  {subjectCounts.every(s => s.count === 0) && (
                    <p className="text-xs text-muted-foreground text-center py-1">No topics added yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
            </div>
          </div>
        </div>

        {/* ─── Export Panel ──────────────────────────────────────────────── */}
        <div className="mb-6 rounded-xl border border-border bg-white shadow-sm overflow-hidden">
          <button
            onClick={() => setExportOpen(o => !o)}
            className="w-full px-5 py-3 border-b border-border flex items-center gap-2 hover:bg-muted/30 transition-colors text-left"
          >
            <FileSpreadsheet className="w-4 h-4 text-primary shrink-0" />
            <div className="min-w-0">
              <h2 className="font-semibold text-sm text-foreground">Export Revision Schedule</h2>
              <p className="text-xs text-muted-foreground">Notion-ready CSV — all subjects combined or per subject</p>
            </div>
            <ChevronDown className={`ml-auto w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-300 ${exportOpen ? "rotate-180" : ""}`} />
          </button>

          <div style={{ gridTemplateRows: exportOpen ? "1fr" : "0fr" }} className="grid transition-[grid-template-rows] duration-300 ease-in-out">
            <div className="overflow-hidden">
          <div className="p-5 space-y-4">
          <p className="text-xs text-muted-foreground">
            Dates calculated from <strong>all topics combined</strong> — one shared calendar starting {startLabel},
            sorted by priority (High first). Second Study = First + {spacing} days.
            {weightByDiff && " Hard topics scheduled before easier ones within same priority."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-primary/15 bg-white p-4">
              <div className="flex items-center gap-2 mb-1">
                <Download className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Single File</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                All subjects in one CSV — best for a single Notion database.
              </p>
              <Button size="sm" onClick={handleExportAll} disabled={totalTopics === 0 || exportAllState === "downloading"} className="w-full gap-2">
                {exportAllState === "done"
                  ? <><CheckCircle2 className="w-4 h-4" /> Downloaded!</>
                  : <><Download className="w-4 h-4" /> Export All in One File</>}
              </Button>
            </div>

            <div className="rounded-lg border border-primary/15 bg-white p-4">
              <div className="flex items-center gap-2 mb-1">
                <Files className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Separate Files</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Downloads a <strong>.zip</strong> with one CSV per sub-subject. Import each into its own nested Notion page.
              </p>
              <Button size="sm" variant="outline" onClick={handleExportSeparated} disabled={totalTopics === 0 || exportSepState === "downloading"} className="w-full gap-2">
                {exportSepState === "downloading"
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Building ZIP…</>
                  : exportSepState === "done"
                    ? <><CheckCircle2 className="w-4 h-4 text-green-600" /> ZIP Downloaded!</>
                    : <><Files className="w-4 h-4" /> Export as ZIP (Separate Files)</>}
              </Button>
              {(exportSepState === "downloading" || exportSepState === "done") && downloadProgress.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {downloadProgress.map(label => (
                    <span key={label} className="text-xs bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full">
                      {label}.csv
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {totalTopics === 0 && (
            <p className="text-xs text-muted-foreground text-center">Add topics to subjects below to enable export.</p>
          )}

          <div className="border-t border-border pt-3">
            <p className="text-xs text-muted-foreground mb-1.5 font-medium">CSV columns (Notion-ready):</p>
            <div className="flex flex-wrap gap-1">
              {["Name","Subject","Parent Subject","Files and Media","Video Link","University Lecturer","Amboss","First Study Date","Second Study Date","Notes","Status","Difficulty Level","Priority","From","Est. Minutes"].map(col => (
                <span key={col} className="text-xs bg-muted border px-1.5 py-0.5 rounded text-muted-foreground">{col}</span>
              ))}
            </div>
          </div>

          {/* Notion import guide */}
          <div className="border-t border-border pt-3">
            <button
              onClick={() => setNotionGuideOpen(o => !o)}
              className="flex items-center gap-2 text-sm font-medium text-foreground hover:opacity-70 transition-opacity w-full text-left"
            >
              <span>📋 How to import into Notion</span>
              {notionGuideOpen ? <ChevronUp className="w-4 h-4 ml-auto" /> : <ChevronDown className="w-4 h-4 ml-auto" />}
            </button>
            <div style={{ gridTemplateRows: notionGuideOpen ? "1fr" : "0fr" }} className="grid transition-[grid-template-rows] duration-300 ease-in-out">
              <div className="overflow-hidden">
                <ol className="mt-3 space-y-2.5 text-sm text-muted-foreground list-none">
                  {[
                    { n: 1, icon: "📥", text: "Download the CSV using one of the buttons above." },
                    { n: 2, icon: "🗂️", text: "Open Notion and navigate to the database page where you want to add the data." },
                    { n: 3, icon: "⚙️", text: 'Click the "…" menu (top right of the database) → Import → CSV.' },
                    { n: 4, icon: "✅", text: "Select the downloaded CSV file. Notion will map columns automatically — check that Name, Status, and dates are correct, then confirm." },
                  ].map(step => (
                    <li key={step.n} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">{step.n}</span>
                      <span>{step.icon} {step.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          </div>
            </div>
          </div>
        </div>

        {/* ─── Backup & Restore ─────────────────────────────────────────── */}
        <div className="mb-6 rounded-xl border border-border bg-white shadow-sm overflow-hidden">
          <button
            onClick={() => setBackupOpen(o => !o)}
            className="w-full px-5 py-3 border-b border-border flex items-center gap-2 hover:bg-muted/30 transition-colors text-left"
          >
            <HardDriveDownload className="w-4 h-4 text-primary shrink-0" />
            <div className="min-w-0">
              <h2 className="font-semibold text-sm text-foreground">Backup &amp; Restore</h2>
              <p className="text-xs text-muted-foreground">Transfer your data to another device</p>
            </div>
            <ChevronDown className={`ml-auto w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-300 ${backupOpen ? "rotate-180" : ""}`} />
          </button>

          <div style={{ gridTemplateRows: backupOpen ? "1fr" : "0fr" }} className="grid transition-[grid-template-rows] duration-300 ease-in-out">
            <div className="overflow-hidden">
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Export backup */}
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-1">
                <HardDriveDownload className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Export Backup</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Downloads all your topics and schedule settings as a <code>.json</code> file. Store it safely.
              </p>
              <Button size="sm" onClick={() => exportBackup(ALL_SUBJECT_GROUPS, topicsMap)} className="w-full gap-2" disabled={totalTopics === 0}>
                <HardDriveDownload className="w-4 h-4" /> Download Backup
              </Button>
              {totalTopics === 0 && (
                <p className="text-[10px] text-muted-foreground mt-1.5 text-center">Add topics first to create a backup.</p>
              )}
            </div>

            {/* Import backup */}
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-1">
                <HardDriveUpload className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Restore Backup</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Upload a backup file to restore all topics on this device. <strong>Existing data will be overwritten.</strong>
              </p>
              <input
                ref={importRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
              <Button size="sm" variant="outline" onClick={() => importRef.current?.click()} className="w-full gap-2" disabled={isImporting}>
                {isImporting
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Restoring…</>
                  : <><HardDriveUpload className="w-4 h-4" /> Choose Backup File</>}
              </Button>
              {importStatus && (
                <div className={`mt-2 flex items-center gap-1.5 text-xs rounded p-1.5 ${
                  importStatus.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                }`}>
                  {importStatus.ok
                    ? <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    : <TriangleAlert className="w-3.5 h-3.5 shrink-0" />}
                  {importStatus.message}
                </div>
              )}
            </div>
          </div>
            </div>
          </div>
        </div>

        {/* Calendar */}
        <div className="mb-6" data-calendar-section>
          <CalendarView
            key={calendarKey}
            initialStartDate={startDate}
            initialEndDate={endDate}
            onRangeChange={handleCalendarRangeChange}
          />
        </div>

        {/* Subjects */}
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3" data-subjects-section>Subjects</h2>
        <div className="grid grid-cols-1 gap-3">
          {SUBJECTS.map(subject => {
            const sc = subjectCounts.find(s => s.label === subject.label);
            const count = sc?.count ?? 0;
            return (
              <button
                key={subject.path}
                onClick={() => setLocation(subject.path)}
                className={`w-full text-left rounded-xl border ${subject.border} ${subject.bg} px-5 py-4 flex items-center justify-between hover:opacity-80 transition-opacity shadow-sm group`}
              >
                <div className="flex items-center gap-4 w-full min-w-0">
                  <span className="text-3xl shrink-0">{subject.icon}</span>
                  <div className="flex-1 min-w-0">
                    <h2 className={`text-base font-semibold ${subject.text} flex items-center gap-1`}>
                      {subject.label}
                      <ChevronRight className="w-4 h-4 opacity-50 group-hover:translate-x-0.5 transition-transform" />
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">{subject.description}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${subject.bg} ${subject.text} border ${subject.border}`}>
                        {count} topic{count !== 1 ? "s" : ""}
                      </span>
                    </div>
                    {count > 0 && sc && (
                      <div className="mt-1.5 h-1.5 rounded-full overflow-hidden flex bg-black/10 w-full">
                        {sc.done > 0 && (
                          <div className="h-full bg-emerald-400" style={{ width: `${pct(sc.done, count)}%` }} title={`Done: ${sc.done}`} />
                        )}
                        {sc.revised > 0 && (
                          <div className="h-full bg-green-600" style={{ width: `${pct(sc.revised, count)}%` }} title={`Revised: ${sc.revised}`} />
                        )}
                        {sc.inProgress > 0 && (
                          <div className="h-full bg-amber-400" style={{ width: `${pct(sc.inProgress, count)}%` }} title={`In Progress: ${sc.inProgress}`} />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Click a subject to add and manage topics.
        </p>
      </div>
    </div>
  );
}
