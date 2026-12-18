import { ArrowUpRight, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useItems } from "@/hooks/useItems";
import { usePreferences } from "@/hooks/usePreferences";
import { loadSession } from "@/services/session";
import type {
  EventData,
  FocusSessionData,
  GoalData,
  TaskData,
} from "@shared/types";

const DAY_MS = 86_400_000;

function todayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function formatMinutes(total: number): string {
  if (total <= 0) return "0m";
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/**
 * Screen 07 — Dashboard.
 *
 * Everything shown here is computed from the workspace records: a brand new
 * account starts at zero, and every number moves as the user creates data.
 */
export function DashboardView() {
  const navigate = useNavigate();
  const { prefs } = usePreferences();

  const tasks = useItems<TaskData>("tasks");
  const goals = useItems<GoalData>("goals");
  const events = useItems<EventData>("events");
  const sessions = useItems<FocusSessionData>("focus_sessions");

  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  // Live clock for the terminal-style time shown in the greeting header.
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // --- Focus timer -------------------------------------------------------
  const focusMinutes = prefs.focus.focusMinutes;
  const [remaining, setRemaining] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(
      () => setRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [running]);

  const sessionsToday = useMemo(() => {
    const key = todayKey();
    return sessions.items.filter((item) => item.data.date === key).length;
  }, [sessions.items]);

  useEffect(() => {
    if (!running || remaining > 0) return;
    // Session complete — persist it so Analytics and the chart pick it up.
    setRunning(false);
    setRemaining(focusMinutes * 60);
    void sessions.create({
      minutes: focusMinutes,
      date: todayKey(),
      label: "Deep work",
    });
    // `sessions.create` identity changes with the store snapshot; running the
    // effect once per completed countdown is what matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, running, focusMinutes]);

  // --- Derived numbers ---------------------------------------------------
  const doneTasks = tasks.items.filter((item) => item.data.status === "done").length;
  const openTasks = tasks.items.length - doneTasks;

  const weekStart = Date.now() - 7 * DAY_MS;
  const weekMinutes = sessions.items
    .filter((item) => Date.parse(`${item.data.date}T00:00:00`) >= weekStart - DAY_MS)
    .reduce((sum, item) => sum + (item.data.minutes ?? 0), 0);

  const activeGoals = goals.items.filter((item) => (item.data.progress ?? 0) < 100).length;
  const dueSoon = goals.items.filter((item) => {
    if (!item.data.due) return false;
    const due = Date.parse(item.data.due);
    return !Number.isNaN(due) && due <= Date.now() + 7 * DAY_MS && (item.data.progress ?? 0) < 100;
  }).length;

  const upcoming = events.items.filter((item) => {
    const at = Date.parse(`${item.data.date}T00:00:00`);
    return !Number.isNaN(at) && at >= Date.now() - DAY_MS && at < Date.now() + 7 * DAY_MS;
  }).length;

  const weekBars = useMemo(() => {
    const labels = ["S", "M", "T", "W", "T", "F", "S"];
    return Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(Date.now() - (6 - offset) * DAY_MS);
      const key = todayKey(date);
      const minutes = sessions.items
        .filter((item) => item.data.date === key)
        .reduce((sum, item) => sum + (item.data.minutes ?? 0), 0);
      return { key, day: labels[date.getDay()], minutes };
    });
  }, [sessions.items]);

  const peak = Math.max(...weekBars.map((bar) => bar.minutes), 0);

  const todayTasks = tasks.items.slice(0, 5);
  const firstName = (loadSession()?.name ?? "").split(" ")[0] || "there";

  const stats = [
    {
      label: "Tasks completed",
      value: String(doneTasks),
      note: openTasks > 0 ? `${openTasks} still open` : "Nothing open right now",
    },
    {
      label: "Focus time",
      value: formatMinutes(weekMinutes),
      note: sessionsToday > 0 ? `${sessionsToday} session(s) today` : "No sessions yet",
    },
    {
      label: "Active goals",
      value: String(activeGoals),
      note: dueSoon > 0 ? `${dueSoon} due this week` : "Nothing due this week",
    },
    {
      label: "Upcoming",
      value: String(upcoming),
      note: "Next 7 days",
    },
  ];

  async function handleAddTask() {
    const title = draft.trim();
    if (!title) return;
    setAdding(true);
    try {
      await tasks.create({ title, status: "todo", priority: "medium" });
      setDraft("");
    } finally {
      setAdding(false);
    }
  }

  function toggleTask(id: string, task: TaskData) {
    void tasks.update(id, {
      ...task,
      status: task.status === "done" ? "todo" : "done",
    });
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="px-[clamp(20px,2.5vw,32px)] py-[clamp(20px,3vh,32px)]">
      {/* Greeting */}
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[13px] text-muted">kivo@KIVO:~$</span>
        <span className="min-w-0 font-mono text-[15px] text-foreground">
          {now.toLocaleTimeString(undefined, { hour12: true })}
        </span>
      </div>
      <p className="text-[13px] text-muted">
        {new Date().toLocaleDateString(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })}
      </p>
      <h1 className="mt-2 text-[clamp(24px,2.4vw,30px)] font-semibold tracking-tight text-foreground">
        {greeting}, {firstName}.
      </h1>
      <p className="mt-1.5 text-[15px] text-subtle">
        {tasks.items.length === 0 && goals.items.length === 0 && events.items.length === 0
          ? "Your workspace is empty — create your first task below to get going."
          : "Here is your overview for today."}
      </p>

      {/* Stats */}
      <div className="mt-[clamp(20px,3vh,32px)] grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-[clamp(12px,1.5vw,20px)]">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-card border border-line bg-surface px-5 py-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {stat.label}
            </p>
            <p className="mt-3 text-[clamp(28px,2.6vw,34px)] font-semibold leading-none tracking-tight text-foreground">
              {stat.value}
            </p>
            <p className="mt-3.5 text-[13px] text-muted">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="mt-[clamp(14px,2vh,24px)] grid grid-cols-1 gap-[clamp(14px,1.8vw,24px)] min-[1180px]:grid-cols-[1.25fr_1fr]">
        {/* Today's tasks */}
        <section className="rounded-card border border-line bg-surface px-7 py-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              Today&apos;s tasks
            </h2>
            <button
              type="button"
              onClick={() => navigate("/app/tasks")}
              className="flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-foreground"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>

          <div className="mt-5 h-px w-full bg-line/40" />

          {/* Quick add — the dashboard is where a new workspace starts */}
          <div className="mt-4 flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleAddTask();
              }}
              placeholder="Add a task and press Enter..."
              className="h-10 min-w-0 flex-1 rounded-control border border-line bg-background px-4 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <Button size="sm" disabled={adding || !draft.trim()} onClick={handleAddTask}>
              <Plus className="h-4 w-4" strokeWidth={2} />
              {adding ? "Adding…" : "Add"}
            </Button>
          </div>

          <ul className="mt-2">
            {todayTasks.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">
                No tasks yet — add your first one above.
              </li>
            )}
            {todayTasks.map((task) => {
              const done = task.data.status === "done";
              return (
                <li
                  key={task.id}
                  className="flex items-center gap-4 border-b border-line/25 py-4 last:border-b-0"
                >
                  <button
                    type="button"
                    aria-label={done ? "Mark as not done" : "Mark as done"}
                    onClick={() => toggleTask(task.id, task.data)}
                    className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border transition-colors ${
                      done ? "border-primary bg-primary" : "border-line/70"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm ${
                        done ? "text-muted line-through" : "text-foreground"
                      }`}
                    >
                      {task.data.title}
                    </span>
                    <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {task.data.project ?? "Inbox"}
                      {task.data.due ? ` · ${task.data.due}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {done ? "Completed" : task.data.status === "doing" ? "In progress" : "Upcoming"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          <section className="rounded-card border border-line bg-surface px-7 py-6">
            <h2 className="text-base font-semibold text-foreground">
              Focus session
            </h2>
            <p className="mt-1.5 text-[13px] text-muted">
              Deep work · {focusMinutes} minute session · session{" "}
              {sessionsToday + 1} of {prefs.focus.sessionsBeforeLongBreak}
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
                  {running ? "Pause session" : remaining === focusMinutes * 60 ? "Start focus" : "Resume session"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setRunning(false);
                    setRemaining(focusMinutes * 60);
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>
          </section>

          <section className="rounded-card border border-line bg-surface px-7 py-6">
            <h2 className="text-base font-semibold text-foreground">
              Weekly activity
            </h2>

            {peak === 0 ? (
              <p className="mt-7 pb-4 text-center text-sm text-muted">
                No focus time yet — start a session above and this fills in.
              </p>
            ) : (
              <div className="mt-7 flex h-[112px] items-end justify-between gap-4">
                {weekBars.map((bar) => (
                  <div key={bar.key} className="flex h-full flex-col justify-end gap-3">
                    <div
                      className="w-[22px] rounded-t-[6px] bg-foreground"
                      style={{
                        height: `${Math.max(Math.round((bar.minutes / peak) * 100), bar.minutes > 0 ? 8 : 0)}%`,
                      }}
                      title={`${bar.minutes} min`}
                    />
                    <span className="text-center text-[11px] text-muted">
                      {bar.day}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
