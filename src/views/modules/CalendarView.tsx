import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useItems } from "@/hooks/useItems";
import { useNewItemShortcut } from "@/hooks/useNewItemShortcut";
import type { DataRecord } from "@shared/types";
import type { EventData } from "@shared/types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function isoKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function monthGrid(year: number, month: number): (Date | null)[][] {
  // Monday-first grid for the given month.
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // days since Monday
  const start = new Date(year, month, 1 - startOffset);
  const weeks: (Date | null)[][] = [];
  let week: (Date | null)[] = [];
  for (let dayOffset = 0; dayOffset < 42; dayOffset += 1) {
    const date = new Date(start.getTime() + dayOffset * 86_400_000);
    const inMonth = date.getMonth() === month;
    week.push(inMonth ? date : null);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length > 0) weeks.push(week);
  return weeks;
}

function formatEventDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/**
 * Screen 11 — Calendar.
 * The visible month is real state; events come from the `events` domain
 * and "New event" persists a real event.
 */
export function CalendarView() {
  const events = useItems<EventData>("events");

  const [cursor, setCursor] = useState(() => new Date());
  const [showCreate, setShowCreate] = useState(false);
  useNewItemShortcut(() => setShowCreate(true));
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(() => isoKey(new Date()));
  const [newTime, setNewTime] = useState("09:00");

  const grid = useMemo(() => monthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);

  const byDate = useMemo(() => {
    const map = new Map<string, DataRecord<EventData>[]>();
    for (const event of events.items) {
      const list = map.get(event.data.date) ?? [];
      list.push(event);
      map.set(event.data.date, list);
    }
    return map;
  }, [events.items]);

  const upNext = useMemo(() => {
    return events.items
      .filter((event) => event.data.date >= isoKey(new Date()))
      .sort((a, b) => {
        if (a.data.date !== b.data.date) return a.data.date.localeCompare(b.data.date);
        return (a.data.time ?? "99:99").localeCompare(b.data.time ?? "99:99");
      })
      .slice(0, 5);
  }, [events.items]);

  if (events.loading && !events.loaded) {
    return <ModulePage icon={CalendarDays} title="Calendar" subtitle="Your schedule, deadlines and upcoming commitments." action={null}>Loading…</ModulePage>;
  }
  if (events.error) {
    return (
      <ModulePage icon={CalendarDays} title="Calendar" subtitle="Your schedule, deadlines and upcoming commitments." action={null}>
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {events.error} —{" "}
          <button type="button" className="underline hover:text-foreground" onClick={() => void events.reload()}>
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  function createEvent() {
    if (!newTitle.trim() || !newDate) return;
    void events.create({
      title: newTitle.trim(),
      date: newDate,
      time: newTime || null,
      notes: "",
    });
    setNewTitle("");
    setShowCreate(false);
  }

  return (
    <ModulePage
      icon={CalendarDays}
      title="Calendar"
      subtitle="Your schedule, deadlines and upcoming commitments."
      action={
        <Button size="sm" className="min-w-[150px]" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" strokeWidth={2} />
          {showCreate ? "Cancel" : "New event"}
        </Button>
      }
    >
      {/* Month switcher */}
      <div className="mt-[clamp(18px,3vh,30px)] flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-[clamp(20px,1.9vw,24px)] font-semibold tracking-tight text-foreground">
          {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </h2>
        <div className="flex items-center gap-2.5">
          <Button size="sm" onClick={() => setCursor(new Date())}>
            Today
          </Button>
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </div>
      </div>

      {/* Weekday header */}
      <div className="mt-[clamp(14px,2.2vh,22px)] grid grid-cols-7 gap-2.5">
        {WEEKDAYS.map((weekday) => (
          <span
            key={weekday}
            className="px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
          >
            {weekday}
          </span>
        ))}
      </div>

      {/* Month grid */}
      <div className="mt-2.5 grid grid-cols-7 gap-2.5">
        {grid.flat().map((date, index) => {
          if (!date) return null;
          const inMonth = date.getMonth() === cursor.getMonth();
          const dayEvents = byDate.get(isoKey(date)) ?? [];
          return (
            <div
              key={index}
              className={`flex min-h-[clamp(64px,9.5vh,96px)] flex-col rounded-card border px-3.5 py-3 ${
                inMonth ? "border-line/70 bg-surface" : "border-line/20 bg-surface/60"
              }`}
            >
              <span className={`text-sm ${inMonth ? "text-foreground" : "text-muted"}`}>
                {date.getDate()}
              </span>
              {dayEvents.map((event) => (
                <span
                  key={event.id}
                  className="mt-2.5 truncate text-[13px] text-subtle"
                  title={event.data.title}
                >
                  {event.data.title}
                </span>
              ))}
            </div>
          );
        })}
      </div>

      {/* New event form */}
      {showCreate && (
        <div className="mt-[clamp(14px,2.2vh,22px)] rounded-card border border-line bg-surface px-6 py-5">
          <h2 className="text-[17px] font-semibold text-foreground">New event</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 min-[640px]:grid-cols-3">
            <Input label="Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Event name" />
            <Input label="Date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            <Input label="Time (optional)" value={newTime} onChange={(e) => setNewTime(e.target.value)} placeholder="09:00" />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button size="sm" onClick={() => createEvent()} disabled={!newTitle.trim() || !newDate}>
              Create event
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Up next */}
      <section className="mt-[clamp(14px,2.2vh,22px)] rounded-card border border-line bg-surface px-6 py-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
          Up next
        </p>
        <div className="mt-4 flex flex-wrap gap-x-16 gap-y-3">
          {upNext.length === 0 && <p className="text-sm text-muted">Nothing scheduled yet.</p>}
          {upNext.map((event) => (
            <p key={event.id} className="flex items-center gap-5 text-sm">
              <span className="text-subtle">{formatEventDate(event.data.date)}</span>
              <span className="text-foreground">{event.data.time ?? ""}</span>
              <span className="text-foreground">{event.data.title}</span>
            </p>
          ))}
        </div>
      </section>
    </ModulePage>
  );
}
