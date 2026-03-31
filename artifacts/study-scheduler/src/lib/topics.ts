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
};

export function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function loadTopics(key: string): Topic[] {
  try {
    const saved = localStorage.getItem(`topics-${key}`);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function saveTopics(key: string, topics: Topic[]): void {
  localStorage.setItem(`topics-${key}`, JSON.stringify(topics));
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function generateScheduleCSV(topics: Topic[], subjectLabel: string): string {
  if (topics.length === 0) return "";

  const startDate = new Date(2026, 3, 1);

  const sorted = [...topics].sort((a, b) => {
    const pOrder: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
    return pOrder[a.priority] - pOrder[b.priority];
  });

  const headers = [
    "Topic Name",
    "Subject",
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
  ];

  const daysInMonth = 30;
  const topicsCount = sorted.length;

  const rows = sorted.map((topic, index) => {
    const dayOffset = topicsCount <= daysInMonth
      ? index
      : Math.floor((index / topicsCount) * daysInMonth);

    const firstStudyDate = new Date(startDate);
    firstStudyDate.setDate(startDate.getDate() + Math.min(dayOffset, daysInMonth - 1));

    const secondStudyDate = new Date(firstStudyDate);
    secondStudyDate.setDate(firstStudyDate.getDate() + 14);

    const cells = [
      topic.name,
      subjectLabel,
      topic.filesAndMedia,
      topic.videoLink,
      topic.universityLecturer,
      topic.amboss,
      formatDate(firstStudyDate),
      formatDate(secondStudyDate),
      topic.notes,
      topic.status,
      topic.difficultyLevel,
      topic.priority,
      topic.from,
    ];

    return cells.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",");
  });

  return [headers.map(h => `"${h}"`).join(","), ...rows].join("\n");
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
