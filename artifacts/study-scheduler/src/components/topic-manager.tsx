import { useState, useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PlusCircle, Trash2, Download, Edit2, Check, FileText, Calendar, AlertCircle, Loader2, Search, X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Topic, Status, Difficulty, Priority,
  DEFAULT_TOPIC, generateId,
  generateSubjectCSV, downloadCSV,
  STATUS_COLORS, PRIORITY_COLORS, DIFFICULTY_COLORS,
  NOTION_HEADERS,
  getScheduleStartDate, getScheduleEndDate,
  writeStudyActivity,
} from "@/lib/topics";
import {
  useGetAllTopics,
  useUpsertTopics,
  getGetAllTopicsQueryKey,
} from "@workspace/api-client-react";

const STATUS_CYCLE: Status[] = ["Not Started", "In Progress", "Done", "Revised"];
const PRIORITY_CYCLE: Priority[] = ["High", "Medium", "Low"];
const ALL_STATUSES: Status[] = ["Not Started", "In Progress", "Done", "Revised"];
const ALL_PRIORITIES: Priority[] = ["High", "Medium", "Low"];

function cycleStatus(current: Status): Status {
  const idx = STATUS_CYCLE.indexOf(current);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

function cyclePriority(current: Priority): Priority {
  const idx = PRIORITY_CYCLE.indexOf(current);
  return PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length];
}

interface TopicFormProps {
  initial: Partial<Topic>;
  subject: string;
  onSave: (topic: Omit<Topic, "id">) => void;
  onClose: () => void;
}

