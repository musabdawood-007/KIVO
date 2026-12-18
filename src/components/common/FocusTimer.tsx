import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useAmbientSound } from "@/hooks/useAmbientSound";

interface FocusTimerProps {
  /** Total focus duration in seconds. */
  focusSeconds: number;
  /** Focus duration in minutes (for the label under the clock). */
  focusMinutes: number;
  /** Whether the "Ambient sound" preference is on. */
  ambientSounds: boolean;
  /** Called when the countdown finishes (the session is persisted). */
  onComplete: () => void;
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * The countdown part of the Focus Studio "Current session" card.
 * The ticking state lives here, so only this small block re-renders
 * every second — the rest of the screen stays stable.
 */
export function FocusTimer({ focusSeconds, focusMinutes, ambientSounds, onComplete }: FocusTimerProps) {
  const [remaining, setRemaining] = useState(focusSeconds);
  const [running, setRunning] = useState(false);

  // Ambient sound plays only while the session is running AND the
  // "Ambient sound" preference is on.
  useAmbientSound(ambientSounds && running);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(
      () => setRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || remaining > 0) return;
    setRunning(false);
    onComplete();
    setRemaining(focusSeconds);
  }, [remaining, running, focusSeconds, onComplete]);

  const progress = ((focusSeconds - remaining) / focusSeconds) * 100;

  return (
    <div className="mt-[clamp(24px,5vh,56px)] flex flex-col items-center">
      <span className="text-[clamp(56px,7vw,88px)] font-bold leading-none tracking-tight text-foreground">
        {formatClock(remaining)}
      </span>
      <span className="mt-5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        Focus · {focusMinutes} minute session
      </span>
      <div className="mt-5 w-full max-w-[520px]">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>
      </div>

      <div className="mt-[clamp(20px,3.5vh,36px)] flex flex-wrap items-center justify-center gap-4">
        <Button
          size="sm"
          className="min-w-[150px]"
          onClick={() => setRunning((value) => !value)}
          disabled={remaining === 0}
        >
          {running ? "Pause session" : remaining === focusSeconds ? "Start focus" : "Resume session"}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setRunning(false);
            setRemaining(focusSeconds);
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
