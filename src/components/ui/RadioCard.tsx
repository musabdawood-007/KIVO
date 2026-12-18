import type { ReactNode } from "react";

interface RadioCardProps {
  selected: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
}

/**
 * Selectable option card with a custom radio indicator (setup flows).
 */
export function RadioCard({ selected, onSelect, title, description, children }: RadioCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full items-start gap-3 rounded-control border px-4 py-3.5 text-left transition-colors duration-150 ${
        selected ? "border-line bg-sunken" : "border-line hover:bg-hover"
      }`}
    >
      <span
        className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${
          selected ? "border-primary" : "border-line"
        }`}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        {description && (
          <span className="mt-0.5 block text-[13px] leading-snug text-muted">
            {description}
          </span>
        )}
        {children}
      </span>
    </button>
  );
}
