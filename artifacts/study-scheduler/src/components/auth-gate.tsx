import { useAuth } from "@workspace/replit-auth-web";
import { BookOpen, Loader2, LogIn, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface Props {
  children: React.ReactNode;
}

const SESSION_EXPIRED_KEY = "session-expired";

export default function AuthGate({ children }: Props) {
  const { isLoading, isAuthenticated, login, logout } = useAuth();
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const flag = sessionStorage.getItem(SESSION_EXPIRED_KEY);
    if (flag === "true") {
      setSessionExpired(true);
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    }
  }, []);

  useEffect(() => {
    function handleAuthExpired() {
      sessionStorage.setItem(SESSION_EXPIRED_KEY, "true");
      logout();
    }

    window.addEventListener("auth:expired", handleAuthExpired);
    return () => {
      window.removeEventListener("auth:expired", handleAuthExpired);
    };
  }, [logout]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-sm w-full text-center">
          {sessionExpired && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>Your session expired. Please sign in again.</span>
            </div>
          )}

          <div className="mb-6">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Final Year Study Planner</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to access your personal study schedule and manage your topics across all subjects.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-border shadow-sm p-6 mb-4">
            <div className="space-y-2 text-left mb-5">
              {[
                "14 medical subjects organised hierarchically",
                "Priority-sorted revision schedule",
                "Notion-ready CSV export",
                "Personal dashboard with progress tracking",
              ].map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  {f}
                </div>
              ))}
            </div>
            <Button onClick={login} className="w-full gap-2">
              <LogIn className="w-4 h-4" />
              Sign In to Continue
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Your study data stays private to your account.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
