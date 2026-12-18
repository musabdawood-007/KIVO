import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

interface FocusSessionCardProps {
  /** Focus duration in minutes. */
  focusMinutes: number;
  /** Sessions completed today (for the card note). */
  sessionsToday: number;
  /** Total sessions before a long break (for the card note). */
  sessionsBeforeLongBreak: number;
  /** Called when the countdown finishes (persists the session). */
  onComplete: () => void;
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * The Dashboard "Focus session" card. The countdown lives INSIDE this
 * component, so only this small card re-renders every second — the rest
 * of the Dashboard stays stable (keeps the app smooth).
 */
export function FocusSessionCard({
  focusMinutes,
  sessionsToday,
  sessionsBeforeLongBreak,
  onComplete,
}: FocusSessionCardProps) {
  const totalSeconds = focusMinutes * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(false);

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
    setRemaining(totalSeconds);
  }, [remaining, running, totalSeconds, onComplete]);

  return (
    <section className="rounded-card border border-line bg-surface px-7 py-6">
      <h2 className="text-base font-semibold text-foreground">
        Focus session
      </h2>
      <p className="mt-1.5 text-[13px] text-muted">
        Deep work · {focusMinutes} minute session · session{" "}
        {sessionsToday + 1} of {sessionsBeforeLongBreak}
      </p>

      <div className="mt-5 flex items-center justify-between">
        <span className="text-[34px] font-semibold leading-none tracking-tight text-foreground">
          {formatClock(remaining)}
        </span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setRunning((value) => !value)}
            className="min-w-[132px]"
          >
            {running
              ? "Pause session"
              : remaining === totalSeconds
                ? "Start focus"
                : "Resume session"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setRunning(false);
              setRemaining(totalSeconds);
            }}
          >
            Reset
          </Button>
        </div>
      </div>
    </section>
  );
}
