import { useId } from "react";
import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Rendered above the field in small uppercase caps. */
  label?: string;
  /** Small helper line rendered below the field. */
  hint?: string;
}

/**
 * Text input: black fill, 1px light border, 8px radius.
 * The label is always associated with the field (`id` → `name` → generated),
 * so clicking the label focuses the input and `getByLabel` works in tests.
 */
export function Input({ label, hint, className = "", id, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? props.name ?? generatedId;

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label
          htmlFor={inputId}
          className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none ${className}`}
        {...props}
      />
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
