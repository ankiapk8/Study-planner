import { useState } from "react";
import { useLocation } from "wouter";
import {
  loadTopics,
  generateAllSubjectsCSV,
  generateGroupCSV,
  downloadCSV,
  ALL_SUBJECT_GROUPS,
  type SubjectGroup,
} from "@/lib/topics";
import { BookOpen, ChevronRight, Download, FileSpreadsheet, CheckCircle2 } from "lucide-react";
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
  filename: string;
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
      { storageKey: "dermatology", subjectLabel: "Dermatology" },
      { storageKey: "family", subjectLabel: "Family" },
      { storageKey: "emergency", subjectLabel: "Emergency" },
      { storageKey: "forensic", subjectLabel: "Forensic" },
      { storageKey: "radiology", subjectLabel: "Radiology" },
    ],
    filename: "sub-medicine-april-2026.csv",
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
    groups: [{ storageKey: "psychiatric", subjectLabel: "Psychiatric" }],
    filename: "psychiatric-april-2026.csv",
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
      { storageKey: "ent", subjectLabel: "ENT" },
      { storageKey: "ophthalmology", subjectLabel: "Ophthalmology" },
      { storageKey: "orthopedic", subjectLabel: "Orthopedic" },
      { storageKey: "neurosurgery", subjectLabel: "Neurosurgery" },
      { storageKey: "urology", subjectLabel: "Urology" },
    ],
    filename: "sub-surgery-april-2026.csv",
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
    groups: [{ storageKey: "pediatric", subjectLabel: "Pediatric" }],
    filename: "pediatric-april-2026.csv",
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
    groups: [{ storageKey: "gynecology", subjectLabel: "Gynecology" }],
    filename: "gynecology-april-2026.csv",
  },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [exportedAll, setExportedAll] = useState(false);
  const [exportedSubject, setExportedSubject] = useState<string | null>(null);

  const getCount = (keys: string[]) =>
    keys.reduce((sum, k) => sum + loadTopics(k).length, 0);

  const totalTopics = SUBJECTS.reduce((sum, s) => sum + getCount(s.keys), 0);

  const handleExportAll = () => {
    const csv = generateAllSubjectsCSV(ALL_SUBJECT_GROUPS);
    if (!csv) return;
    downloadCSV(csv, "final-year-revision-schedule-april-2026.csv");
    setExportedAll(true);
    setTimeout(() => setExportedAll(false), 3000);
  };

  const handleExportSubject = (subject: SubjectConfig, e: React.MouseEvent) => {
    e.stopPropagation();
    const csv = generateGroupCSV(subject.groups, subject.label);
    if (!csv) return;
    downloadCSV(csv, subject.filename);
    setExportedSubject(subject.label);
    setTimeout(() => setExportedSubject(null), 3000);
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

        <div className="mb-6 rounded-xl border-2 border-primary/20 bg-primary/5 p-5">
          <div className="flex items-start gap-4">
            <FileSpreadsheet className="w-8 h-8 text-primary mt-0.5 shrink-0" />
            <div className="flex-1">
              <h2 className="font-semibold text-foreground">Export Full Revision Schedule</h2>
              <p className="text-sm text-muted-foreground mt-0.5 mb-3">
                One Notion-ready CSV with <strong>all subjects combined</strong>. Topics sorted by priority
                (High first), First Study Date distributed across <strong>April 1–30, 2026</strong>, Revision +14 days.
              </p>
              <Button
                onClick={handleExportAll}
                disabled={totalTopics === 0}
                className="gap-2"
              >
                {exportedAll ? (
                  <><CheckCircle2 className="w-4 h-4" /> Downloaded!</>
                ) : (
                  <><Download className="w-4 h-4" /> Export All Subjects</>
                )}
              </Button>
              {totalTopics === 0 && (
                <p className="text-xs text-muted-foreground mt-2">Add topics to subjects below first.</p>
              )}
            </div>
          </div>
        </div>

        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Subjects</h2>

        <div className="grid grid-cols-1 gap-3">
          {SUBJECTS.map(subject => {
            const count = getCount(subject.keys);
            const justExported = exportedSubject === subject.label;
            return (
              <div
                key={subject.path}
                className={`rounded-xl border ${subject.border} ${subject.bg} px-5 py-4 flex items-center justify-between shadow-sm`}
              >
                <button
                  onClick={() => setLocation(subject.path)}
                  className="flex items-center gap-4 flex-1 min-w-0 text-left group"
                >
                  <span className="text-3xl shrink-0">{subject.icon}</span>
                  <div className="min-w-0">
                    <h2 className={`text-base font-semibold ${subject.text} flex items-center gap-1`}>
                      {subject.label}
                      <ChevronRight className="w-4 h-4 opacity-50 group-hover:translate-x-0.5 transition-transform" />
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{subject.description}</p>
                    <p className={`text-xs font-medium mt-0.5 ${subject.text}`}>
                      {count} topic{count !== 1 ? "s" : ""}
                    </p>
                  </div>
                </button>

                <button
                  onClick={(e) => handleExportSubject(subject, e)}
                  disabled={count === 0}
                  title={count === 0 ? "Add topics first" : `Export ${subject.label} CSV`}
                  className={`ml-3 shrink-0 flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors
                    ${count === 0
                      ? "opacity-40 cursor-not-allowed border-transparent bg-transparent text-muted-foreground"
                      : justExported
                        ? "border-green-300 bg-green-50 text-green-700"
                        : `${subject.border} bg-white/80 hover:bg-white ${subject.text}`
                    }`}
                >
                  {justExported
                    ? <><CheckCircle2 className="w-3.5 h-3.5" /> Done!</>
                    : <><Download className="w-3.5 h-3.5" /> Export CSV</>
                  }
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Click a subject name to manage its topics · Click <strong>Export CSV</strong> to download that subject only.
        </p>
      </div>
    </div>
  );
}
