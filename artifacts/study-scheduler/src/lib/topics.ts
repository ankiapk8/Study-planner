export type Status = "Not Started" | "In Progress" | "Done" | "Revised";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type Priority = "Low" | "Medium" | "High";

export interface Topic {
  id: string;
  name: string;
  subject: string;
  filesAndMedia: string;
  videoLink: string;
  universityLecturer: string;
  amboss: string;
  notes: string;
  status: Status;
  difficultyLevel: Difficulty;
  priority: Priority;
  from: string;
  estimatedMinutes?: number;
}

export const DEFAULT_TOPIC: Omit<Topic, "id" | "subject"> = {
  name: "",
  filesAndMedia: "",
  videoLink: "",
  universityLecturer: "",
  amboss: "",
  notes: "",
  status: "Not Started",
  difficultyLevel: "Medium",
  priority: "Medium",
  from: "",
  estimatedMinutes: 0,
};

export function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

const SCHEDULE_START_KEY = "schedule-start-date";
const SCHEDULE_END_KEY = "schedule-end-date";
const SCHEDULE_SPACING_KEY = "schedule-spacing-days";
const WEIGHT_BY_DIFFICULTY_KEY = "weight-by-difficulty";
const STUDY_ACTIVITY_KEY = "study-activity";
const LAST_BACKUP_KEY = "last-backup-at";

export function getScheduleStartDate(): Date {
  try {
    const stored = localStorage.getItem(SCHEDULE_START_KEY);
    if (stored) {
      const d = new Date(stored);
      if (!isNaN(d.getTime())) return d;
    }
  } catch {}
  return new Date();
}

export function setScheduleStartDate(date: Date): void {
  localStorage.setItem(SCHEDULE_START_KEY, date.toISOString());
}

export function getScheduleEndDate(startDate: Date): Date {
  try {
    const stored = localStorage.getItem(SCHEDULE_END_KEY);
    if (stored) {
      const d = new Date(stored);
      if (!isNaN(d.getTime()) && d >= startDate) return d;
    }
  } catch {}
  return new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
}

export function setScheduleEndDate(date: Date): void {
  localStorage.setItem(SCHEDULE_END_KEY, date.toISOString());
}

export function getScheduleWindowDays(startDate: Date, endDate?: Date): number {
  const end = endDate ?? getScheduleEndDate(startDate);
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.floor((end.getTime() - startDate.getTime()) / msPerDay) + 1;
  return Math.max(Math.min(days, 365), 1);
}

export function getSpacingDays(): number {
  try {
    const stored = localStorage.getItem(SCHEDULE_SPACING_KEY);
    if (stored) {
      const n = Number(stored);
      if (!isNaN(n) && n > 0) return n;
    }
  } catch {}
  return 14;
}

export function setSpacingDays(days: number): void {
  localStorage.setItem(SCHEDULE_SPACING_KEY, String(days));
}

export function getWeightByDifficulty(): boolean {
  try {
    return localStorage.getItem(WEIGHT_BY_DIFFICULTY_KEY) === "true";
  } catch {}
  return false;
}

export function setWeightByDifficulty(val: boolean): void {
  localStorage.setItem(WEIGHT_BY_DIFFICULTY_KEY, val ? "true" : "false");
}

export function writeStudyActivity(date?: Date): void {
  try {
    const d = date ?? new Date();
    const key = isoDate(d);
    const raw = localStorage.getItem(STUDY_ACTIVITY_KEY);
    const log: Record<string, boolean> = raw ? JSON.parse(raw) : {};
    log[key] = true;
    localStorage.setItem(STUDY_ACTIVITY_KEY, JSON.stringify(log));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("study-activity-updated"));
    }
  } catch {}
}

