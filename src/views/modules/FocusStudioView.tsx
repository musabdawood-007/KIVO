import { BellOff, Music, Search, Timer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { useItems } from "@/hooks/useItems";
import { usePreferences } from "@/hooks/usePreferences";
import { useAmbientSound } from "@/hooks/useAmbientSound";
import type { FocusSessionData } from "@shared/types";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Screen 12 — Focus Studio.
 * A real countdown (start/pause/reset) driven by the focus duration in
 * preferences; completed focus sessions are persisted to the database.
 */
export function FocusStudioView() {
  const sessions = useItems<FocusSessionData>("focus_sessions");
  const { prefs, set } = usePreferences();

  const focusSeconds = (prefs.focus.focusMinutes ?? 25) * 60;
  const [remaining, setRemaining] = useState(focusSeconds);
  const [running, setRunning] = useState(false);

  // Ambient sound plays only while the session is running AND the
  // "Ambient sound" preference is on.
  useAmbientSound(prefs.focus.ambientSounds && running);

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
    // Persist the finished session.
    void sessions.create({
      minutes: prefs.focus.focusMinutes,
      date: todayISO(),
      label: "Deep work",
    });
    setRemaining(focusSeconds);
  }, [remaining, running, focusSeconds, prefs.focus.focusMinutes, sessions]);

  const totalMinutes = useMemo(
    () => sessions.items.reduce((sum, item) => sum + (item.data.minutes ?? 0), 0),
    [sessions.items],
  );

  const todaySessions = useMemo(
    () => sessions.items.filter((item) => item.data.date === todayISO()),
    [sessions.items],
  );

  if (sessions.loading && !sessions.loaded) {
    return <ModulePage icon={Timer} title="Focus Studio" subtitle="A quiet space for intentional work and recovery." action={null}>Loading…</ModulePage>;
  }
  if (sessions.error) {
    return (
      <ModulePage icon={Timer} title="Focus Studio" subtitle="A quiet space for intentional work and recovery." action={null}>
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {sessions.error} —{" "}
          <button type="button" className="underline hover:text-foreground" onClick={() => void sessions.reload()}>
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  return (
    <ModulePage
      icon={Timer}
      title="Focus Studio"
      subtitle="A quiet space for intentional work and recovery."
      action={
        <div className="flex h-11 w-[clamp(220px,22vw,280px)] items-center gap-3 rounded-control border border-line bg-background px-4">
          <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <input
            type="text"
            placeholder="Search this section..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </div>
      }
    >
      <div className="mt-[clamp(18px,3vh,30px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        {/* Current session */}
        <section className="flex flex-col rounded-card border border-line bg-surface px-[clamp(20px,2.4vw,32px)] py-[clamp(20px,3vh,32px)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Current session
          </p>
          <h2 className="mt-4 text-[clamp(20px,1.9vw,24px)] font-semibold tracking-tight text-foreground">
            Deep work session
          </h2>

          <div className="mt-[clamp(24px,5vh,56px)] flex flex-col items-center">
            <span className="text-[clamp(56px,7vw,88px)] font-bold leading-none tracking-tight text-foreground">
              {formatClock(remaining)}
            </span>
            <span className="mt-5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Focus · {prefs.focus.focusMinutes} minute session
            </span>
            <div className="mt-5 w-full max-w-[520px]">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500"
                  style={{ width: `${Math.round(((focusSeconds - remaining) / focusSeconds) * 100)}%` }}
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

          <div className="mt-[clamp(24px,4.5vh,44px)] h-px w-full bg-line/40" />

          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Session settings
          </p>
          <div className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
            <span className="text-sm text-foreground">Focus {prefs.focus.focusMinutes} min</span>
            <span className="text-sm text-foreground">Short break {prefs.focus.breakMinutes} min</span>
            <span className="text-sm text-foreground">Long break {prefs.focus.longBreakMinutes} min</span>
            <span className="text-sm text-foreground">Sessions before long break: {prefs.focus.sessionsBeforeLongBreak}</span>
          </div>
        </section>

        {/* Right column */}
        <div className="flex flex-col gap-[clamp(14px,1.6vw,22px)]">
          <section className="rounded-card border border-line bg-surface px-6 py-6">
            <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
              Today&apos;s focus
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="rounded-card border border-line/70 px-4 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Total focus
                </p>
                <p className="mt-2.5 text-[clamp(24px,2.2vw,30px)] font-semibold leading-none tracking-tight text-foreground">
                  {(totalMinutes / 60).toFixed(1)}h
                </p>
                <p className="mt-2.5 text-[12px] text-muted">{totalMinutes} minutes</p>
              </div>
              <div className="rounded-card border border-line/70 px-4 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Sessions today
                </p>
                <p className="mt-2.5 text-[clamp(24px,2.2vw,30px)] font-semibold leading-none tracking-tight text-foreground">
                  {todaySessions.length}
                </p>
                <p className="mt-2.5 text-[12px] text-muted">Completed sessions</p>
              </div>
            </div>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Recent sessions
            </p>
            <ul className="mt-3.5 flex flex-col gap-2.5">
              {sessions.items.length === 0 && (
                <li className="text-sm text-muted">No sessions yet.</li>
              )}
              {sessions.items.slice(0, 5).map((session) => (
                <li key={session.id} className="flex items-center gap-4 text-sm">
                  <span className="text-muted">
                    {session.data.minutes ?? 0} min
                  </span>
                  <span className="text-foreground">{session.data.label ?? "Focus"}</span>
                  <span className="text-muted">{session.data.date}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-card border border-line bg-surface px-6 py-6">
            <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
              Focus preferences
            </h2>

            <ul className="mt-5 flex flex-col">
              <li className="flex items-center gap-4 border-b border-line/30 py-4 last:border-b-0">
                <BellOff className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-foreground">Do not disturb</span>
                  <span className="mt-1 block text-[13px] text-muted">Silence notifications during a session.</span>
                </span>
                <Toggle
                  label="Do not disturb"
                  checked={prefs.focus.doNotDisturb}
                  onChange={() => set({ focus: { ...prefs.focus, doNotDisturb: !prefs.focus.doNotDisturb } })}
                />
              </li>
              <li className="flex items-center gap-4 border-b border-line/30 py-4 last:border-b-0">
                <Music className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-foreground">Ambient sound</span>
                  <span className="mt-1 block text-[13px] text-muted">Optional background audio.</span>
                </span>
                <Toggle
                  label="Ambient sound"
                  checked={prefs.focus.ambientSounds}
                  onChange={() => set({ focus: { ...prefs.focus, ambientSounds: !prefs.focus.ambientSounds } })}
                />
              </li>
            </ul>
          </section>
        </div>
      </div>
    </ModulePage>
  );
}
