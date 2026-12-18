import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Cloud,
  Flag,
  Search,
  Timer,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { useItems } from "@/hooks/useItems";
import { usePreferences } from "@/hooks/usePreferences";
import type { NotificationData } from "@shared/types";

const TABS = [
  { id: "all", label: "All activity" },
  { id: "reminders", label: "Reminders" },
  { id: "tasks", label: "Tasks" },
  { id: "system", label: "System" },
];

const ICONS = [CheckCircle2, Flag, Timer, Cloud];

function kindOf(item: NotificationData): string {
  return item.kind ?? "system";
}

/**
 * Screen 17 — Notifications Center.
 * The feed is real data from the `notifications` domain; the tabs,
 * search, mark-read and the delivery toggles all work.
 */
export function NotificationsView() {
  const notifications = useItems<NotificationData>("notifications");
  const { prefs, set } = usePreferences();

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  // All hooks run before any early return.
  const filtered = useMemo(() => {
    let list = notifications.items;
    if (tab !== "all") {
      list = list.filter((item) => kindOf(item.data) === tab);
    }
    if (query.trim()) {
      const queryText = query.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.data.title.toLowerCase().includes(queryText) ||
          (item.data.description ?? "").toLowerCase().includes(queryText),
      );
    }
    return list;
  }, [notifications.items, tab, query]);

  const unreadCount = filtered.filter((item) => !item.data.read).length;

  if (notifications.loading && !notifications.loaded) {
    return (
      <ModulePage
        icon={Bell}
        title="Notifications Center"
        subtitle="Review reminders and control which updates reach you."
        action={null}
      >
        Loading…
      </ModulePage>
    );
  }
  if (notifications.error) {
    return (
      <ModulePage
        icon={Bell}
        title="Notifications Center"
        subtitle="Review reminders and control which updates reach you."
        action={null}
      >
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {notifications.error}{" "}
          <button
            type="button"
            className="underline hover:text-foreground"
            onClick={() => void notifications.reload()}
          >
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  async function markRead(id: string) {
    const item = notifications.items.find((entry) => entry.id === id);
    if (!item || item.data.read) return;
    await notifications.update(id, { ...item.data, read: true });
  }

  async function markAllRead() {
    for (const item of notifications.items) {
      if (!item.data.read) {
        await notifications.update(item.id, { ...item.data, read: true });
      }
    }
  }

  return (
    <ModulePage
      icon={Bell}
      title="Notifications Center"
      subtitle="Review reminders and control which updates reach you."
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
      {/* Filter bar */}
      <div className="mt-[clamp(18px,3vh,30px)] flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors duration-150 ${
                t.id === tab
                  ? "border border-line/70 font-medium text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          className="min-w-[176px]"
          onClick={() => void markAllRead()}
          disabled={unreadCount === 0}
        >
          <CheckCheck className="h-4 w-4" strokeWidth={2} />
          Mark all read
        </Button>
      </div>

      {/* Activity + preferences */}
      <div className="mt-[clamp(14px,2.2vh,22px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,28px)] py-[clamp(18px,2.6vh,26px)]">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Recent activity
          </h2>

          {filtered.length === 0 && (
            <p className="mt-5 text-sm text-muted">All caught up — no matching notifications.</p>
          )}
          <ul className="mt-5 flex flex-col">
            {filtered.map((item) => {
              const Icon = ICONS[item.data.kind === "task" ? 0 : item.data.kind === "goal" ? 1 : item.data.kind === "focus" ? 2 : 3];
              return (
                <li
                  key={item.id}
                  className="flex cursor-pointer items-center gap-4 border-b border-line/30 py-4 last:border-b-0"
                  onClick={() => void markRead(item.id)}
                >
                  <Icon
                    className="h-5 w-5 shrink-0 text-foreground"
                    strokeWidth={1.75}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-foreground">
                      {item.data.title}
                    </span>
                    <span className="mt-1 block text-[13px] text-muted">
                      {item.data.description ?? ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-subtle">
                    {!item.data.read && "Unread"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="flex flex-col gap-[clamp(14px,1.6vw,22px)]">
          <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,28px)] py-[clamp(18px,2.6vh,26px)]">
            <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
              Delivery preferences
            </h2>

            <ul className="mt-5 flex flex-col">
              <li className="flex items-center gap-4 border-b border-line/30 py-4 last:border-b-0">
                <Bell className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-foreground">Reminders</span>
                  <span className="mt-1 block text-[13px] text-muted">
                    Notify me about due tasks and upcoming events.
                  </span>
                </span>
                <Toggle
                  label="Reminders"
                  checked={prefs.reminders}
                  onChange={() => set({ reminders: !prefs.reminders })}
                />
              </li>
            </ul>

            <p className="mt-6 text-[13px] text-muted">
              Quiet hours: {String(prefs.quietHours.start).padStart(2, "0")}:00 →{" "}
              {String(prefs.quietHours.end).padStart(2, "0")}:00.
            </p>
          </section>

          <section className="flex items-center gap-4 rounded-card border border-line bg-surface px-[clamp(18px,2vw,28px)] py-[clamp(18px,2.6vh,26px)]">
            <Bell className="h-6 w-6 shrink-0 text-foreground" strokeWidth={1.75} />
            <span>
              <span className="block text-sm text-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </span>
              <span className="mt-1 block text-[13px] text-muted">
                {unreadCount > 0 ? "Open the activity list to review them." : "No unread notifications."}
              </span>
            </span>
          </section>
        </div>
      </div>
    </ModulePage>
  );
}
