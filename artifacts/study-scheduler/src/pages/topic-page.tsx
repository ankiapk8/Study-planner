import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import TopicManager from "@/components/topic-manager";

interface TopicPageConfig {
  storageKey: string;
  label: string;
  icon: string;
  parentPath?: string;
  parentLabel?: string;
  accentClass?: string;
}

const CONFIGS: Record<string, TopicPageConfig> = {
  "/sub-medicine/dermatology": {
    storageKey: "dermatology", label: "Dermatology", icon: "🤚",
    parentPath: "/sub-medicine", parentLabel: "Sub Medicine", accentClass: "text-rose-700",
  },
  "/sub-medicine/family": {
    storageKey: "family", label: "Family", icon: "👨‍👩‍👧",
    parentPath: "/sub-medicine", parentLabel: "Sub Medicine", accentClass: "text-green-700",
  },
  "/sub-medicine/emergency": {
    storageKey: "emergency", label: "Emergency", icon: "🚨",
    parentPath: "/sub-medicine", parentLabel: "Sub Medicine", accentClass: "text-orange-700",
  },
  "/sub-medicine/forensic": {
    storageKey: "forensic", label: "Forensic", icon: "👽",
    parentPath: "/sub-medicine", parentLabel: "Sub Medicine", accentClass: "text-purple-700",
  },
  "/sub-medicine/radiology": {
    storageKey: "radiology", label: "Radiology", icon: "🦴",
    parentPath: "/sub-medicine", parentLabel: "Sub Medicine", accentClass: "text-blue-700",
  },
  "/psychiatric": {
    storageKey: "psychiatric", label: "Psychiatric", icon: "🧠",
    parentPath: "/", parentLabel: "Home", accentClass: "text-purple-700",
  },
  "/sub-surgery/ent": {
    storageKey: "ent", label: "ENT", icon: "👂",
    parentPath: "/sub-surgery", parentLabel: "Sub Surgery", accentClass: "text-amber-700",
  },
  "/sub-surgery/ophthalmology": {
    storageKey: "ophthalmology", label: "Ophthalmology", icon: "👁️",
    parentPath: "/sub-surgery", parentLabel: "Sub Surgery", accentClass: "text-cyan-700",
  },
  "/sub-surgery/orthopedic": {
    storageKey: "orthopedic", label: "Orthopedic", icon: "🦴",
    parentPath: "/sub-surgery", parentLabel: "Sub Surgery", accentClass: "text-indigo-700",
  },
  "/sub-surgery/neurosurgery": {
    storageKey: "neurosurgery", label: "Neurosurgery", icon: "🧠",
    parentPath: "/sub-surgery", parentLabel: "Sub Surgery", accentClass: "text-red-700",
  },
  "/sub-surgery/urology": {
    storageKey: "urology", label: "Urology", icon: "🫘",
    parentPath: "/sub-surgery", parentLabel: "Sub Surgery", accentClass: "text-teal-700",
  },
  "/pediatric": {
    storageKey: "pediatric", label: "Pediatric", icon: "👶",
    parentPath: "/", parentLabel: "Home", accentClass: "text-green-700",
  },
  "/gynecology": {
    storageKey: "gynecology", label: "Gynecology", icon: "🌸",
    parentPath: "/", parentLabel: "Home", accentClass: "text-pink-700",
  },
};

interface TopicPageProps {
  path: string;
}

export default function TopicPage({ path }: TopicPageProps) {
  const [, setLocation] = useLocation();
  const config = CONFIGS[path];

  if (!config) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Page not found.</p>
          <Button variant="link" onClick={() => setLocation("/")}>Go home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation(config.parentPath ?? "/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-0.5">
              <button className="hover:underline" onClick={() => setLocation("/")}>Home</button>
              {config.parentPath && config.parentPath !== "/" && (
                <>
                  <span>/</span>
                  <button className="hover:underline" onClick={() => setLocation(config.parentPath!)}>{config.parentLabel}</button>
                </>
              )}
              <span>/</span>
              <span className={config.accentClass}>{config.label}</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <span>{config.icon}</span>
              {config.label}
            </h1>
          </div>
        </div>

        <TopicManager
          storageKey={config.storageKey}
          subjectLabel={config.label}
          accentClass={config.accentClass}
        />
      </div>
    </div>
  );
}
