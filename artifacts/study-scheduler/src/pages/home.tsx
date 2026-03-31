import { useState, useEffect } from "react";
import { PlusCircle, Trash2, Download, BookOpen, ChevronDown, ChevronUp, Edit2, X, Check, FileText, Calendar, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Status = "Not Started" | "In Progress" | "Done" | "Revised";
type Difficulty = "Easy" | "Medium" | "Hard";
type Priority = "Low" | "Medium" | "High";
type SubMedicine = "Dermatology" | "Emergency" | "Radiology" | "Family" | "Forensic";

interface Topic {
  id: string;
  name: string;
  subMedicine: SubMedicine;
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

const SUB_MEDICINES: SubMedicine[] = ["Dermatology", "Emergency", "Radiology", "Family", "Forensic"];

const SUBJECT_COLORS: Record<SubMedicine, { bg: string; text: string; border: string; badge: string }> = {
  Dermatology: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", badge: "bg-rose-100 text-rose-700" },
  Emergency: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", badge: "bg-orange-100 text-orange-700" },
  Radiology: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", badge: "bg-blue-100 text-blue-700" },
  Family: { bg: "bg-green-50", text: "text-green-700", border: "border-green-200", badge: "bg-green-100 text-green-700" },
  Forensic: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200", badge: "bg-purple-100 text-purple-700" },
};

const SUBJECT_ICONS: Record<SubMedicine, string> = {
  Dermatology: "🤚",
  Emergency: "🚨",
  Radiology: "🦴",
  Family: "👨‍👩‍👧",
  Forensic: "👽",
};

const STATUS_COLORS: Record<Status, string> = {
  "Not Started": "bg-gray-100 text-gray-600",
  "In Progress": "bg-yellow-100 text-yellow-700",
  "Done": "bg-green-100 text-green-700",
  "Revised": "bg-blue-100 text-blue-700",
};

const PRIORITY_COLORS: Record<Priority, string> = {
  Low: "bg-gray-100 text-gray-600",
  Medium: "bg-yellow-100 text-yellow-700",
  High: "bg-red-100 text-red-700",
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  Easy: "bg-green-100 text-green-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Hard: "bg-red-100 text-red-700",
};

const DEFAULT_TOPIC: Omit<Topic, "id" | "subMedicine"> = {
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

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function generateScheduleCSV(topics: Topic[]): string {
  if (topics.length === 0) return "";

  const startDate = new Date(2026, 3, 1);

  const sorted = [...topics].sort((a, b) => {
    const pOrder: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
    const subOrder: Record<SubMedicine, number> = { Dermatology: 0, Emergency: 1, Radiology: 2, Family: 3, Forensic: 4 };
    if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
    return subOrder[a.subMedicine] - subOrder[b.subMedicine];
  });

  const headers = [
    "Topic Name",
    "Sub-medicine",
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
  const interval = topicsCount <= daysInMonth ? 1 : Math.ceil(topicsCount / daysInMonth);

  const rows = sorted.map((topic, index) => {
    const dayOffset = Math.floor(index / Math.max(1, Math.ceil(topicsCount / daysInMonth)));
    const firstStudyDate = new Date(startDate);
    firstStudyDate.setDate(startDate.getDate() + Math.min(dayOffset, daysInMonth - 1));

    const secondStudyDate = new Date(firstStudyDate);
    secondStudyDate.setDate(firstStudyDate.getDate() + 14);

    const cells = [
      topic.name,
      topic.subMedicine,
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

function downloadCSV(content: string, filename: string) {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

interface TopicFormProps {
  initial: Partial<Topic>;
  subMedicine: SubMedicine;
  onSave: (topic: Omit<Topic, "id">) => void;
  onClose: () => void;
}

function TopicForm({ initial, subMedicine, onSave, onClose }: TopicFormProps) {
  const [form, setForm] = useState<Omit<Topic, "id">>({
    ...DEFAULT_TOPIC,
    subMedicine,
    ...initial,
  });

  const update = (field: keyof typeof form, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    onSave(form);
  };

  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <span>{SUBJECT_ICONS[subMedicine]}</span>
          <span>{initial.name ? "Edit Topic" : "Add Topic"} — {subMedicine}</span>
        </DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-4 py-2">
        <div>
          <Label htmlFor="topic-name">Topic Name *</Label>
          <Input
            id="topic-name"
            data-testid="input-topic-name"
            placeholder="e.g. Acne Vulgaris"
            value={form.name}
            onChange={e => update("name", e.target.value)}
            className="mt-1"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="topic-status">Status</Label>
            <Select value={form.status} onValueChange={v => update("status", v)}>
              <SelectTrigger id="topic-status" className="mt-1" data-testid="select-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Not Started", "In Progress", "Done", "Revised"] as Status[]).map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="topic-priority">Priority</Label>
            <Select value={form.priority} onValueChange={v => update("priority", v)}>
              <SelectTrigger id="topic-priority" className="mt-1" data-testid="select-priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Low", "Medium", "High"] as Priority[]).map(p => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="topic-difficulty">Difficulty Level</Label>
            <Select value={form.difficultyLevel} onValueChange={v => update("difficultyLevel", v)}>
              <SelectTrigger id="topic-difficulty" className="mt-1" data-testid="select-difficulty">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Easy", "Medium", "Hard"] as Difficulty[]).map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="topic-lecturer">University Lecturer</Label>
            <Input
              id="topic-lecturer"
              data-testid="input-lecturer"
              placeholder="Dr. Smith"
              value={form.universityLecturer}
              onChange={e => update("universityLecturer", e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="topic-files">Files and Media (URL/link)</Label>
          <Input
            id="topic-files"
            data-testid="input-files"
            placeholder="https://notability.com/..."
            value={form.filesAndMedia}
            onChange={e => update("filesAndMedia", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="topic-video">Video Link</Label>
          <Input
            id="topic-video"
            data-testid="input-video"
            placeholder="https://youtube.com/..."
            value={form.videoLink}
            onChange={e => update("videoLink", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="topic-amboss">Amboss Link</Label>
          <Input
            id="topic-amboss"
            data-testid="input-amboss"
            placeholder="https://amboss.com/..."
            value={form.amboss}
            onChange={e => update("amboss", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="topic-from">From (Source)</Label>
          <Input
            id="topic-from"
            data-testid="input-from"
            placeholder="Lecture / Textbook / Online"
            value={form.from}
            onChange={e => update("from", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="topic-notes">Notes</Label>
          <Textarea
            id="topic-notes"
            data-testid="input-notes"
            placeholder="Any additional notes..."
            value={form.notes}
            onChange={e => update("notes", e.target.value)}
            className="mt-1"
            rows={3}
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} data-testid="button-cancel">
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={!form.name.trim()}
          data-testid="button-save-topic"
        >
          <Check className="w-4 h-4 mr-2" />
          Save Topic
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

interface SubjectSectionProps {
  subject: SubMedicine;
  topics: Topic[];
  onAddTopic: (topic: Topic) => void;
  onEditTopic: (topic: Topic) => void;
  onDeleteTopic: (id: string) => void;
}

function SubjectSection({ subject, topics, onAddTopic, onEditTopic, onDeleteTopic }: SubjectSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const colors = SUBJECT_COLORS[subject];

  const handleSave = (data: Omit<Topic, "id">) => {
    if (editingTopic) {
      onEditTopic({ ...data, id: editingTopic.id });
    } else {
      onAddTopic({ ...data, id: generateId() });
    }
    setDialogOpen(false);
    setEditingTopic(null);
  };

  const openEdit = (topic: Topic) => {
    setEditingTopic(topic);
    setDialogOpen(true);
  };

  return (
    <div className={`rounded-xl border ${colors.border} overflow-hidden shadow-sm`}>
      <div
        className={`flex items-center justify-between px-5 py-4 cursor-pointer ${colors.bg} hover:opacity-90 transition-opacity`}
        onClick={() => setExpanded(e => !e)}
        data-testid={`section-${subject.toLowerCase()}`}
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">{SUBJECT_ICONS[subject]}</span>
          <div>
            <h2 className={`font-semibold text-lg ${colors.text}`}>{subject}</h2>
            <p className="text-sm text-muted-foreground">{topics.length} topic{topics.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className={`${colors.text} hover:${colors.bg}`}
            onClick={e => { e.stopPropagation(); setEditingTopic(null); setDialogOpen(true); }}
            data-testid={`button-add-topic-${subject.toLowerCase()}`}
          >
            <PlusCircle className="w-4 h-4 mr-1" />
            Add Topic
          </Button>
          {expanded ? <ChevronUp className={`w-4 h-4 ${colors.text}`} /> : <ChevronDown className={`w-4 h-4 ${colors.text}`} />}
        </div>
      </div>

      {expanded && (
        <div className="bg-white">
          {topics.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
              <BookOpen className="w-8 h-8 opacity-30" />
              <p className="text-sm">No topics yet. Click "Add Topic" to get started.</p>
            </div>
          ) : (
            <div className="divide-y">
              {topics.map(topic => (
                <div
                  key={topic.id}
                  className="flex items-start justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                  data-testid={`row-topic-${topic.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-foreground truncate">{topic.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[topic.status]}`}>
                        {topic.status}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[topic.priority]}`}>
                        {topic.priority}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${DIFFICULTY_COLORS[topic.difficultyLevel]}`}>
                        {topic.difficultyLevel}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {topic.universityLecturer && <span>Dr. {topic.universityLecturer}</span>}
                      {topic.from && <span>From: {topic.from}</span>}
                      {topic.filesAndMedia && (
                        <a href={topic.filesAndMedia} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate max-w-[120px]" onClick={e => e.stopPropagation()}>
                          Files
                        </a>
                      )}
                      {topic.videoLink && (
                        <a href={topic.videoLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline" onClick={e => e.stopPropagation()}>
                          Video
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-3 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-primary"
                      onClick={() => openEdit(topic)}
                      data-testid={`button-edit-${topic.id}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => onDeleteTopic(topic.id)}
                      data-testid={`button-delete-${topic.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={open => { setDialogOpen(open); if (!open) setEditingTopic(null); }}>
        {dialogOpen && (
          <TopicForm
            initial={editingTopic ?? { subMedicine: subject }}
            subMedicine={subject}
            onSave={handleSave}
            onClose={() => { setDialogOpen(false); setEditingTopic(null); }}
          />
        )}
      </Dialog>
    </div>
  );
}

export default function Home() {
  const [topics, setTopics] = useState<Topic[]>(() => {
    try {
      const saved = localStorage.getItem("study-scheduler-topics");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("study-scheduler-topics", JSON.stringify(topics));
  }, [topics]);

  const addTopic = (topic: Topic) => setTopics(prev => [...prev, topic]);
  const editTopic = (topic: Topic) => setTopics(prev => prev.map(t => t.id === topic.id ? topic : t));
  const deleteTopic = (id: string) => setTopics(prev => prev.filter(t => t.id !== id));

  const handleExport = () => {
    const csv = generateScheduleCSV(topics);
    if (!csv) return;
    downloadCSV(csv, "sub-medicine-revision-schedule-april-2026.csv");
  };

  const totalTopics = topics.length;
  const notStarted = topics.filter(t => t.status === "Not Started").length;
  const highPriority = topics.filter(t => t.priority === "High").length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-6 h-6 text-primary" />
                <h1 className="text-2xl font-bold text-foreground">Sub-Medicine Study Scheduler</h1>
              </div>
              <p className="text-muted-foreground text-sm">
                Add your topics across all 5 sub-medicine subjects, then generate your 1-month revision schedule for April 2026.
              </p>
            </div>
            <Button
              onClick={handleExport}
              disabled={totalTopics === 0}
              className="shrink-0"
              data-testid="button-export-csv"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-lg border bg-card p-4 shadow-sm" data-testid="stat-total-topics">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total Topics</p>
              <p className="text-3xl font-bold text-foreground mt-1">{totalTopics}</p>
            </div>
            <div className="rounded-lg border bg-card p-4 shadow-sm" data-testid="stat-not-started">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Not Started</p>
              <p className="text-3xl font-bold text-gray-500 mt-1">{notStarted}</p>
            </div>
            <div className="rounded-lg border bg-card p-4 shadow-sm" data-testid="stat-high-priority">
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">High Priority</p>
              <p className="text-3xl font-bold text-red-500 mt-1">{highPriority}</p>
            </div>
          </div>
        </div>

        {totalTopics > 0 && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 flex items-start gap-3">
            <Calendar className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <div className="text-sm text-blue-700">
              <strong>Schedule preview:</strong> {totalTopics} topics will be distributed across April 2026 (April 1–30).
              First Study Dates start April 1. Second Study Dates (revision) are 14 days after each first study.
              Topics are sorted by priority: High first, then Medium, then Low.
            </div>
          </div>
        )}

        <div className="space-y-4">
          {SUB_MEDICINES.map(subject => (
            <SubjectSection
              key={subject}
              subject={subject}
              topics={topics.filter(t => t.subMedicine === subject)}
              onAddTopic={addTopic}
              onEditTopic={editTopic}
              onDeleteTopic={deleteTopic}
            />
          ))}
        </div>

        {totalTopics === 0 && (
          <div className="mt-8 rounded-xl border border-dashed border-border bg-muted/30 py-12 flex flex-col items-center gap-3 text-muted-foreground">
            <FileText className="w-10 h-10 opacity-30" />
            <p className="font-medium">No topics added yet</p>
            <p className="text-sm text-center max-w-sm">
              Add topics to each subject using the "Add Topic" button in each section, then click "Export CSV" to download your 1-month revision schedule.
            </p>
          </div>
        )}

        {totalTopics > 0 && (
          <div className="mt-6 flex justify-center">
            <Button
              size="lg"
              onClick={handleExport}
              className="px-8"
              data-testid="button-export-csv-bottom"
            >
              <Download className="w-5 h-5 mr-2" />
              Generate &amp; Download Revision Schedule (CSV)
            </Button>
          </div>
        )}

        <div className="mt-8 rounded-lg border bg-card p-4 shadow-sm">
          <h3 className="font-semibold text-sm text-foreground mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-primary" />
            CSV Format
          </h3>
          <p className="text-xs text-muted-foreground mb-2">
            The exported CSV matches your Notion template with these columns:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {["Topic Name", "Sub-medicine", "Files and Media", "Video Link", "University Lecturer", "Amboss", "First Study Date", "Second Study Date", "Notes", "Status", "Difficulty Level", "Priority", "From"].map(col => (
              <span key={col} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground font-medium">
                {col}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
