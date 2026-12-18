import { useEffect, useState } from "react";

/**
 * Terminal-styled live clock for the Dashboard.
 *
 * A dark "terminal" panel whose prompt updates with the current time,
 * re-rendering every second. Pure presentation — no data involved.
 */
export function LiveTimeTerminal() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const time = now.toLocaleTimeString(undefined, { hour12: false });
  const date = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <section className="rounded-card border border-line bg-surface px-7 py-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
        Live time
      </p>
      <div className="mt-4 brand-plate flex items-center gap-2 rounded-control px-3 py-2">
        <span className="shrink-0 text-[13px] text-muted">kivo@KIVO:~$</span>
        <span className="min-w-0 font-mono text-[15px] leading-none tracking-wider text-foreground">
          {time}
        </span>
      </div>
      <p className="mt-2.5 text-[13px] text-subtle">{date}</p>
    </section>
  );
}
