import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useIsMobile } from "@/hooks/use-mobile";
import { Home, CalendarDays, BookOpen } from "lucide-react";

type Tab = "home" | "calendar" | "subjects";

function getActiveTab(): Tab {
  const calendarEl = document.querySelector("[data-calendar-section]");
  const subjectsEl = document.querySelector("[data-subjects-section]");
  const scrollY = window.scrollY;
  const threshold = 120;

  if (subjectsEl) {
    const top = subjectsEl.getBoundingClientRect().top + scrollY - threshold;
    if (scrollY >= top) return "subjects";
  }
  if (calendarEl) {
    const top = calendarEl.getBoundingClientRect().top + scrollY - threshold;
    if (scrollY >= top) return "calendar";
  }
  return "home";
}

export default function MobileBottomNav() {
  const isMobile = useIsMobile();
  const [location] = useLocation();
  const [activeTab, setActiveTab] = useState<Tab>("home");

  useEffect(() => {
    if (!isMobile || location !== "/") return;
    const onScroll = () => setActiveTab(getActiveTab());
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [isMobile, location]);

  if (!isMobile || location !== "/") return null;

  const tabs: { id: Tab; label: string; icon: typeof Home; action: () => void }[] = [
    {
      id: "home",
      label: "Home",
      icon: Home,
      action: () => window.scrollTo({ top: 0, behavior: "smooth" }),
    },
    {
      id: "calendar",
      label: "Calendar",
      icon: CalendarDays,
      action: () =>
        document
          .querySelector("[data-calendar-section]")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    },
    {
      id: "subjects",
      label: "Subjects",
      icon: BookOpen,
      action: () =>
        document
          .querySelector("[data-subjects-section]")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-border">
      <div className="flex items-stretch h-14">
        {tabs.map(({ id, label, icon: Icon, action }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={action}
              className={[
                "flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className={`text-[10px] leading-none ${isActive ? "font-semibold" : "font-medium"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
