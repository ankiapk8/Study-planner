import { useState } from "react";
import { useLocation } from "wouter";
import {
  loadTopics,
  generateAllSubjectsCSV,
  generateSeparatedCSVs,
  downloadCSV,
  ALL_SUBJECT_GROUPS,
  type SubjectGroup,
} from "@/lib/topics";
import {
  BookOpen,
  ChevronRight,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  Files,
  Loader2,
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
  keys: string[];
  groups: SubjectGroup[];
}

const SUBJECTS: SubjectConfig[] = [
  {
    label: "Sub Medicine",
    icon: "🩺",
    description: "Dermatology · Family · Emergency · Forensic · Radiology",
    path: "/sub-medicine",
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-700",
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
    bg: "bg-purple-50",
    border: "border-purple-200",
    text: "text-purple-700",
    keys: ["psychiatric"],
    groups: [{ storageKey: "psychiatric", subjectLabel: "Psychiatric", parentLabel: "Psychiatric" }],
  },
  {
    label: "Sub Surgery",
    icon: "🔬",
    description: "ENT · Ophthalmology · Orthopedic · Neurosurgery · Urology",
    path: "/sub-surgery",
    bg: "bg-orange-50",
    border: "border-orange-200",
    text: "text-orange-700",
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
    bg: "bg-green-50",
    border: "border-green-200",
    text: "text-green-700",
    keys: ["pediatric"],
    groups: [{ storageKey: "pediatric", subjectLabel: "Pediatric", parentLabel: "Pediatric" }],
  },
  {
    label: "Gynecology",
    icon: "🌸",
    description: "Gynecology and obstetrics topics",
    path: "/gynecology",
    bg: "bg-pink-50",
    border: "border-pink-200",
    text: "text-pink-700",
    keys: ["gynecology"],
    groups: [{ storageKey: "gynecology", subjectLabel: "Gynecology", parentLabel: "Gynecology" }],
  },
];

type ExportMode = "idle" | "downloading" | "done";

export default function Home() {
  const [, setLocation] = useLocation();
  const [exportAllState, setExportAllState] = useState<ExportMode>("idle");
  const [exportSepState, setExportSepState] = useState<ExportMode>("idle");
  const [downloadProgress, setDownloadProgress] = useState<string[]>([]);

  const getCount = (keys: string[]) =>
    keys.reduce((sum, k) => sum + loadTopics(k).length, 0);

  const totalTopics = SUBJECTS.reduce((sum, s) => sum + getCount(s.keys), 0);

  const handleExportAll = () => {
    const csv = generateAllSubjectsCSV(ALL_SUBJECT_GROUPS);
    if (!csv) return;
    downloadCSV(csv, "final-year-revision-schedule-april-2026.csv");
    setExportAllState("done");
    setTimeout(() => setExportAllState("idle"), 3000);
  };

  const handleExportSeparated = async () => {
    const files = generateSeparatedCSVs(ALL_SUBJECT_GROUPS);
    if (files.length === 0) return;

    setExportSepState("downloading");
    setDownloadProgress([]);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      await new Promise<void>(resolve => setTimeout(resolve, i === 0 ? 0 : 600));
      downloadCSV(file.csv, file.filename);
      setDownloadProgress(prev => [...prev, file.parentLabel]);
    }

    setExportSepState("done");
    setTimeout(() => {
      setExportSepState("idle");
      setDownloadProgress([]);
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-10">

        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <BookOpen className="w-7 h-7 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Final Year Study Planner</h1>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your study topics and generate your 1-month revision schedule for April 2026.
          </p>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary text-sm font-medium px-4 py-1.5">
            <BookOpen className="w-4 h-4" />
            {totalTopics} total topics across all subjects
          </div>
        </div>

        <div className="mb-6 rounded-xl border-2 border-primary/20 bg-primary/5 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="w-6 h-6 text-primary mt-0.5 shrink-0" />
            <div>
              <h2 className="font-semibold text-foreground">Export Revision Schedule</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Dates are calculated from <strong>all topics combined</strong> — one shared April 2026 calendar,
                sorted by priority (High first). Topics spread evenly across April 1–30, Second Study = +14 days.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-primary/15 bg-white p-4">
              <div className="flex items-center gap-2 mb-1">
                <Download className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Single File</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                All subjects in one CSV — best for a single Notion database.
              </p>
              <Button
                size="sm"
                onClick={handleExportAll}
                disabled={totalTopics === 0 || exportAllState === "downloading"}
                className="w-full gap-2"
              >
                {exportAllState === "done" ? (
                  <><CheckCircle2 className="w-4 h-4" /> Downloaded!</>
                ) : (
                  <><Download className="w-4 h-4" /> Export All in One File</>
                )}
              </Button>
            </div>

            <div className="rounded-lg border border-primary/15 bg-white p-4">
              <div className="flex items-center gap-2 mb-1">
                <Files className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Separate Files</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                One CSV per sub-subject (Dermatology, Forensic, ENT…) — dates from the shared schedule. Import each into its own nested Notion page.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportSeparated}
                disabled={totalTopics === 0 || exportSepState === "downloading"}
                className="w-full gap-2"
              >
                {exportSepState === "downloading" ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Downloading…</>
                ) : exportSepState === "done" ? (
                  <><CheckCircle2 className="w-4 h-4 text-green-600" /> All Files Downloaded!</>
                ) : (
                  <><Files className="w-4 h-4" /> Export Separate Files</>
                )}
              </Button>

              {exportSepState === "downloading" && downloadProgress.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {downloadProgress.map(label => (
                    <span key={label} className="text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {label}
                    </span>
                  ))}
                </div>
              )}

              {exportSepState === "done" && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {downloadProgress.map(label => (
                    <span key={label} className="text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {totalTopics === 0 && (
            <p className="text-xs text-muted-foreground text-center">Add topics to subjects below to enable export.</p>
          )}

          <div className="border-t border-primary/10 pt-3">
            <p className="text-xs text-muted-foreground mb-1.5 font-medium">CSV columns (Notion-ready):</p>
            <div className="flex flex-wrap gap-1">
              {["Name", "Subject", "Parent Subject", "Files and Media", "Video Link", "University Lecturer", "Amboss", "First Study Date", "Second Study Date", "Notes", "Status", "Difficulty Level", "Priority", "From"].map(col => (
                <span key={col} className="text-xs bg-white border px-1.5 py-0.5 rounded text-muted-foreground">{col}</span>
              ))}
            </div>
          </div>
        </div>

        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Subjects</h2>

        <div className="grid grid-cols-1 gap-3">
          {SUBJECTS.map(subject => {
            const count = getCount(subject.keys);
            return (
              <button
                key={subject.path}
                onClick={() => setLocation(subject.path)}
                className={`w-full text-left rounded-xl border ${subject.border} ${subject.bg} px-5 py-4 flex items-center justify-between hover:opacity-80 transition-opacity shadow-sm group`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-3xl">{subject.icon}</span>
                  <div>
                    <h2 className={`text-base font-semibold ${subject.text} flex items-center gap-1`}>
                      {subject.label}
                      <ChevronRight className="w-4 h-4 opacity-50 group-hover:translate-x-0.5 transition-transform" />
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">{subject.description}</p>
                    <p className={`text-xs font-medium mt-0.5 ${subject.text}`}>
                      {count} topic{count !== 1 ? "s" : ""}
                    </p>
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
