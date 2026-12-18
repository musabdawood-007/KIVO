import {
  BookOpen,
  Code,
  Flag,
  GraduationCap,
  PersonStanding,
  Plus,
  Search,
} from "lucide-react";
import { useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useItems } from "@/hooks/useItems";
import { useNewItemShortcut } from "@/hooks/useNewItemShortcut";
import type { DataRecord } from "@shared/types";
import type { GoalData, HabitData } from "@shared/types";

const GOAL_ICONS = [GraduationCap, PersonStanding, Code, BookOpen];

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function isoDays(count: number): string[] {
  const days: string[] = [];
  const now = new Date();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getTime() - offset * 86_400_000);
    days.push(date.toISOString().slice(0, 10));
  }
  return days;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function streakOf(habits: DataRecord<HabitData>[]): number {
  // Consecutive days ending today that at least one habit was completed on.
  const days = new Set<string>();
  for (const habit of habits) {
    for (const day of habit.data.days ?? []) days.add(day);
  }
  let streak = 0;
  const now = new Date();
  if (!days.has(dateKey(now))) return 0;
  let cursor = new Date(now.getTime() - 86_400_000);
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}

function weekCompletion(habits: DataRecord<HabitData>[]): number {
  // Share of the 7 days (ending today) that at least one habit did.
  if (habits.length === 0) return 0;
  const days = isoDays(7);
  const set = new Set<string>();
  for (const habit of habits) for (const day of habit.data.days ?? []) set.add(day);
  const done = days.filter((day) => set.has(day)).length;
  return Math.round((done / days.length) * 100);
}

/**
 * Screen 13 — Goals & Habits.
 * Goals and habits come from the database; progress buttons and habit
 * day toggles persist immediately.
 */
