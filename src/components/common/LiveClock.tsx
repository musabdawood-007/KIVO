import { useEffect, useState } from "react";

/**
 * Small terminal-style live clock shown in the Dashboard greeting header.
 * Updates every second, but only this tiny component re-renders — the
 * rest of the view stays stable (keeps the app responsive).
 */
export function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-[13px] text-muted">kivo@KIVO:~$</span>
      <span className="min-w-0 font-mono text-[15px] text-foreground">
        {now.toLocaleTimeString(undefined, { hour12: true })}
      </span>
    </div>
  );
}
