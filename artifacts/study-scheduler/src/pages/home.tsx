import { useLocation } from "wouter";
import { loadTopics } from "@/lib/topics";
import { BookOpen, ChevronRight } from "lucide-react";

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
    description: "Dermatology, Family, Emergency, Forensic, Radiology",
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
    description: "ENT, Ophthalmology, Orthopedic, Neurosurgery, Urology",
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

  const getCount = (keys: string[]) =>
    keys.reduce((sum, k) => sum + loadTopics(k).length, 0);

  const totalTopics = SUBJECTS.reduce((sum, s) => sum + getCount(s.keys), 0);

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
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary text-sm font-medium px-4 py-1.5">
            <BookOpen className="w-4 h-4" />
            {totalTopics} total topics across all subjects
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {SUBJECTS.map(subject => {
            const count = getCount(subject.keys);
            return (
              <button
                key={subject.path}
                onClick={() => setLocation(subject.path)}
                data-testid={`card-${subject.label.toLowerCase().replace(/\s/g, "-")}`}
                className={`w-full text-left rounded-xl border ${subject.border} ${subject.bg} px-6 py-5 flex items-center justify-between hover:opacity-80 transition-opacity shadow-sm group`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-4xl">{subject.icon}</span>
                  <div>
                    <h2 className={`text-lg font-semibold ${subject.text}`}>{subject.label}</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">{subject.description}</p>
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

        <p className="text-center text-xs text-muted-foreground mt-8">
          Click a subject to add topics and manage your revision schedule.
        </p>
      </div>
    </div>
  );
}
