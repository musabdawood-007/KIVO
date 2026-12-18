import { Activity, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useItems } from "@/hooks/useItems";
import type { FocusSessionData, TaskData } from "@shared/types";

const RANGES = [7, 30, 90] as const;
type RangeDays = (typeof RANGES)[number];

const RANGE_LABELS: Record<RangeDays, string> = {
  7: "7 days",
  30: "30 days",
  90: "90 days",
};

function inRange(iso: string, start: Date, end: Date): boolean {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  return date >= startOfDay(start) && date <= startOfDay(end);
}

/**
 * Screen 14 — Analytics & Insights.
 * All numbers are computed from the focus sessions and tasks stored in
 * the workspace; the range selector changes what is shown.
 */
export function AnalyticsView() {
  const sessions = useItems<FocusSessionData>("focus_sessions");
  const tasks = useItems<TaskData>("tasks");

  const [range, setRange] = useState<RangeDays>(30);

  // Search input (kept wired to a filter of the task list)
  const [query, setQuery] = useState("");

  const stats = useMemo(() => {
    if (sessions.loading || tasks.loading) {
      return null;
    }
    if (sessions.error || tasks.error) return null;

    const start = new Date();
    start.setDate(start.getDate() - (range - 1));
    const end = new Date();
    end.setDate(end.getDate());

    const inRangeSessions = sessions.items.filter((item) => inRange(item.data.date, start, end));
    const totalMinutes = inRangeSessions.reduce((sum, item) => sum + (item.data.minutes ?? 0), 0);

    const doneTasks = tasks.items.filter(
      (task) => task.data.status === "done" && task.data.due && inRange(task.data.due, start, end),
    ).length;
    const totalTasks = tasks.items.filter(
      (task) => task.data.status === "done" && task.data.due && inRange(task.data.due, start, end),
    ).length;

    return {
      totalMinutes,
      sessionCount: inRangeSessions.length,
      doneTasks,
      totalTasks,
      avgSessionMinutes:
        inRangeSessions.length === 0
          ? 0
          : Math.round(totalMinutes / inRangeSessions.length),
    };
  }, [sessions.items, tasks.items, range, sessions.loading, tasks.loading]);

  const trend = useMemo(() => {
    if (!stats) return null;
    // 12 buckets across the range
    const start = new Date();
    start.setDate(start.getDate() - (range - 1));
    const end = new Date();
    end.setDate(end.getDate() + 1);
    const totalDays = (end.getTime() - startOfDay(start).getTime()) / 86_400_000;

    const buckets: number[] = new Array(12).fill(0);
    for (const item of sessions.items) {
      if ((item.data.minutes ?? 0) <= 0) continue;
      const date = new Date(`${item.data.date}T00:00:00`);
      if (Number.isNaN(date.getTime())) continue;
      if (date < startOfDay(start) || date > startOfDay(end)) continue;
      const offset = (date.getTime() - startOfDay(start).getTime()) / 86_400_000;
      const index = Math.min(11, Math.floor((offset / totalDays) * 12));
      buckets[index] += item.data.minutes ?? 0;
    }
    const max = Math.max(...buckets, 0);
    return buckets.map((value) => (max > 0 ? Math.round((value / max) * 100) : 0));
  }, [sessions.items, range, stats]);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const task of tasks.items) {
      if (query.trim() && !task.data.title.toLowerCase().includes(query.trim().toLowerCase())) continue;
      const key = task.data.project ?? "Inbox";
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([label, count]) => ({
      label,
      count,
      percent: 100,
    }));
  }, [tasks.items, query]);

  if (!stats || !trend) {
    if (sessions.error || tasks.error) {
      return (
        <ModulePage icon={Activity} title="Analytics & Insights" subtitle="Understand your activity, consistency and progress over time." action={null}>
          <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
            {sessions.error ?? tasks.error} —{" "}
            <button type="button" className="underline hover:text-foreground" onClick={() => void sessions.reload()}>
              Retry
            </button>
          </p>
        </ModulePage>
      );
    }
    return <ModulePage icon={Activity} title="Analytics & Insights" subtitle="Understand your activity, consistency and progress over time." action={null}>Loading…</ModulePage>;
  }

  return (
    <ModulePage
      icon={Activity}
      title="Analytics & Insights"
      subtitle="Understand your activity, consistency and progress over time."
      action={
        <div className="flex h-11 w-[clamp(220px,22vw,280px)] items-center gap-3 rounded-control border border-line bg-background px-4">
          <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search this section..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </div>
      }
    >
      {/* Stats */}
      <div className="mt-[clamp(18px,3vh,30px)] grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-[clamp(12px,1.5vw,20px)]">
        {[
          { label: "Focus hours", value: `${(stats.totalMinutes / 60).toFixed(1)}h`, note: `${stats.sessionCount} sessions` },
          { label: "Tasks completed", value: String(stats.doneTasks), note: `${stats.totalTasks} total in range` },
          { label: "Avg session", value: `${stats.avgSessionMinutes} min`, note: "Across sessions" },
          { label: "Data points", value: String(trend.filter((h) => h > 0).length), note: "Buckets with focus" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-card border border-line bg-surface px-5 py-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {stat.label}
            </p>
            <p className="mt-3 text-[clamp(26px,2.4vw,32px)] font-semibold leading-none tracking-tight text-foreground">
              {stat.value}
            </p>
            <p className="mt-3.5 text-[13px] text-muted">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Trend + category */}
      <div className="mt-[clamp(14px,2.2vh,22px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="rounded-card border border-line bg-surface px-[clamp(20px,2.4vw,30px)] py-[clamp(18px,2.6vh,26px)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
              Productivity trend
            </h2>
            <div className="flex items-center gap-2.5">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-control border px-4 py-1.5 text-sm transition-colors duration-150 ${
                    r === range
                      ? "border-line font-medium text-foreground"
                      : "border-line/40 text-subtle hover:text-foreground"
                  }`}
                >
                  {RANGE_LABELS[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 flex h-[clamp(140px,22vh,210px)] items-end gap-[clamp(10px,1.7vw,26px)]">
            {trend.map((height, index) => (
              <div
                key={index}
                className="w-[clamp(12px,1.6vw,23px)] shrink-0 rounded-t-[3px] bg-primary"
                style={{ height: `${height}%` }}
                title={`${height}% of max`}
              />
            ))}
          </div>

          <div className="mt-3 flex justify-between pr-[6%] text-[12px] text-muted">
            <span>oldest</span>
            <span>latest</span>
          </div>

          <div className="mt-4 h-px w-full bg-line/40" />
        </section>

        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,26px)] py-[clamp(18px,2.6vh,26px)]">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Tasks by project
          </h2>

          <ul className="mt-7 flex flex-col gap-[clamp(16px,2.8vh,28px)]">
            {categories.length === 0 && <li className="text-sm text-muted">No tasks.</li>}
            {categories.map((cat) => (
              <li key={cat.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground">{cat.label}</span>
                  <span className="text-foreground">{cat.count}</span>
                </div>
                <div className="mt-2.5">
                  <ProgressBar value={cat.count > 0 ? 100 : 0} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ModulePage>
  );
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
