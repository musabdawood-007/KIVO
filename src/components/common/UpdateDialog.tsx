import { CheckCircle2, Download, RefreshCw, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { AvailableUpdate } from "@/services/updater";

interface UpdateDialogProps {
  update: AvailableUpdate;
  /** Dismisses the dialog ("Later" / close) — the update stays uninstalled. */
  onClose: () => void;
}

type Phase = "ready" | "installing" | "installed";

/**
 * "Update available" modal shown once per launch when GitHub Releases has a
 * newer signed version. Installs on demand and asks for a restart — the app
 * never force-restarts over unsaved work.
 */
export function UpdateDialog({ update, onClose }: UpdateDialogProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState<string | null>(null);

  async function handleInstall() {
    setPhase("installing");
    setError(null);
    try {
      await update.install();
      setPhase("installed");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setPhase("ready");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="presentation"
    >
      <div
        className="w-[min(520px,94vw)] overflow-hidden rounded-card border border-line bg-surface shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Update available"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line/40 px-6 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
            {phase === "installed" ? "Update installed" : "Update available"}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss update"
            className="shrink-0 rounded-control p-1 text-muted transition-colors hover:bg-hover hover:text-foreground"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="px-6 py-6">
          <div className="flex items-start gap-4">
            <span className="brand-plate flex h-11 w-11 shrink-0 items-center justify-center rounded-control">
              {phase === "installed" ? (
                <CheckCircle2 className="h-5 w-5 text-foreground" strokeWidth={1.75} />
              ) : (
                <Download className="h-5 w-5 text-foreground" strokeWidth={1.75} />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
                {phase === "installed"
                  ? "Ready to restart"
                  : `KIVO ${update.version} is ready`}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-subtle">
                {phase === "installing"
                  ? "Downloading and verifying the update…"
                  : phase === "installed"
                    ? "The new version is installed. Restart KIVO to switch to it."
                    : "A newer version is available. It installs in place — your workspace and data stay exactly where they are."}
              </p>
            </div>
          </div>

          {update.notes && phase === "ready" && (
            <div className="mt-5 max-h-[26vh] overflow-y-auto rounded-control border border-line/60 bg-background px-4 py-3">
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-subtle">
                {update.notes}
              </p>
            </div>
          )}

          {error && (
            <p className="mt-4 text-[13px] leading-relaxed text-muted">{error}</p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            {phase === "ready" && (
              <>
                <Button variant="secondary" onClick={onClose}>
                  Later
                </Button>
                <Button onClick={() => void handleInstall()}>
                  <Download className="h-4 w-4" strokeWidth={2} />
                  Update now
                </Button>
              </>
            )}

            {phase === "installing" && (
              <Button variant="secondary" disabled>
                <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={2} />
                Installing…
              </Button>
            )}

            {phase === "installed" && (
              <Button onClick={() => void update.restart()}>
                <RefreshCw className="h-4 w-4" strokeWidth={2} />
                Restart now
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
