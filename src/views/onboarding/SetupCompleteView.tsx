import { useEffect, useState } from "react";
import { SetupShell } from "@/components/common/SetupShell";
import { usePreferences } from "@/hooks/usePreferences";
import { dbPing } from "@/services/desktop";
import { loadSession } from "@/services/session";

const FIRST_STEPS = [
  { number: "01", label: "Add your first tasks" },
  { number: "02", label: "Capture notes and ideas" },
  { number: "03", label: "Plan your week" },
];

/**
 * Screen 05 — Setup step 4: completion.
 * Shows the workspace name created from the signed-in Google account.
 */
export function SetupCompleteView() {
  const session = loadSession();
  const { prefs } = usePreferences();
  const [dbStatus, setDbStatus] = useState<string | null>(null);

  // Prove the backend really is connected instead of claiming it is.
  useEffect(() => {
    let cancelled = false;
    dbPing()
      .then(() => {
        if (!cancelled) setDbStatus("Database connected · schema ready");
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDbStatus(`Database unavailable — ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const workspaceName =
    prefs.workspaceName !== "My Workspace"
      ? prefs.workspaceName
      : (session?.name ?? "My Workspace");
  return (
    <SetupShell
      step={4}
      title="Your workspace is ready."
      lead="The local workspace has been prepared. You can now start organising your work."
      backLabel="Review setup"
      backTo="/setup/appearance"
      nextLabel="Open Dashboard"
      nextTo="/app/dashboard"
      aside={
        <>
          <div className="brand-plate mb-6 flex items-center justify-center rounded-control px-5 py-4">
            <img
              src="/logos/KIVO-Full-Logo-Transparent.png"
              alt="KIVO"
              className="h-[clamp(90px,14vh,132px)] w-auto"
            />
          </div>

          <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
            A clear place to begin
          </h2>

          <ul className="mt-6">
            {FIRST_STEPS.map((item, index) => (
              <li
                key={item.number}
                className={`flex items-center gap-8 py-5 ${
                  index > 0 ? "border-t border-line/40" : ""
                }`}
              >
                <span className="w-6 text-[12px] text-muted">{item.number}</span>
                <span className="text-sm text-foreground">{item.label}</span>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
        Setup complete
      </p>

      <h2 className="mt-7 text-[30px] font-semibold tracking-tight text-foreground">
        Welcome to KIVO.
      </h2>

      <p className="mt-4 max-w-[560px] text-[15px] leading-relaxed text-subtle">
        Your workspace syncs to your KIVO database. Tasks, notes, calendar,
        focus sessions and goals are ready to use.
      </p>

      <div className="mt-8 h-px w-full bg-line/40" />

      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        Workspace
      </p>
      <p className="mt-3 text-[15px] text-foreground">
        {workspaceName} &nbsp;·&nbsp; Synced to your account
      </p>
      {session?.email && (
        <p className="mt-1.5 text-[13px] text-muted">{session.email}</p>
      )}

      <p className="mt-8 flex items-center gap-3 text-[13px] text-muted">
        <span className="h-2 w-2 rounded-full bg-foreground" />
        {dbStatus ?? "Checking database…"} &nbsp;·&nbsp; Security preferences saved
      </p>
    </SetupShell>
  );
}
