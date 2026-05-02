import { useState, useEffect } from "react";
import type { AuthUser } from "@workspace/replit-auth-web";
import { BookOpen, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const WELCOME_KEY = (userId: string) => `welcomed-${userId}`;

interface Props {
  user: AuthUser;
}

export default function WelcomeModal({ user }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(WELCOME_KEY(user.id))) {
      setOpen(true);
    }
  }, [user.id]);

  const handleAccept = () => {
    localStorage.setItem(WELCOME_KEY(user.id), "1");
    setOpen(false);
  };

  if (!open) return null;

  const storedName = (() => {
    try { return localStorage.getItem("settings-display-name") || null; } catch { return null; }
  })();

  const displayName = storedName ?? (user.firstName
    ? `${user.firstName}${user.lastName ? " " + user.lastName : ""}`
    : user.email ?? "Doctor");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-in fade-in duration-200 p-4">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-7 animate-in zoom-in-95 duration-200">
        <button
          onClick={handleAccept}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Avatar */}
        <div className="flex justify-center mb-5">
          {user.profileImageUrl ? (
            <img
              src={user.profileImageUrl}
              alt={displayName}
              className="w-16 h-16 rounded-full border-4 border-primary/20 shadow"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-2xl font-bold text-primary">
                {(user.firstName?.[0] ?? user.email?.[0] ?? "?").toUpperCase()}
              </span>
            </div>
          )}
        </div>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-1">
            Welcome, {displayName}! 🎓
          </h2>
          <p className="text-sm text-muted-foreground">
            Your personal Final Year Study Planner is ready. Your topics and schedule are private to your account.
          </p>
        </div>

        {/* Feature highlights */}
        <div className="space-y-2.5 mb-6">
          {[
            "Manage topics across all 14 subjects",
            "Generate an Notion-ready revision CSV",
            "Set a custom schedule start date",
            "Track your progress with the dashboard",
          ].map((f) => (
            <div key={f} className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span className="text-sm text-foreground">{f}</span>
            </div>
          ))}
        </div>

        {/* Terms / acceptance */}
        <div className="bg-muted/50 rounded-lg p-3 mb-5 text-xs text-muted-foreground">
          By continuing you agree that your topic data is stored locally in this browser. Log in on another device to start a fresh schedule there.
        </div>

        <Button onClick={handleAccept} className="w-full gap-2">
          <BookOpen className="w-4 h-4" />
          Accept &amp; Start Planning
        </Button>
      </div>
    </div>
  );
}
