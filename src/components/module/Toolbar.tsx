import { ChevronDown, Search } from "lucide-react";
import type { ReactNode } from "react";

interface ToolbarProps {
  placeholder: string;
  /** Right-side controls, e.g. "Filter" and "Sort: Due date". */
  controls?: ReactNode;
  /** Controlled search value; omit to leave the search uncontrolled. */
  search?: string;
  onSearchChange?: (value: string) => void;
}

/**
 * Full-width search bar with right-aligned filter/sort controls.
 * The search input is controlled when `search` is passed.
 */
export function Toolbar({ placeholder, controls, search, onSearchChange }: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-surface px-5 py-3.5">
      <div className="flex min-w-[200px] flex-1 items-center gap-3">
        <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
        <input
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={onSearchChange ? (event) => onSearchChange(event.target.value) : undefined}
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
        />
      </div>

      {controls && <div className="flex items-center gap-6">{controls}</div>}
    </div>
  );
}

/** Small "Label ⌄" control used inside toolbars. */
export function ToolbarControl({
  label,
  onClick,
  active,
}: {
  label: string;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 whitespace-nowrap text-[13px] transition-colors ${
        active ? "text-foreground" : "text-subtle hover:text-foreground"
      }`}
    >
      {label}
      <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} />
    </button>
  );
}
