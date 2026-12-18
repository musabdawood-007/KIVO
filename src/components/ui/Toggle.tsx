interface ToggleProps {
  checked?: boolean;
  disabled?: boolean;
  /** Accessible label for the switch. */
  label: string;
  onChange?: () => void;
}

/**
 * On/off switch used in Settings & Security rows: blue fill when on,
 * muted outline when off (Figma 15–19).
 */
export function Toggle({ checked = false, disabled = false, label, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-150 disabled:opacity-40 ${
        checked ? "border-primary bg-primary" : "border-line/70 bg-background"
      }`}
    >
      <span
        className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full transition-all duration-150 ${
          checked ? "left-[26px] bg-primary-foreground" : "left-[3px] bg-line"
        }`}
      />
    </button>
  );
}