function TopicForm({ initial, subject, onSave, onClose }: TopicFormProps) {
  const [form, setForm] = useState<Omit<Topic, "id">>(() => {
    const isNew = !initial.name;
    const defaultStatus = isNew
      ? (() => { try { return (localStorage.getItem("settings-default-status") as Status | null) ?? DEFAULT_TOPIC.status; } catch { return DEFAULT_TOPIC.status; } })()
      : DEFAULT_TOPIC.status;
    const defaultPriority = isNew
      ? (() => { try { return (localStorage.getItem("settings-default-priority") as Priority | null) ?? DEFAULT_TOPIC.priority; } catch { return DEFAULT_TOPIC.priority; } })()
      : DEFAULT_TOPIC.priority;
    return {
      ...DEFAULT_TOPIC,
      status: defaultStatus,
      priority: defaultPriority,
      subject,
      ...initial,
    };
  });

  const update = (field: keyof typeof form, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{initial.name ? "Edit Topic" : `Add Topic — ${subject}`}</DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-4 py-2">
        <div>
          <Label htmlFor="tf-name">Topic Name *</Label>
          <Input
            id="tf-name"
            data-testid="input-topic-name"
            placeholder="e.g. Acne Vulgaris"
            value={form.name}
            onChange={e => update("name", e.target.value)}
            className="mt-1"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="tf-status">Status</Label>
            <Select value={form.status} onValueChange={v => update("status", v)}>
              <SelectTrigger id="tf-status" className="mt-1" data-testid="select-status">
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
            <Label htmlFor="tf-priority">Priority</Label>
            <Select value={form.priority} onValueChange={v => update("priority", v)}>
              <SelectTrigger id="tf-priority" className="mt-1" data-testid="select-priority">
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
            <Label htmlFor="tf-difficulty">Difficulty Level</Label>
            <Select value={form.difficultyLevel} onValueChange={v => update("difficultyLevel", v)}>
              <SelectTrigger id="tf-difficulty" className="mt-1" data-testid="select-difficulty">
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
            <Label htmlFor="tf-est-mins">Est. Study Time (mins)</Label>
            <Input
              id="tf-est-mins"
              type="number"
              min={0}
              max={300}
              placeholder="0"
              value={form.estimatedMinutes ?? 0}
              onChange={e => update("estimatedMinutes", Math.max(0, Math.min(300, Number(e.target.value) || 0)))}
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="tf-lecturer">University Lecturer</Label>
          <Input
            id="tf-lecturer"
            data-testid="input-lecturer"
            placeholder="Dr. Smith"
            value={form.universityLecturer}
            onChange={e => update("universityLecturer", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="tf-files">Files and Media (URL)</Label>
          <Input
            id="tf-files"
            data-testid="input-files"
            placeholder="https://notability.com/..."
            value={form.filesAndMedia}
            onChange={e => update("filesAndMedia", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="tf-video">Video Link</Label>
          <Input
            id="tf-video"
            data-testid="input-video"
            placeholder="https://youtube.com/..."
            value={form.videoLink}
            onChange={e => update("videoLink", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="tf-amboss">Amboss Link</Label>
          <Input
            id="tf-amboss"
            data-testid="input-amboss"
            placeholder="https://amboss.com/..."
            value={form.amboss}
            onChange={e => update("amboss", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="tf-from">From (Source)</Label>
          <Input
            id="tf-from"
            data-testid="input-from"
            placeholder="Lecture / Textbook / Online"
            value={form.from}
            onChange={e => update("from", e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="tf-notes">Notes</Label>
          <Textarea
            id="tf-notes"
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
        <Button variant="outline" onClick={onClose} data-testid="button-cancel">Cancel</Button>
        <Button
          onClick={() => form.name.trim() && onSave(form)}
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

interface TopicManagerProps {
  storageKey: string;
  subjectLabel: string;
  parentLabel: string;
  accentClass?: string;
}

export default function TopicManager({ storageKey, subjectLabel, parentLabel, accentClass = "text-primary" }: TopicManagerProps) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());

  const [searchText, setSearchText] = useState("");
  const [activeStatuses, setActiveStatuses] = useState<Set<Status>>(new Set());
  const [activePriorities, setActivePriorities] = useState<Set<Priority>>(new Set());

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: allTopicsData, isLoading } = useGetAllTopics();
  const topics: Topic[] = (allTopicsData?.topics?.[storageKey] as Topic[] | undefined) ?? [];

  const { mutate: upsertTopics, isPending: isSaving } = useUpsertTopics({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAllTopicsQueryKey() });
      },
    },
  });

  const filteredTopics = useMemo(() => {
    return topics.filter(t => {
      const matchesSearch = searchText === "" || t.name.toLowerCase().includes(searchText.toLowerCase());
      const matchesStatus = activeStatuses.size === 0 || activeStatuses.has(t.status);
      const matchesPriority = activePriorities.size === 0 || activePriorities.has(t.priority);
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [topics, searchText, activeStatuses, activePriorities]);

  const hasActiveFilters = searchText !== "" || activeStatuses.size > 0 || activePriorities.size > 0;

  const toggleStatus = (s: Status) => {
    setActiveStatuses(prev => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s); else next.add(s);
      return next;
    });
  };

  const togglePriority = (p: Priority) => {
    setActivePriorities(prev => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p); else next.add(p);
      return next;
    });
  };

  const clearFilters = () => {
    setSearchText("");
    setActiveStatuses(new Set());
    setActivePriorities(new Set());
  };

  const saveTopicsToServer = useCallback((updated: Topic[]) => {
    upsertTopics({ storageKey, data: { topics: updated } });
  }, [storageKey, upsertTopics]);

  const saveTopicsForRow = useCallback((updated: Topic[], topicId: string) => {
    setSavingIds(prev => new Set(prev).add(topicId));
    upsertTopics(
      { storageKey, data: { topics: updated } },
      {
        onSettled: () => {
          setSavingIds(prev => {
            const next = new Set(prev);
            next.delete(topicId);
            return next;
          });
        },
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAllTopicsQueryKey() });
        },
      },
    );
  }, [storageKey, upsertTopics, queryClient]);

  const addTopic = (data: Omit<Topic, "id">) => {
    const updated = [...topics, { ...data, id: generateId() }];
    saveTopicsToServer(updated);
    if (data.status === "Done" || data.status === "Revised") {
      writeStudyActivity();
    }
    setDialogOpen(false);
  };

  const editTopic = (data: Omit<Topic, "id">) => {
    if (!editingTopic) return;
    const updated = topics.map(t => t.id === editingTopic.id ? { ...data, id: editingTopic.id } : t);
    saveTopicsToServer(updated);
    if (data.status === "Done" || data.status === "Revised") {
      writeStudyActivity();
    }
    setDialogOpen(false);
    setEditingTopic(null);
  };

  const deleteTopic = (id: string) => {
    const updated = topics.filter(t => t.id !== id);
    saveTopicsToServer(updated);
    setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
  };

  const cycleTopicStatus = (topic: Topic) => {
    const newStatus = cycleStatus(topic.status);
    const updated = topics.map(t => t.id === topic.id ? { ...t, status: newStatus } : t);
    saveTopicsForRow(updated, topic.id);
    if (newStatus === "Done" || newStatus === "Revised") {
      writeStudyActivity();
    }
  };

  const cycleTopicPriority = (topic: Topic) => {
    const updated = topics.map(t => t.id === topic.id ? { ...t, priority: cyclePriority(t.priority) } : t);
    saveTopicsForRow(updated, topic.id);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(filteredTopics.map(t => t.id)));
  const deselectAll = () => setSelectedIds(new Set());

  const applyBulkStatus = (status: Status) => {
    const updated = topics.map(t => selectedIds.has(t.id) ? { ...t, status } : t);
    upsertTopics(
      { storageKey, data: { topics: updated } },
      { onSuccess: () => setSelectedIds(new Set()) },
    );
    if (status === "Done" || status === "Revised") {
      writeStudyActivity();
    }
  };

  const applyBulkPriority = (priority: Priority) => {
    const updated = topics.map(t => selectedIds.has(t.id) ? { ...t, priority } : t);
    upsertTopics(
      { storageKey, data: { topics: updated } },
      { onSuccess: () => setSelectedIds(new Set()) },
    );
  };

  const handleExport = () => {
    const csv = generateSubjectCSV(topics, subjectLabel, parentLabel);
    if (!csv) return;
    const subjectSlug = subjectLabel.toLowerCase().replace(/\s+/g, "-");
    const start = getScheduleStartDate();
    const dateSlug = start.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      .toLowerCase()
      .replace(/\s+/g, "-");
    downloadCSV(csv, `${subjectSlug}-revision-${dateSlug}.csv`);
  };

  const scheduleStart = getScheduleStartDate();
  const scheduleEnd = getScheduleEndDate(scheduleStart);
  const scheduleStartStr = scheduleStart.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const scheduleEndStr = scheduleEnd.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  const notStarted = topics.filter(t => t.status === "Not Started").length;
  const highPriority = topics.filter(t => t.priority === "High").length;

  const totalEstMins = topics.filter(t => t.status === "Not Started" || t.status === "In Progress")
    .reduce((sum, t) => sum + (t.estimatedMinutes ?? 0), 0);
  const estHours = Math.floor(totalEstMins / 60);
  const estMins = totalEstMins % 60;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14 text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading topics…</span>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-lg border bg-card p-3 shadow-sm" data-testid="stat-total">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total Topics</p>
          <p className="text-2xl font-bold text-foreground mt-0.5">{topics.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-3 shadow-sm" data-testid="stat-not-started">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Not Started</p>
          <p className="text-2xl font-bold text-gray-500 mt-0.5">{notStarted}</p>
        </div>
        <div className="rounded-lg border bg-card p-3 shadow-sm" data-testid="stat-high">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">High Priority</p>
          <p className="text-2xl font-bold text-red-500 mt-0.5">{highPriority}</p>
        </div>
      </div>

      {totalEstMins > 0 && (
        <div className="mb-4 rounded-lg border border-violet-200 bg-violet-50 px-4 py-2.5 flex items-center gap-2 text-sm text-violet-700">
          <span className="font-semibold">⏱ Time remaining:</span>
          <span>{estHours > 0 ? `${estHours}h ` : ""}{estMins}m across {topics.filter(t => t.status === "Not Started" || t.status === "In Progress").length} topics</span>
        </div>
      )}

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <Button onClick={() => { setEditingTopic(null); setDialogOpen(true); }} data-testid="button-add-topic" disabled={isSaving}>
          <PlusCircle className="w-4 h-4 mr-2" />
          Add Topic
        </Button>
        <Button
          variant="outline"
          onClick={handleExport}
          disabled={topics.length === 0}
          data-testid="button-export-csv"
        >
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
        {isSaving && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Saving…
          </span>
        )}
      </div>

      {/* Search & filter */}
      {topics.length > 0 && (
        <div className="mb-4 space-y-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search topics…"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              className="pl-8 text-sm h-9"
            />
            {searchText && (
              <button onClick={() => setSearchText("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 flex-wrap items-center">
            <span className="text-[11px] text-muted-foreground font-medium">Status:</span>
            {ALL_STATUSES.map(s => (
              <button
                key={s}
                onClick={() => toggleStatus(s)}
                className={`text-[11px] px-2 py-0.5 rounded-full border font-medium transition-colors ${
                  activeStatuses.has(s)
                    ? STATUS_COLORS[s]
                    : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
                }`}
              >
                {s}
              </button>
            ))}
            <span className="text-[11px] text-muted-foreground font-medium ml-1">Priority:</span>
            {ALL_PRIORITIES.map(p => (
              <button
                key={p}
                onClick={() => togglePriority(p)}
                className={`text-[11px] px-2 py-0.5 rounded-full border font-medium transition-colors ${
                  activePriorities.has(p)
                    ? PRIORITY_COLORS[p]
                    : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
                }`}
              >
                {p}
              </button>
            ))}
            {hasActiveFilters && (
              <button onClick={clearFilters} className="text-[11px] text-primary hover:underline ml-1">
                Clear filters
              </button>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground">
            {hasActiveFilters
              ? `Showing ${filteredTopics.length} of ${topics.length} topics`
              : `${topics.length} topic${topics.length === 1 ? "" : "s"}`}
          </p>
        </div>
      )}

      {topics.length > 0 && (
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 flex items-start gap-2 text-sm text-blue-700">
          <Calendar className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            <strong>{topics.length}</strong> topics spread across <strong>{scheduleStartStr} – {scheduleEndStr}</strong>.
            Dates in <strong>YYYY-MM-DD</strong> format (Notion-ready). Sorted High → Medium → Low priority.
          </span>
        </div>
      )}

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        {topics.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-muted-foreground gap-3">
            <FileText className="w-10 h-10 opacity-25" />
            <p className="font-medium">No topics yet</p>
            <p className="text-sm text-center max-w-xs">Click "Add Topic" to add your first topic for {subjectLabel}.</p>
          </div>
        ) : filteredTopics.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
            <Search className="w-8 h-8 opacity-25" />
            <p className="text-sm font-medium">No topics match your filters</p>
            <button onClick={clearFilters} className="text-xs text-primary hover:underline">Clear filters</button>
          </div>
        ) : (
          <div className="divide-y">
            {filteredTopics.map(topic => (
              <div
                key={topic.id}
                className="flex items-start justify-between px-4 py-3 hover:bg-muted/30 transition-colors"
                data-testid={`row-topic-${topic.id}`}
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(topic.id)}
                    onChange={() => toggleSelect(topic.id)}
                    className="mt-1 rounded border-border shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-foreground">{topic.name}</span>
                      <button
                        type="button"
                        title="Click to cycle status"
                        onClick={() => cycleTopicStatus(topic)}
                        disabled={savingIds.has(topic.id)}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium cursor-pointer hover:opacity-75 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed ${STATUS_COLORS[topic.status]}`}
                        data-testid={`pill-status-${topic.id}`}
                      >
                        {topic.status}
                      </button>
                      <button
                        type="button"
                        title="Click to cycle priority"
                        onClick={() => cycleTopicPriority(topic)}
                        disabled={savingIds.has(topic.id)}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium cursor-pointer hover:opacity-75 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed ${PRIORITY_COLORS[topic.priority]}`}
                        data-testid={`pill-priority-${topic.id}`}
                      >
                        {topic.priority}
                      </button>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${DIFFICULTY_COLORS[topic.difficultyLevel]}`}>{topic.difficultyLevel}</span>
                      {(topic.estimatedMinutes ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded-full font-medium bg-slate-100 text-slate-600 border border-slate-200">
                          <Clock className="w-3 h-3" />
                          {Math.floor((topic.estimatedMinutes ?? 0) / 60) > 0
                            ? `${Math.floor((topic.estimatedMinutes ?? 0) / 60)}h${(topic.estimatedMinutes ?? 0) % 60 > 0 ? ` ${(topic.estimatedMinutes ?? 0) % 60}m` : ""}`
                            : `${topic.estimatedMinutes}m`}
                        </span>
                      )}
                      {savingIds.has(topic.id) && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Saving…
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {topic.universityLecturer && <span>{topic.universityLecturer}</span>}
                      {topic.from && <span>From: {topic.from}</span>}
                      {topic.filesAndMedia && <a href={topic.filesAndMedia} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline" onClick={e => e.stopPropagation()}>Files</a>}
                      {topic.videoLink && <a href={topic.videoLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline" onClick={e => e.stopPropagation()}>Video</a>}
                      {topic.amboss && <a href={topic.amboss} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline" onClick={e => e.stopPropagation()}>Amboss</a>}
                      {topic.notes && <span className="truncate max-w-[160px]">Note: {topic.notes}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 ml-2 shrink-0">
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={() => { setEditingTopic(topic); setDialogOpen(true); }} data-testid={`button-edit-${topic.id}`}>
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteTopic(topic.id)} data-testid={`button-delete-${topic.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 bg-white border border-border rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 flex-wrap max-w-lg w-[calc(100%-2rem)]">
          <span className="text-xs font-semibold text-foreground shrink-0">{selectedIds.size} selected</span>

          <Select onValueChange={v => applyBulkStatus(v as Status)} disabled={isSaving}>
            <SelectTrigger className="h-7 text-xs w-36">
              <SelectValue placeholder="Set Status →" />
            </SelectTrigger>
            <SelectContent>
              {ALL_STATUSES.map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select onValueChange={v => applyBulkPriority(v as Priority)} disabled={isSaving}>
            <SelectTrigger className="h-7 text-xs w-36">
              <SelectValue placeholder="Set Priority →" />
            </SelectTrigger>
            <SelectContent>
              {ALL_PRIORITIES.map(p => <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>)}
            </SelectContent>
          </Select>

          <div className="flex gap-2 ml-auto shrink-0">
            <button onClick={selectAll} className="text-[11px] text-primary hover:underline">Select All</button>
            <span className="text-muted-foreground text-[11px]">/</span>
            <button onClick={deselectAll} className="text-[11px] text-primary hover:underline">Deselect All</button>
          </div>
        </div>
      )}

      <div className="mt-4 rounded-lg border bg-card p-3 shadow-sm">
        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-2">
          <AlertCircle className="w-3.5 h-3.5" />
          Notion-ready CSV columns:
        </p>
        <div className="flex flex-wrap gap-1">
          {NOTION_HEADERS.map(col => (
            <span key={col} className="text-xs bg-muted border px-1.5 py-0.5 rounded text-muted-foreground">{col}</span>
          ))}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={open => { setDialogOpen(open); if (!open) setEditingTopic(null); }}>
        {dialogOpen && (
          <TopicForm
            initial={editingTopic ?? { subject: subjectLabel }}
            subject={subjectLabel}
            onSave={editingTopic ? editTopic : addTopic}
            onClose={() => { setDialogOpen(false); setEditingTopic(null); }}
          />
        )}
      </Dialog>
    </div>
  );
}
