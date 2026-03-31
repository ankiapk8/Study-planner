import { useState } from "react";
import { useLocation } from "wouter";
import { loadTopics, generateAllSubjectsCSV, downloadCSV, ALL_SUBJECT_GROUPS } from "@/lib/topics";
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
  },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [exported, setExported] = useState(false);

  const getCount = (keys: string[]) =>
    keys.reduce((sum, k) => sum + loadTopics(k).length, 0);

  const totalTopics = SUBJECTS.reduce((sum, s) => sum + getCount(s.keys), 0);

  const handleExportAll = () => {
    const csv = generateAllSubjectsCSV(ALL_SUBJECT_GROUPS);
    if (!csv) return;
    downloadCSV(csv, "final-year-revision-schedule-april-2026.csv");
    setExported(true);
    setTimeout(() => setExported(false), 3000);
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
            Manage your study topics across all 5 subjects and generate your 1-month revision schedule for April 2026.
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
                One Notion-ready CSV with <strong>all subjects</strong> combined. Topics sorted by priority (High first),
                First Study Date distributed across <strong>April 1–30, 2026</strong>, Revision date +14 days.
                Dates use <code className="text-xs bg-muted px-1 py-0.5 rounded">YYYY-MM-DD</code> format for direct Notion import.
              </p>
              <div className="flex items-center gap-3 flex-wrap">
                <Button
                  onClick={handleExportAll}
                  disabled={totalTopics === 0}
                  className="gap-2"
                  data-testid="button-export-all"
                >
                  {exported ? (
                    <><CheckCircle2 className="w-4 h-4" /> Downloaded!</>
                  ) : (
                    <><Download className="w-4 h-4" /> Export All Subjects</>
                  )}
                </Button>
                {totalTopics === 0 && (
                  <p className="text-xs text-muted-foreground">Add topics to subjects below first.</p>
                )}
              </div>
              {totalTopics > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {ALL_SUBJECT_GROUPS.filter(g => loadTopics(g.storageKey).length > 0).map(g => (
                    <span key={g.storageKey} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                      {g.subjectLabel}: {loadTopics(g.storageKey).length}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-primary/10 pt-3">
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
                data-testid={`card-${subject.label.toLowerCase().replace(/\s/g, "-")}`}
                className={`w-full text-left rounded-xl border ${subject.border} ${subject.bg} px-6 py-4 flex items-center justify-between hover:opacity-80 transition-opacity shadow-sm group`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-3xl">{subject.icon}</span>
                  <div>
                    <h2 className={`text-base font-semibold ${subject.text}`}>{subject.label}</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">{subject.description}</p>
                    <p className={`text-xs font-medium mt-1 ${subject.text}`}>
                      {count} topic{count !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 ${subject.text} group-hover:translate-x-1 transition-transform`} />
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Click a subject to add or manage topics.
        </p>
      </div>
    </div>
  );
}
