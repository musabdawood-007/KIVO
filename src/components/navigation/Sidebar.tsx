import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { navSections } from "@/components/navigation/navItems";
import { getSession, type GoogleUser } from "@/services/desktop";
import { loadSession } from "@/services/session";

/** Two-letter initials for the avatar. */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/**
 * Application sidebar: brand, grouped navigation, user block.
 * Shows the signed-in Google profile when one exists, otherwise the
 * Figma default identity.
 */
export function Sidebar() {
  const [user, setUser] = useState<GoogleUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSession()
      .then((profile) => {
        if (!cancelled) setUser(profile ?? loadSession());
      })
      .catch(() => {
        // Web build or not signed in — fall back to the cached profile.
        if (!cancelled) setUser(loadSession());
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayName = user?.name ?? "Local workspace";
  const subtitle = user?.email ?? "No account signed in";
  const avatarText = user ? initials(user.name) : "K";

  return (
    <aside className="flex h-screen w-[244px] shrink-0 flex-col border-r border-line/40 px-4 pb-6 pt-9">
      <div className="px-2">
        <span className="brand-plate inline-flex items-center rounded-control px-3 py-2">
          <img
            src="/logos/KIVO-Sidebar-Logo.png"
            alt="KIVO"
            className="h-[26px] w-auto"
          />
        </span>
        <div className="mt-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
          Personal Productivity Hub
        </div>
      </div>

      <div className="mt-6 h-px w-full bg-line/70" />

      <nav className="mt-6 flex flex-1 flex-col gap-5 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.title}>
            <div className="px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {section.title}
            </div>
            <ul className="mt-2.5 flex flex-col gap-1">
              {section.items.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-control border px-2.5 py-2 text-sm transition-colors duration-150 ${
                        isActive
                          ? "border-line/40 border-l-[3px] border-l-primary bg-sunken font-medium text-foreground"
                          : "border-transparent text-subtle hover:bg-hover hover:text-foreground"
                      }`
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-6 h-px w-full bg-line/70" />

      <div className="mt-5 flex items-center gap-3 px-1">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden text-[11px] font-semibold text-foreground ${
            user ? "rounded-full border border-line/60" : "brand-plate rounded-full"
          }`}
        >
          {user ? (
            avatarText
          ) : (
            <img
              src="/logos/KIVO-Symbol-Transparent.png"
              alt=""
              className="h-6 w-6 object-contain"
            />
          )}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px] font-medium text-foreground">
            {displayName}
          </span>
          <span className="block truncate text-[11px] text-muted">
            {subtitle}
          </span>
        </span>
      </div>
    </aside>
  );
}
