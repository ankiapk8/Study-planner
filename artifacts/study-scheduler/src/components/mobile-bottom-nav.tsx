import { useLocation } from "wouter";
import { Home, CalendarDays, BookOpen, Settings } from "lucide-react";

const NAV_ITEMS = [
  { label: "Home", icon: Home, path: "/" },
  { label: "Schedule", icon: CalendarDays, path: "/#calendar" },
  { label: "Subjects", icon: BookOpen, path: "/#subjects" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

const SUBJECT_PATHS = [
  "/sub-medicine", "/sub-surgery", "/gynecology", "/psychiatric", "/pediatric",
  "/sub-medicine/dermatology", "/sub-medicine/family", "/sub-medicine/emergency",
  "/sub-medicine/forensic", "/sub-medicine/radiology",
  "/sub-surgery/ent", "/sub-surgery/ophthalmology", "/sub-surgery/orthopedic",
  "/sub-surgery/neurosurgery", "/sub-surgery/urology",
  "/gynecology/gynecology", "/gynecology/obstetric",
];

export default function MobileBottomNav() {
  const [location, setLocation] = useLocation();

  const activeLabel = (() => {
    if (location === "/settings") return "Settings";
    if (location === "/" || location === "") return "Home";
    if (SUBJECT_PATHS.includes(location)) return "Subjects";
    return "Home";
  })();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 sm:hidden bg-white/95 backdrop-blur-md border-t border-border safe-area-bottom">
      <div className="flex items-stretch h-14">
        {NAV_ITEMS.map(({ label, icon: Icon, path }) => {
          const isActive = activeLabel === label;
          const handleClick = () => {
            if (path === "/#calendar") {
              setLocation("/");
              setTimeout(() => {
                document.querySelector("[data-calendar-section]")?.scrollIntoView({ behavior: "smooth" });
              }, 100);
            } else if (path === "/#subjects") {
              setLocation("/");
              setTimeout(() => {
                document.querySelector("[data-subjects-section]")?.scrollIntoView({ behavior: "smooth" });
              }, 100);
            } else {
              setLocation(path);
            }
          };

          return (
            <button
              key={label}
              onClick={handleClick}
              className={[
                "flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className={`text-[10px] font-${isActive ? "semibold" : "medium"} leading-none`}>{label}</span>
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 bg-primary rounded-b-full" style={{ marginTop: 0 }} />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
