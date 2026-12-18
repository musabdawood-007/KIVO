interface ProgressBarProps {
  /** 0–100. */
  value: number;
}

/**
 * Thin horizontal progress track: bright white track, blue fill
 * (Figma 09 project cards, 13 habit rows, 14 analytics).
 */
export function ProgressBar({ value }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
