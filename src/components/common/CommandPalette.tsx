import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { navSections } from "@/components/navigation/navItems";
import { getPreferences, setPreferences } from "@/services/preferences";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /** Toggles the sidebar (bound to Ctrl+B in AppLayout). */
  onToggleSidebar: () => void;
}

interface Command {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
}

/**
 * Ctrl+K command palette: jump to any module or run a global action.
 */
export function CommandPalette({ open, onClose, onToggleSidebar }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Command[]>(() => {
    const navigation: Command[] = navSections.flatMap((section) =>
      section.items.map((item) => ({
        id: item.path,
        label: item.label,
        hint: item.path.replace("/app/", ""),
        run: () => navigate(item.path),
      })),
    );

    const actions: Command[] = [
      {
        id: "lock",
        label: "Lock the workspace now",
        hint: "Ctrl L",
        run: () => navigate("/unlock"),
      },
      {
        id: "settings",
        label: "Open Settings",
        hint: "Ctrl ,",
        run: () => navigate("/app/settings"),
      },
      {
        id: "theme",
        label: "Switch theme (Light / Dark)",
        run: () => setPreferences({ theme: getPreferences().theme === "light" ? "dark" : "light" }),
      },
      {
        id: "sidebar",
        label: "Toggle the sidebar",
        hint: "Ctrl B",
        run: onToggleSidebar,
      },
    ];

    return [...navigation, ...actions];
  }, [navigate, onToggleSidebar]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (command) =>
        command.label.toLowerCase().includes(q) || (command.hint ?? "").toLowerCase().includes(q),
    );
  }, [commands, query]);

  // Reset when opened and focus the field.
  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Clamp the highlighted row when the result list changes.
  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(matches.length - 1, 0)));
  }, [matches.length]);

  if (!open) return null;

  function choose(command: Command) {
    onClose();
    command.run();
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (current + 1) % Math.max(matches.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (current - 1 + matches.length) % Math.max(matches.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const command = matches[active];
      if (command) choose(command);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-[14vh]"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-[min(560px,90vw)] overflow-hidden rounded-card border border-line bg-surface shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        <div className="flex items-center gap-3 border-b border-line/40 px-4">
          <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search commands and pages…"
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="shrink-0 rounded-control p-1 text-muted transition-colors hover:bg-hover hover:text-foreground"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <ul className="max-h-[50vh] overflow-y-auto py-1.5">
          {matches.length === 0 && (
            <li className="px-4 py-3 text-sm text-muted">No matching command.</li>
          )}
          {matches.map((command, index) => (
            <li key={command.id}>
              <button
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(command)}
                className={`flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm transition-colors ${
                  index === active ? "bg-sunken text-foreground" : "text-subtle"
                }`}
              >
                <span className="min-w-0 truncate">{command.label}</span>
                {command.hint && (
                  <kbd className="shrink-0 rounded-control border border-line/60 bg-background px-2 py-0.5 text-[11px] text-muted">
                    {command.hint}
                  </kbd>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
