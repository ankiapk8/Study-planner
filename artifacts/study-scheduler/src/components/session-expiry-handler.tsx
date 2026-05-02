import { useEffect, useRef } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useQueryClient } from "@tanstack/react-query";

const CHECK_INTERVAL_MS = 5 * 60 * 1000; // every 5 minutes

export default function SessionExpiryHandler() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const queryClient = useQueryClient();
  const wasAuthedRef = useRef(false);
  const toastShownRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      wasAuthedRef.current = true;
      toastShownRef.current = false;
      return;
    }
    if (wasAuthedRef.current && !isAuthenticated && !toastShownRef.current) {
      toastShownRef.current = true;
      queryClient.clear();
    }
  }, [isAuthenticated, isLoading, queryClient]);

  useEffect(() => {
    const id = setInterval(() => {
      fetch(
        `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/auth/user`,
        { credentials: "include" },
      )
        .then(res => {
          if (res.status === 401 && wasAuthedRef.current && !toastShownRef.current) {
            toastShownRef.current = true;
            queryClient.clear();
          }
        })
        .catch(() => {});
    }, CHECK_INTERVAL_MS);
    return () => clearInterval(id);
  }, [queryClient]);

  if (!isAuthenticated && wasAuthedRef.current) {
    return (
      <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-border shadow-2xl p-8 max-w-sm w-full text-center animate-in fade-in zoom-in-95 duration-200">
          <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🔒</span>
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">Session Expired</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Your session has ended. Sign in again to continue — your data is safe.
          </p>
          <button
            onClick={login}
            className="w-full bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            Sign In Again
          </button>
        </div>
      </div>
    );
  }

  return null;
}
