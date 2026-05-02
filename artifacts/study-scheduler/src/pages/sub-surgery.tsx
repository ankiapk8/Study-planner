import { useLocation } from "wouter";
import { useGetAllTopics } from "@workspace/api-client-react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUB_TOPICS = [
  { label: "ENT", icon: "👂", key: "ent", path: "/sub-surgery/ent", bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", desc: "Ear, nose and throat surgery" },
  { label: "Ophthalmology", icon: "👁️", key: "ophthalmology", path: "/sub-surgery/ophthalmology", bg: "bg-cyan-50", border: "border-cyan-200", text: "text-cyan-700", desc: "Eye surgery and diseases" },
  { label: "Orthopedic", icon: "🦴", key: "orthopedic", path: "/sub-surgery/orthopedic", bg: "bg-indigo-50", border: "border-indigo-200", text: "text-indigo-700", desc: "Musculoskeletal surgery" },
  { label: "Neurosurgery", icon: "🧠", key: "neurosurgery", path: "/sub-surgery/neurosurgery", bg: "bg-red-50", border: "border-red-200", text: "text-red-700", desc: "Brain and spinal cord surgery" },
  { label: "Urology", icon: "🫘", key: "urology", path: "/sub-surgery/urology", bg: "bg-teal-50", border: "border-teal-200", text: "text-teal-700", desc: "Urinary tract surgery" },
];

export default function SubSurgery() {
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
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <span>🔬</span> Sub Surgery
            </h1>
            <p className="text-sm text-muted-foreground">{total} total topics</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {SUB_TOPICS.map(sub => {
            const count = topicsMap[sub.key]?.length ?? 0;
            return (
              <button
                key={sub.key}
                onClick={() => setLocation(sub.path)}
                data-testid={`card-${sub.key}`}
                className={`w-full text-left rounded-xl border ${sub.border} ${sub.bg} px-6 py-5 flex items-center justify-between hover:opacity-80 transition-opacity shadow-sm group`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-3xl">{sub.icon}</span>
                  <div>
                    <h2 className={`text-base font-semibold ${sub.text}`}>{sub.label}</h2>
                    <p className="text-sm text-muted-foreground">{sub.desc}</p>
                    <p className={`text-xs font-medium mt-1 ${sub.text}`}>{count} topic{count !== 1 ? "s" : ""}</p>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 ${sub.text} group-hover:translate-x-1 transition-transform`} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
