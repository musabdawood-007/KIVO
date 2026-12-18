import { Search } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { navSections } from "@/components/navigation/navItems";
import { usePreferences } from "@/hooks/usePreferences";

const TITLES: Record<string, string> = {
  "/app/dashboard": "Dashboard",
  "/app/tasks": "Tasks",
  "/app/projects": "Projects",
  "/app/notes": "Notes",
  "/app/calendar": "Calendar",
  "/app/focus": "Focus Studio",
  "/app/goals": "Goals & Habits",
  "/app/analytics": "Analytics",
  "/app/security": "Security Center",
  "/app/settings": "Settings",
  "/app/workspace": "Workspace Management",
  "/app/notifications": "Notifications Center",
};

/**
 * Top bar: breadcrumb (with the real workspace name) + global search.
 * The search filters navigation entries and navigates on selection.
 */
export function Topbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { prefs } = usePreferences();
  const title = TITLES[pathname] ?? "Dashboard";

  const matches = query.trim()
    ? navSections.flatMap((section) => section.items)
        .filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-line/40 pl-8 pr-6">
      <div className="flex items-center gap-1.5 text-[13px]">
        <span className="text-muted">{prefs.workspaceName}</span>
        <span className="text-muted">/</span>
        <span className="text-foreground">{title}</span>
      </div>

      <div className="relative flex items-center gap-3">
        <Search className="h-4 w-4 text-muted" strokeWidth={1.75} />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search anything..."
          className="h-9 w-[152px] rounded-control border border-line/70 bg-background px-3 text-[13px] text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
        />
        {query.trim() && (
          <div className="absolute right-0 top-11 z-10 w-56 rounded-card border border-line bg-surface py-1 shadow-lg">
            {matches.length === 0 && (
              <p className="px-4 py-2 text-sm text-muted">No matches.</p>
            )}
            {matches.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setQuery("");
                }}
                className="block w-full px-4 py-2 text-left text-sm text-foreground transition-colors hover:bg-hover"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
