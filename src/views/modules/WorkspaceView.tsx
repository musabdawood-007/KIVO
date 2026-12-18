import {
  Download,
  Info,
  Network,
  Search,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { usePreferences } from "@/hooks/usePreferences";
import { listItems } from "@/services/data";
import { loadSession } from "@/services/session";
import type { DataRecord } from "@shared/types";

const DOMAINS = [
  "tasks",
  "notes",
  "projects",
  "goals",
  "habits",
  "events",
  "notifications",
  "focus_sessions",
  "activity",
] as const;

/** Exports every record as one JSON file (the real "Export workspace"). */
async function exportWorkspace(): Promise<void> {
  const out: Record<string, DataRecord[]> = {};
  for (const domain of DOMAINS) {
    out[domain] = await listItems(domain);
  }
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "kivo-workspace.json";
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * Screen 19 — Workspace Management.
 * Workspace name comes from preferences (editable), the profile comes
 * from the session; Export really downloads all records.
 */
export function WorkspaceView() {
  const { prefs, set } = usePreferences();
  const session = loadSession();
  const [editName, setEditName] = useState(prefs.workspaceName);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  function copyPath() {
    const path = "C:\\Users\\GREEN IT 7\\AppData\\Local\\KIVO";
    void navigator.clipboard?.writeText(path).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      },
      () => {
        // Clipboard unavailable in some webviews — report it.
        setCopied(false);
      },
    );
  }

  async function handleExport() {
    setExporting(true);
    try {
      await exportWorkspace();
    } finally {
      setExporting(false);
    }
  }

  return (
    <ModulePage
      icon={Network}
      title="Workspace Management"
      subtitle="Manage your local profile, workspace identity and data location."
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
      {/* Workspace + profile */}
      <div className="mt-[clamp(18px,3vh,30px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(18px,2.6vh,26px)]">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Current workspace
          </h2>

          <div className="mt-6 flex items-center gap-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card border border-line/70">
              <UserRound className="h-6 w-6 text-foreground" strokeWidth={1.75} />
            </span>
            <span className="min-w-0">
              <span className="block text-[17px] font-semibold text-foreground">
                {prefs.workspaceName}
              </span>
              <span className="mt-1.5 block truncate text-[13px] text-muted">
                C:\Users\GREEN IT 7\AppData\Local\KIVO
              </span>
            </span>
          </div>

          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Edit workspace name
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                className="h-10 min-w-[200px] flex-1 rounded-control border border-line bg-background px-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <Button
                size="sm"
                onClick={() => set({ workspaceName: editName.trim() || prefs.workspaceName })}
              >
                Save
              </Button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Button size="sm" className="min-w-[160px]" onClick={copyPath}>
              {copied ? "Path copied!" : "Open data folder"}
            </Button>
            <Button size="sm" className="min-w-[160px]" onClick={() => void handleExport()} disabled={exporting}>
              <Download className="h-4 w-4" strokeWidth={2} />
              {exporting ? "Exporting…" : "Export workspace"}
            </Button>
          </div>
        </section>

        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,28px)] py-[clamp(18px,2.6vh,26px)]">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Local profile
          </h2>

          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Display name
            </p>
            <p className="mt-3 text-sm text-foreground">{session?.name ?? "Not signed in"}</p>
            <div className="mt-4 h-px w-full bg-line/40" />
          </div>

          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Account type
            </p>
            <p className="mt-3 text-sm text-foreground">
              {session ? "Google account" : "Device-only"}
            </p>
          </div>
        </section>
      </div>

      {/* Actions */}
      <section className="mt-[clamp(14px,2.2vh,22px)] rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(18px,2.6vh,26px)]">
        <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
          Workspace actions
        </h2>

        <ul className="mt-5 flex flex-col">
          <li className="flex items-center gap-4 border-b border-line/30 py-4">
            <Download className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-foreground">Export workspace</span>
              <span className="mt-1 block text-[13px] text-muted">
                Download every record as a JSON file.
              </span>
            </span>
            <span className="shrink-0 text-sm text-subtle">JSON</span>
          </li>
        </ul>
      </section>

      {/* Note */}
      <div className="mt-[clamp(14px,2.2vh,22px)] flex items-center gap-4 rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(14px,2.2vh,22px)]">
        <Info className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
        <p className="text-sm text-subtle">
          Changing workspace location will verify the destination and preserve
          existing data until migration succeeds.
        </p>
      </div>
    </ModulePage>
  );
}
