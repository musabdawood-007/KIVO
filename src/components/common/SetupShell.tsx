import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "@/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";
import { StepIndicator } from "@/components/ui/StepIndicator";

interface SetupShellProps {
  step: 1 | 2 | 3 | 4;
  title: string;
  lead: string;
  /** Main (left) card content. */
  children: ReactNode;
  /** Supporting (right) card content. */
  aside: ReactNode;
  backLabel?: string;
  backTo?: string;
  nextLabel: string;
  nextTo: string;
  /**
   * When provided, the Continue button runs this handler instead of
   * navigating directly (used by the Google sign-in step). The button is
   * disabled until it is clicked if `nextDisabled` is set.
   */
  nextOnClick?: () => void;
  nextDisabled?: boolean;
}

/**
 * Shared chrome for the four setup screens: eyebrow, heading, step bar,
 * two-column cards and the Back / Continue footer.
 *
 * Spacing is fluid (clamp) and the card row grows to fill the window, so the
 * screen never needs scrolling at 1440x960 or smaller.
 */
export function SetupShell({
  step,
  title,
  lead,
  children,
  aside,
  backLabel,
  backTo,
  nextLabel,
  nextTo,
  nextOnClick,
  nextDisabled = false,
}: SetupShellProps) {
  return (
    <AuthLayout
      footer={
        <div className="flex items-center justify-between">
          {backLabel && backTo ? (
            <Link
              to={backTo}
              className="text-sm text-foreground transition-opacity hover:opacity-70"
            >
              {backLabel}
            </Link>
          ) : (
            <span />
          )}
          {nextOnClick ? (
            <Button
              size="lg"
              onClick={nextOnClick}
              disabled={nextDisabled}
              className="disabled:pointer-events-none disabled:opacity-50"
            >
              {nextLabel}
            </Button>
          ) : (
            <Link to={nextTo}>
              <Button size="lg">{nextLabel}</Button>
            </Link>
          )}
        </div>
      }
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
        Setup / {step} of 4
      </p>

      <h1 className="mt-[clamp(12px,2.5vh,24px)] text-[clamp(28px,3.4vw,40px)] font-semibold leading-tight tracking-tight text-foreground">
        {title}
      </h1>
      <p className="mt-2.5 text-[clamp(14px,1.2vw,16px)] text-subtle">{lead}</p>

      <div className="mt-[clamp(18px,4vh,44px)]">
        <StepIndicator current={step} />
      </div>

      <div className="mt-[clamp(18px,4vh,44px)] grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] grid-cols-[1.8fr_1fr] gap-[clamp(16px,2.5vw,36px)]">
        <div className="no-scrollbar min-h-0 overflow-y-auto rounded-card border border-line bg-surface p-[clamp(20px,2.4vw,32px)]">
          {children}
        </div>
        <div className="no-scrollbar min-h-0 overflow-y-auto rounded-card border border-line bg-surface p-[clamp(20px,2.4vw,32px)]">
          {aside}
        </div>
      </div>
    </AuthLayout>
  );
}