export function computeStreak(): number {
  try {
    const raw = localStorage.getItem(STUDY_ACTIVITY_KEY);
    if (!raw) return 0;
    const log: Record<string, boolean> = JSON.parse(raw);
    const today = new Date();
    let streak = 0;
    for (let i = 0; i < 366; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = isoDate(d);
      if (log[key]) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  } catch {}
  return 0;
}

export function getStudyActivityLog(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STUDY_ACTIVITY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function getLastBackupAt(): Date | null {
  try {
    const stored = localStorage.getItem(LAST_BACKUP_KEY);
    if (stored) {
      const d = new Date(stored);
      if (!isNaN(d.getTime())) return d;
    }
  } catch {}
  return null;
}

export function formatStartDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const PRIORITY_ORDER: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
const DIFFICULTY_ORDER: Record<Difficulty, number> = { Hard: 0, Medium: 1, Easy: 2 };

const SUBJECT_SCHEDULE_ORDER: Record<string, number> = {
  family: 0,
};
function subjectScheduleOrder(storageKey: string): number {
  return SUBJECT_SCHEDULE_ORDER[storageKey] ?? 1;
}

export const NOTION_HEADERS = [
  "Name",
  "Subject",
  "Parent Subject",
  "Files and Media",
  "Video Link",
  "University Lecturer",
  "Amboss",
  "First Study Date",
  "Second Study Date",
  "Notes",
  "Status",
  "Difficulty Level",
  "Priority",
  "From",
  "Est. Minutes",
];

function csvRow(cells: string[]): string {
  return cells.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",");
}

function assignDates(
  topics: Topic[],
  startDate: Date,
  daysWindow: number,
  spacing: number = 14,
): { topic: Topic; firstDate: Date; secondDate: Date }[] {
  const n = topics.length;
  return topics.map((topic, i) => {
    const dayOffset =
      n <= daysWindow
        ? i
        : Math.floor((i / n) * daysWindow);

    const firstDate = new Date(startDate);
    firstDate.setDate(startDate.getDate() + Math.min(dayOffset, daysWindow - 1));

    const secondDate = new Date(firstDate);
    secondDate.setDate(firstDate.getDate() + spacing);

    return { topic, firstDate, secondDate };
  });
}

export interface ScheduledItem {
  topic: Topic;
  subjectLabel: string;
  parentLabel: string;
  storageKey: string;
  firstDate: Date;
  secondDate: Date;
}

export function computeSchedule(
  groups: SubjectGroup[],
  topicsMap: Record<string, Topic[]>,
  startDate?: Date,
  endDate?: Date,
  spacing?: number,
  weightByDifficulty?: boolean,
): ScheduledItem[] {
  const allEntries: {
    topic: Topic;
    subjectLabel: string;
    parentLabel: string;
    storageKey: string;
    priorityOrder: number;
    difficultyOrder: number;
    groupIndex: number;
  }[] = [];

  groups.forEach((group, gi) => {
    (topicsMap[group.storageKey] ?? []).forEach(topic => {
      allEntries.push({
        topic,
        subjectLabel: group.subjectLabel,
        parentLabel: group.parentLabel,
        storageKey: group.storageKey,
        priorityOrder: PRIORITY_ORDER[topic.priority],
        difficultyOrder: DIFFICULTY_ORDER[topic.difficultyLevel],
        groupIndex: gi,
      });
    });
  });

  if (allEntries.length === 0) return [];

  const useWeight = weightByDifficulty ?? getWeightByDifficulty();

  allEntries.sort((a, b) => {
    const sa = subjectScheduleOrder(a.storageKey);
    const sb = subjectScheduleOrder(b.storageKey);
    if (sa !== sb) return sa - sb;
    if (a.priorityOrder !== b.priorityOrder) return a.priorityOrder - b.priorityOrder;
    if (useWeight && a.difficultyOrder !== b.difficultyOrder) return a.difficultyOrder - b.difficultyOrder;
    if (a.groupIndex !== b.groupIndex) return a.groupIndex - b.groupIndex;
    return a.topic.name.localeCompare(b.topic.name);
  });

  const start = startDate ?? getScheduleStartDate();
  const end = endDate ?? getScheduleEndDate(start);
  const sp = spacing ?? getSpacingDays();
  const scheduled = assignDates(allEntries.map(e => e.topic), start, getScheduleWindowDays(start, end), sp);
  return scheduled.map(({ topic, firstDate, secondDate }, i) => ({
    topic,
    subjectLabel: allEntries[i].subjectLabel,
    parentLabel: allEntries[i].parentLabel,
    storageKey: allEntries[i].storageKey,
    firstDate,
    secondDate,
  }));
}

export function generateSubjectCSV(topics: Topic[], subjectLabel: string, parentLabel: string, endDate?: Date, spacing?: number): string {
  if (topics.length === 0) return "";

  const sorted = [...topics].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  const s = getScheduleStartDate();
  const e = endDate ?? getScheduleEndDate(s);
  const sp = spacing ?? getSpacingDays();
  const scheduled = assignDates(sorted, s, getScheduleWindowDays(s, e), sp);

  const rows = scheduled.map(({ topic, firstDate, secondDate }) =>
    csvRow([
      topic.name,
      subjectLabel,
      parentLabel,
      topic.filesAndMedia,
      topic.videoLink,
      topic.universityLecturer,
      topic.amboss,
      isoDate(firstDate),
      isoDate(secondDate),
      topic.notes,
      topic.status,
      topic.difficultyLevel,
      topic.priority,
      topic.from,
      String(topic.estimatedMinutes ?? 0),
    ])
  );

  return [csvRow(NOTION_HEADERS), ...rows].join("\n");
}

export interface SubjectGroup {
  parentLabel: string;
  subjectLabel: string;
  storageKey: string;
}

export function generateGroupCSV(
  groups: SubjectGroup[],
  parentLabel: string,
  topicsMap: Record<string, Topic[]>,
  endDate?: Date,
  spacing?: number,
  weightByDifficulty?: boolean,
): string {
  const entries: {
    topic: Topic;
    subjectLabel: string;
    storageKey: string;
    priorityOrder: number;
    difficultyOrder: number;
    groupIndex: number;
  }[] = [];

  groups.forEach((group, gi) => {
    const topics = topicsMap[group.storageKey] ?? [];
    topics.forEach(topic => {
      entries.push({
        topic,
        subjectLabel: group.subjectLabel,
        storageKey: group.storageKey,
        priorityOrder: PRIORITY_ORDER[topic.priority],
        difficultyOrder: DIFFICULTY_ORDER[topic.difficultyLevel],
        groupIndex: gi,
      });
    });
  });

  if (entries.length === 0) return "";

  const useWeight = weightByDifficulty ?? getWeightByDifficulty();

  entries.sort((a, b) => {
    const sa = subjectScheduleOrder(a.storageKey);
    const sb = subjectScheduleOrder(b.storageKey);
    if (sa !== sb) return sa - sb;
    if (a.priorityOrder !== b.priorityOrder) return a.priorityOrder - b.priorityOrder;
    if (useWeight && a.difficultyOrder !== b.difficultyOrder) return a.difficultyOrder - b.difficultyOrder;
    if (a.groupIndex !== b.groupIndex) return a.groupIndex - b.groupIndex;
    return a.topic.name.localeCompare(b.topic.name);
  });

  const s = getScheduleStartDate();
  const e = endDate ?? getScheduleEndDate(s);
  const sp = spacing ?? getSpacingDays();
  const scheduled = assignDates(entries.map(e => e.topic), s, getScheduleWindowDays(s, e), sp);

  const rows = scheduled.map(({ topic, firstDate, secondDate }, i) => {
    const entry = entries[i];
    return csvRow([
      topic.name,
      entry.subjectLabel,
      parentLabel,
      topic.filesAndMedia,
      topic.videoLink,
      topic.universityLecturer,
      topic.amboss,
      isoDate(firstDate),
      isoDate(secondDate),
      topic.notes,
      topic.status,
      topic.difficultyLevel,
      topic.priority,
      topic.from,
      String(topic.estimatedMinutes ?? 0),
    ]);
  });

  return [csvRow(NOTION_HEADERS), ...rows].join("\n");
}

export function generateAllSubjectsCSV(
  groups: SubjectGroup[],
  topicsMap: Record<string, Topic[]>,
  endDate?: Date,
  spacing?: number,
  weightByDifficulty?: boolean,
): string {
  const start = getScheduleStartDate();

  const allEntries: {
    topic: Topic;
    subjectLabel: string;
    parentLabel: string;
    storageKey: string;
    priorityOrder: number;
    difficultyOrder: number;
    groupIndex: number;
  }[] = [];

  groups.forEach((group, gi) => {
    const topics = topicsMap[group.storageKey] ?? [];
    topics.forEach(topic => {
      allEntries.push({
        topic,
        subjectLabel: group.subjectLabel,
        parentLabel: group.parentLabel,
        storageKey: group.storageKey,
        priorityOrder: PRIORITY_ORDER[topic.priority],
        difficultyOrder: DIFFICULTY_ORDER[topic.difficultyLevel],
        groupIndex: gi,
      });
    });
  });

  if (allEntries.length === 0) return "";

  const useWeight = weightByDifficulty ?? getWeightByDifficulty();

  allEntries.sort((a, b) => {
    const sa = subjectScheduleOrder(a.storageKey);
    const sb = subjectScheduleOrder(b.storageKey);
    if (sa !== sb) return sa - sb;
    if (a.priorityOrder !== b.priorityOrder) return a.priorityOrder - b.priorityOrder;
    if (useWeight && a.difficultyOrder !== b.difficultyOrder) return a.difficultyOrder - b.difficultyOrder;
    if (a.groupIndex !== b.groupIndex) return a.groupIndex - b.groupIndex;
    return a.topic.name.localeCompare(b.topic.name);
  });

  const end = endDate ?? getScheduleEndDate(start);
  const sp = spacing ?? getSpacingDays();
  const scheduled = assignDates(
    allEntries.map(e => e.topic),
    start,
    getScheduleWindowDays(start, end),
    sp,
  );

  const rows = scheduled.map(({ topic, firstDate, secondDate }, i) => {
    const entry = allEntries[i];
    return csvRow([
      topic.name,
      entry.subjectLabel,
      entry.parentLabel,
      topic.filesAndMedia,
      topic.videoLink,
      topic.universityLecturer,
      topic.amboss,
      isoDate(firstDate),
      isoDate(secondDate),
      topic.notes,
      topic.status,
      topic.difficultyLevel,
      topic.priority,
      topic.from,
      String(topic.estimatedMinutes ?? 0),
    ]);
  });

  return [csvRow(NOTION_HEADERS), ...rows].join("\n");
}

export interface SeparatedCSV {
  filename: string;
  csv: string;
  parentLabel: string;
  topicCount: number;
}

export function generateSeparatedCSVs(
  groups: SubjectGroup[],
  topicsMap: Record<string, Topic[]>,
  endDate?: Date,
  spacing?: number,
  weightByDifficulty?: boolean,
): SeparatedCSV[] {
  const start = getScheduleStartDate();

  const allEntries: {
    topic: Topic;
    subjectLabel: string;
    parentLabel: string;
    storageKey: string;
    priorityOrder: number;
    difficultyOrder: number;
    groupIndex: number;
  }[] = [];

  groups.forEach((group, gi) => {
    const topics = topicsMap[group.storageKey] ?? [];
    topics.forEach(topic => {
      allEntries.push({
        topic,
        subjectLabel: group.subjectLabel,
        parentLabel: group.parentLabel,
        storageKey: group.storageKey,
        priorityOrder: PRIORITY_ORDER[topic.priority],
        difficultyOrder: DIFFICULTY_ORDER[topic.difficultyLevel],
        groupIndex: gi,
      });
    });
  });

  if (allEntries.length === 0) return [];

  const useWeight = weightByDifficulty ?? getWeightByDifficulty();

  allEntries.sort((a, b) => {
    const sa = subjectScheduleOrder(a.storageKey);
    const sb = subjectScheduleOrder(b.storageKey);
    if (sa !== sb) return sa - sb;
    if (a.priorityOrder !== b.priorityOrder) return a.priorityOrder - b.priorityOrder;
    if (useWeight && a.difficultyOrder !== b.difficultyOrder) return a.difficultyOrder - b.difficultyOrder;
    if (a.groupIndex !== b.groupIndex) return a.groupIndex - b.groupIndex;
    return a.topic.name.localeCompare(b.topic.name);
  });

  const end = endDate ?? getScheduleEndDate(start);
  const sp = spacing ?? getSpacingDays();
  const scheduled = assignDates(allEntries.map(e => e.topic), start, getScheduleWindowDays(start, end), sp);

  const byKey = new Map<string, { topic: Topic; subjectLabel: string; parentLabel: string; firstDate: Date; secondDate: Date }[]>();

  scheduled.forEach(({ topic, firstDate, secondDate }, i) => {
    const entry = allEntries[i];
    const key = entry.storageKey;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push({ topic, subjectLabel: entry.subjectLabel, parentLabel: entry.parentLabel, firstDate, secondDate });
  });

  const result: SeparatedCSV[] = [];

  groups.forEach(group => {
    const entries = byKey.get(group.storageKey);
    if (!entries || entries.length === 0) return;

    const rows = entries.map(({ topic, subjectLabel, parentLabel, firstDate, secondDate }) =>
      csvRow([
        topic.name,
        subjectLabel,
        parentLabel,
        topic.filesAndMedia,
        topic.videoLink,
        topic.universityLecturer,
        topic.amboss,
        isoDate(firstDate),
        isoDate(secondDate),
        topic.notes,
        topic.status,
        topic.difficultyLevel,
        topic.priority,
        topic.from,
        String(topic.estimatedMinutes ?? 0),
      ])
    );

    result.push({
      filename: `${group.subjectLabel.toLowerCase().replace(/\s/g, "-")}-${start.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toLowerCase().replace(/\s/g, "-")}.csv`,
      csv: [csvRow(NOTION_HEADERS), ...rows].join("\n"),
      parentLabel: group.subjectLabel,
      topicCount: entries.length,
    });
  });

  return result;
}

export function downloadCSV(content: string, filename: string) {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadZip(files: SeparatedCSV[], zipName: string): Promise<void> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  files.forEach(({ filename, csv }) => {
    zip.file(filename, "\uFEFF" + csv);
  });
  const blob = await zip.generateAsync({ type: "blob", mimeType: "application/zip" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = zipName;
  link.click();
  URL.revokeObjectURL(url);
}

export const STATUS_COLORS: Record<Status, string> = {
  "Not Started": "bg-gray-100 text-gray-600",
  "In Progress": "bg-yellow-100 text-yellow-700",
  "Done": "bg-green-100 text-green-700",
  "Revised": "bg-blue-100 text-blue-700",
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  Low: "bg-gray-100 text-gray-600",
  Medium: "bg-yellow-100 text-yellow-700",
  High: "bg-red-100 text-red-700",
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  Easy: "bg-green-100 text-green-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Hard: "bg-red-100 text-red-700",
};

export interface BackupData {
  version: 1;
  exportedAt: string;
  scheduleStartDate: string | null;
  scheduleEndDate?: string | null;
  scheduleSpacingDays?: number | null;
  topics: Record<string, Topic[]>;
}

export function exportBackup(
  groups: SubjectGroup[],
  topicsMap: Record<string, Topic[]>,
): void {
  const spacingRaw = localStorage.getItem(SCHEDULE_SPACING_KEY);
  const data: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    scheduleStartDate: localStorage.getItem(SCHEDULE_START_KEY),
    scheduleEndDate: localStorage.getItem(SCHEDULE_END_KEY),
    scheduleSpacingDays: spacingRaw !== null ? Number(spacingRaw) : null,
    topics: {},
  };
  groups.forEach(g => {
    data.topics[g.storageKey] = topicsMap[g.storageKey] ?? [];
  });
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `study-planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  try {
    localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
  } catch {}
}

export function importBackup(json: string): { ok: boolean; message: string; data?: BackupData } {
  try {
    const data: BackupData = JSON.parse(json);
    if (data.version !== 1 || !data.topics || typeof data.topics !== "object") {
      return { ok: false, message: "Invalid backup file format." };
    }
    return { ok: true, message: "Backup restored successfully.", data };
  } catch {
    return { ok: false, message: "Could not read backup file — it may be corrupted." };
  }
}

export const ALL_SUBJECT_GROUPS: SubjectGroup[] = [
  { parentLabel: "Sub Medicine", subjectLabel: "Dermatology", storageKey: "dermatology" },
  { parentLabel: "Sub Medicine", subjectLabel: "Family", storageKey: "family" },
  { parentLabel: "Sub Medicine", subjectLabel: "Emergency", storageKey: "emergency" },
  { parentLabel: "Sub Medicine", subjectLabel: "Forensic", storageKey: "forensic" },
  { parentLabel: "Sub Medicine", subjectLabel: "Radiology", storageKey: "radiology" },
  { parentLabel: "Psychiatric", subjectLabel: "Psychiatric", storageKey: "psychiatric" },
  { parentLabel: "Sub Surgery", subjectLabel: "ENT", storageKey: "ent" },
  { parentLabel: "Sub Surgery", subjectLabel: "Ophthalmology", storageKey: "ophthalmology" },
  { parentLabel: "Sub Surgery", subjectLabel: "Orthopedic", storageKey: "orthopedic" },
  { parentLabel: "Sub Surgery", subjectLabel: "Neurosurgery", storageKey: "neurosurgery" },
  { parentLabel: "Sub Surgery", subjectLabel: "Urology", storageKey: "urology" },
  { parentLabel: "Pediatric", subjectLabel: "Pediatric", storageKey: "pediatric" },
  { parentLabel: "Gynecology", subjectLabel: "Gynecology", storageKey: "gynecology" },
  { parentLabel: "Gynecology", subjectLabel: "Obstetric", storageKey: "obstetric" },
];