export function GoalsView() {
  const goals = useItems<GoalData>("goals");
  const habits = useItems<HabitData>("habits");

  const [query, setQuery] = useState("");
  const [showGoalForm, setShowGoalForm] = useState(false);
  useNewItemShortcut(() => setShowGoalForm(true));
  const [newTitle, setNewTitle] = useState("");
  const [newTarget, setNewTarget] = useState("");

  // Habit form
  const [habitTitle, setHabitTitle] = useState("");

  if (goals.loading && !goals.loaded) {
    return <ModulePage icon={Flag} title="Goals & Habits" subtitle="Turn longer-term intentions into small, trackable actions." action={null}>Loading…</ModulePage>;
  }
  if (goals.error || habits.error) {
    const error = goals.error ?? habits.error;
    return (
      <ModulePage icon={Flag} title="Goals & Habits" subtitle="Turn longer-term intentions into small, trackable actions." action={null}>
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {error} —{" "}
          <button type="button" className="underline hover:text-foreground" onClick={() => void goals.reload()}>
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  const stats = [
    {
      label: "Active goals",
      value: String(goals.items.filter((item) => (item.data.progress ?? 0) < 100).length),
      note: "Not finished yet",
    },
    {
      label: "Habits tracked",
      value: String(habits.items.length),
      note: "Daily routines",
    },
    {
      label: "Current streak",
      value: `${streakOf(habits.items)} days`,
      note: "Consecutive days",
    },
    {
      label: "Weekly completion",
      value: `${weekCompletion(habits.items)}%`,
      note: "Habit days this week",
    },
  ];

  const filteredGoals = goals.items.filter(
    (goal) =>
      goal.data.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      (goal.data.target ?? "").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const filteredHabits = habits.items.filter((habit) => habit.data.title.toLowerCase().includes(query.trim().toLowerCase()));

  const recentDays = isoDays(7);

  async function createGoal() {
    if (!newTitle.trim()) return;
    await goals.create({ title: newTitle.trim(), progress: 0, target: newTarget.trim() || undefined });
    setNewTitle("");
    setNewTarget("");
    setShowGoalForm(false);
  }

  async function createHabit() {
    if (!habitTitle.trim()) return;
    await habits.create({ title: habitTitle.trim() });
    setHabitTitle("");
  }

  function shiftProgress(id: string, current: number, delta: number) {
    const next = Math.max(0, Math.min(100, current + delta));
    const record = goals.items.find((item) => item.id === id);
    if (!record) return;
    void goals.update(id, { ...record.data, progress: next });
  }

  function toggleHabitDay(habit: DataRecord<HabitData>, day: string) {
    const days = new Set(habit.data.days ?? []);
    if (days.has(day)) days.delete(day);
    else days.add(day);
    void habits.update(habit.id, { ...habit.data, days: Array.from(days).sort() });
  }

  return (
    <ModulePage
      icon={Flag}
      title="Goals & Habits"
      subtitle="Turn longer-term intentions into small, trackable actions."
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
        {stats.map((stat) => (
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

      {/* Goals + habits */}
      <div className="mt-[clamp(14px,2.2vh,22px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {/* Goals */}
        <section className="rounded-card border border-line bg-surface px-[clamp(20px,2.4vw,30px)] py-[clamp(18px,2.6vh,26px)]">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
              Your goals
            </h2>
            <Button size="sm" className="min-w-[124px]" onClick={() => setShowGoalForm((v) => !v)}>
              <Plus className="h-4 w-4" strokeWidth={2} />
              {showGoalForm ? "Cancel" : "New goal"}
            </Button>
          </div>

          {showGoalForm && (
            <div className="mt-6 flex flex-col gap-3 rounded-card border border-line bg-background p-4">
              <Input label="Goal" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="What do you want?" />
              <Input label="Target (optional)" value={newTarget} onChange={(e) => setNewTarget(e.target.value)} placeholder="e.g. Ship v2" />
              <Button size="sm" onClick={() => void createGoal()} disabled={!newTitle.trim()}>
                Create
              </Button>
            </div>
          )}

          <ul className="mt-6 flex flex-col">
            {filteredGoals.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">No goals yet.</li>
            )}
            {filteredGoals.map((goal, index) => {
              const Icon = GOAL_ICONS[index % GOAL_ICONS.length];
              const percent = goal.data.progress ?? 0;
              return (
                <li
                  key={goal.id}
                  className="flex items-center gap-4 border-b border-line/30 py-[clamp(14px,2vh,20px)]"
                >
                  <Icon className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-foreground">{goal.data.title}</span>
                    <span className="mt-1.5 block text-[13px] text-muted">
                      {goal.data.target ?? "No target"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Increase progress for ${goal.data.title}`}
                      onClick={() => shiftProgress(goal.id, percent, 10)}
                      className="rounded-control px-2 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground"
                    >
                      +
                    </button>
                    <span className="w-10 text-right text-sm text-foreground">{percent}%</span>
                    <button
                      type="button"
                      aria-label={`Decrease progress for ${goal.data.title}`}
                      onClick={() => shiftProgress(goal.id, percent, -10)}
                      disabled={percent <= 0}
                      className="rounded-control px-2 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground disabled:opacity-40"
                    >
                      −
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Habits */}
        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,26px)] py-[clamp(18px,2.6vh,26px)]">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
              Daily habits
            </h2>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={habitTitle}
                onChange={(event) => setHabitTitle(event.target.value)}
                placeholder="New habit…"
                className="h-9 w-[140px] rounded-control border border-line bg-background px-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <Button size="sm" onClick={() => void createHabit()} disabled={!habitTitle.trim()}>
                Add
              </Button>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-[clamp(18px,3.4vh,34px)]">
            <div className="flex items-center justify-end gap-[10px] pr-1">
              {recentDays.map((day) => {
                const today = day === recentDays[recentDays.length - 1];
                return (
                  <span key={day} className="w-4 text-center text-[11px] font-semibold text-muted">
                    {today ? "Today" : DAY_LABELS[recentDays.indexOf(day) % 7]}
                  </span>
                );
              })}
            </div>

            {filteredHabits.length === 0 && (
              <p className="text-sm text-muted">No habits yet.</p>
            )}
            {filteredHabits.map((habit) => (
              <div key={habit.id} className="flex items-center justify-between gap-4">
                <span className="min-w-0 truncate text-sm text-foreground">{habit.data.title}</span>
                <span className="flex shrink-0 items-center gap-[10px] pr-1">
                  {recentDays.map((day) => {
                    const done = (habit.data.days ?? []).includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-label={`${habit.data.title} ${done ? "not " : ""}on ${day}`}
                        onClick={() => toggleHabitDay(habit, day)}
                        className={`h-4 w-4 rounded-[4px] border transition-colors ${
                          done ? "border-primary bg-primary" : "border-line/70"
                        }`}
                      />
                    );
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ModulePage>
  );
}
