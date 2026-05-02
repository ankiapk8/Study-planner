import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Settings as SettingsIcon, User, Calendar, BookOpen, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getSpacingDays, setSpacingDays, getWeightByDifficulty, setWeightByDifficulty, type Status, type Priority } from "@/lib/topics";

const SPACING_OPTIONS = [7, 10, 14, 21, 30];

function getSetting(key: string, fallback: string): string {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function setSetting(key: string, val: string): void {
  try { localStorage.setItem(key, val); } catch {}
}

export default function Settings() {
  const [, setLocation] = useLocation();

  const [displayName, setDisplayName] = useState(() => getSetting("settings-display-name", ""));
  const [defaultStatus, setDefaultStatus] = useState<Status>(() => (getSetting("settings-default-status", "Not Started") as Status));
  const [defaultPriority, setDefaultPriority] = useState<Priority>(() => (getSetting("settings-default-priority", "Medium") as Priority));
  const [spacing, setSpacing] = useState(() => getSpacingDays());
  const [weightByDiff, setWeightByDiff] = useState(() => getWeightByDifficulty());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [saved]);

  const handleSave = () => {
    setSetting("settings-display-name", displayName.trim());
    setSetting("settings-default-status", defaultStatus);
    setSetting("settings-default-priority", defaultPriority);
    setSpacingDays(spacing);
    setWeightByDifficulty(weightByDiff);
    setSaved(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => setLocation("/")}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Settings</h1>
          </div>
        </div>

        <div className="space-y-6">

          {/* Display section */}
          <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-border flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-sm text-foreground">Display</h2>
            </div>
            <div className="p-5">
              <Label htmlFor="display-name">Display Name</Label>
              <Input
                id="display-name"
                placeholder="Your name (overrides account name)"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="mt-1 max-w-sm"
              />
              <p className="text-xs text-muted-foreground mt-1.5">
                Leave blank to use your account name.
              </p>
            </div>
          </div>

          {/* New topic defaults */}
          <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-border flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-sm text-foreground">New Topic Defaults</h2>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="default-status">Default Status</Label>
                <Select value={defaultStatus} onValueChange={v => setDefaultStatus(v as Status)}>
                  <SelectTrigger id="default-status" className="mt-1">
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
                <Label htmlFor="default-priority">Default Priority</Label>
                <Select value={defaultPriority} onValueChange={v => setDefaultPriority(v as Priority)}>
                  <SelectTrigger id="default-priority" className="mt-1">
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
          </div>

          {/* Schedule settings */}
          <div className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-border flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-sm text-foreground">Schedule</h2>
            </div>
            <div className="p-5 space-y-5">
              <div>
                <Label htmlFor="spacing-select">Second Study Gap</Label>
                <p className="text-xs text-muted-foreground mb-2 mt-0.5">
                  How many days after the first study date to schedule the revision.
                </p>
                <Select value={String(spacing)} onValueChange={v => setSpacing(Number(v))}>
                  <SelectTrigger id="spacing-select" className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SPACING_OPTIONS.map(d => (
                      <SelectItem key={d} value={String(d)}>{d} days</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex items-center h-5 mt-0.5">
                  <input
                    id="weight-difficulty"
                    type="checkbox"
                    checked={weightByDiff}
                    onChange={e => setWeightByDiff(e.target.checked)}
                    style={{ width: "1rem", height: "1rem" }}
                  />
                </div>
                <div>
                  <label htmlFor="weight-difficulty" className="text-sm font-medium text-foreground cursor-pointer">
                    Weight schedule by difficulty
                  </label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    When enabled, Hard topics are scheduled before Medium and Easy within each priority tier.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={handleSave} className="gap-2">
              <Save className="w-4 h-4" />
              Save Settings
            </Button>
            {saved && (
              <span className="text-sm text-green-600 font-medium animate-in fade-in duration-150">
                Saved!
              </span>
            )}
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Settings are saved to this device. The schedule updates on next page load.
          </p>
        </div>
      </div>
    </div>
  );
}
