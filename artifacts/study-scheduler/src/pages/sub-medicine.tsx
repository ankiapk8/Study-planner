import { useLocation } from "wouter";
import { useGetAllTopics } from "@workspace/api-client-react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUB_TOPICS = [
  { label: "Dermatology", icon: "🤚", key: "dermatology", path: "/sub-medicine/dermatology", bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-700", desc: "Skin conditions and disorders" },
  { label: "Family", icon: "👨‍👩‍👧", key: "family", path: "/sub-medicine/family", bg: "bg-green-50", border: "border-green-200", text: "text-green-700", desc: "Family medicine and primary care" },
  { label: "Emergency", icon: "🚨", key: "emergency", path: "/sub-medicine/emergency", bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-700", desc: "Emergency and acute care" },
  { label: "Forensic", icon: "👽", key: "forensic", path: "/sub-medicine/forensic", bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-700", desc: "Forensic medicine and pathology" },
  { label: "Radiology", icon: "🦴", key: "radiology", path: "/sub-medicine/radiology", bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", desc: "Diagnostic imaging and radiology" },
];

function pct(a: number, b: number) {
  return b === 0 ? 0 : Math.round((a / b) * 100);
}

export default function SubMedicine() {
  const [, setLocation] = useLocation();
  const { data } = useGetAllTopics();
  const topicsMap = data?.topics ?? {};
  const total = SUB_TOPICS.reduce((sum, s) => sum + (topicsMap[s.key]?.length ?? 0), 0);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-0.5">
              <button className="hover:underline" onClick={() => setLocation("/")}>Home</button>
              <span>/</span>
              <span className="text-blue-700">Sub Medicine</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <span>🩺</span> Sub Medicine
            </h1>
            <p className="text-sm text-muted-foreground">{total} total topics</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {SUB_TOPICS.map(sub => {
            const topics = topicsMap[sub.key] ?? [];
            const count = topics.length;
            const done = topics.filter(t => t.status === "Done").length;
            const revised = topics.filter(t => t.status === "Revised").length;
            const inProgress = topics.filter(t => t.status === "In Progress").length;
            const notStarted = topics.filter(t => t.status === "Not Started").length;
            return (
              <button
                key={sub.key}
                onClick={() => setLocation(sub.path)}
                data-testid={`card-${sub.key}`}
                className={`w-full text-left rounded-xl border ${sub.border} ${sub.bg} px-6 py-5 flex items-center justify-between hover:opacity-80 transition-opacity shadow-sm group`}
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <span className="text-3xl shrink-0">{sub.icon}</span>
                  <div className="flex-1 min-w-0">
                    <h2 className={`text-base font-semibold ${sub.text}`}>{sub.label}</h2>
                    <p className="text-sm text-muted-foreground">{sub.desc}</p>
                    {count === 0 ? (
                      <p className="text-xs text-muted-foreground/60 mt-1 italic">No topics yet</p>
                    ) : (
                      <div className="mt-2">
                        <div className="flex items-center gap-1.5 mb-1">
                          <p className={`text-xs font-medium ${sub.text}`}>{count} topic{count !== 1 ? "s" : ""}</p>
                          <span className="text-[10px] text-muted-foreground">·</span>
                          <span className="text-[10px] text-green-600 font-medium">{pct(done + revised, count)}% done</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-200 w-full max-w-[200px]">
                          {done > 0 && (
                            <div className="h-full bg-emerald-400" style={{ width: `${pct(done, count)}%` }} title={`Done: ${done}`} />
                          )}
                          {revised > 0 && (
                            <div className="h-full bg-green-600" style={{ width: `${pct(revised, count)}%` }} title={`Revised: ${revised}`} />
                          )}
                          {inProgress > 0 && (
                            <div className="h-full bg-amber-400" style={{ width: `${pct(inProgress, count)}%` }} title={`In Progress: ${inProgress}`} />
                          )}
                          {notStarted > 0 && (
                            <div className="h-full bg-slate-300" style={{ width: `${pct(notStarted, count)}%` }} title={`Not Started: ${notStarted}`} />
                          )}
                        </div>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {[
                            { label: "Done", val: done, color: "bg-emerald-400" },
                            { label: "Revised", val: revised, color: "bg-green-600" },
                            { label: "In Progress", val: inProgress, color: "bg-amber-400" },
                            { label: "Not Started", val: notStarted, color: "bg-slate-300" },
                          ].filter(s => s.val > 0).map(s => (
                            <span key={s.label} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <span className={`w-1.5 h-1.5 rounded-full ${s.color} shrink-0`} />
                              {s.label} ({s.val})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 ${sub.text} group-hover:translate-x-1 transition-transform shrink-0 ml-2`} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
