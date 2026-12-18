import { Link } from "react-router-dom";
import { Fingerprint, Plus, FolderOpen, ShieldCheck, Database, CloudUpload } from "lucide-react";
import { AuthLayout } from "@/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";

const FEATURES = [
  {
    icon: Database,
    title: "Your data stays on this device",
    description: "Stored in a local SQLite workspace.",
  },
  {
    icon: Fingerprint,
    title: "Windows Hello is optional",
    description: "Use fingerprint or PIN when supported.",
  },
  {
    icon: CloudUpload,
    title: "You stay in control",
    description: "Everything syncs to your account — no local copies needed.",
  },
];

/**
 * Screen 01 — Welcome.
 */
export function WelcomeView() {
  return (
    <AuthLayout
      paddingClass="px-[clamp(24px,7vw,104px)]"
      mainGapClass="mt-[clamp(16px,4vh,40px)]"
    >
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_clamp(380px,36vw,540px)] gap-[clamp(32px,7vw,100px)] pt-[clamp(4px,1.5vh,16px)]">
        {/* Left: hero */}
        <div className="mt-[clamp(48px,10vh,112px)] pr-[clamp(0px,2vw,40px)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
            Your personal workspace
          </p>

          <h1 className="mt-[clamp(16px,3vh,28px)] text-[clamp(36px,4vw,56px)] font-semibold leading-[1.04] tracking-tight text-foreground">
            Make room for
            <br />
            meaningful work.
          </h1>

          <p className="mt-[clamp(16px,2.5vh,24px)] max-w-[500px] text-[clamp(15px,1.2vw,17px)] leading-relaxed text-subtle">
            Tasks, notes, plans and focus time — organised in one calm workspace
            that stays on your Windows PC.
          </p>

          <div className="mt-[clamp(24px,5vh,44px)] flex flex-wrap items-center gap-4">
            <Link to="/setup">
              <Button size="lg">
                <Plus className="h-4 w-4" strokeWidth={2.25} />
                Create local workspace
              </Button>
            </Link>
            <Link to="/unlock">
              <Button variant="secondary" size="lg">
                <FolderOpen className="h-4 w-4" strokeWidth={2} />
                Open existing workspace
              </Button>
            </Link>
          </div>
        </div>

        {/* Right: privacy card — stretches to the full row height (no footer) */}
        <div className="no-scrollbar min-h-0 overflow-y-auto rounded-card border border-line bg-surface p-[clamp(24px,3vw,40px)]">
          <img
            src="/logos/KIVO-Splash-Screen.png"
            alt="KIVO"
            className="mb-[clamp(16px,2.2vh,26px)] h-[clamp(110px,17vh,200px)] w-full rounded-control border border-line/40 object-cover"
          />

          <ShieldCheck className="h-7 w-7 text-foreground" strokeWidth={1.75} />

          <h2 className="mt-6 text-[clamp(22px,2vw,26px)] font-semibold tracking-tight text-foreground">
            Private by design.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-subtle">
            Your workspace belongs to you. Core features work without an
            internet connection.
          </p>

          <div className="mt-7 h-px w-full bg-line/40" />

          <ul className="mt-7 flex flex-col gap-[clamp(14px,2.4vh,24px)]">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex gap-4">
                <feature.icon
                  className="mt-0.5 h-5 w-5 shrink-0 text-foreground"
                  strokeWidth={1.75}
                />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {feature.title}
                  </p>
                  <p className="mt-1 text-[13px] text-muted">
                    {feature.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AuthLayout>
  );
}
