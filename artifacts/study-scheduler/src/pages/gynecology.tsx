import { useLocation } from "wouter";
import { useGetAllTopics } from "@workspace/api-client-react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUB_TOPICS = [
  { label: "Gynecology", icon: "🌸", key: "gynecology", path: "/gynecology/gynecology", bg: "bg-pink-50", border: "border-pink-200", text: "text-pink-700", desc: "Gynecology and female reproductive health" },
  { label: "Obstetric", icon: "🤰", key: "obstetric", path: "/gynecology/obstetric", bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-700", desc: "Obstetrics, pregnancy and childbirth" },
];

export default function Gynecology() {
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
              <span>🌸</span> Gynecology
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
