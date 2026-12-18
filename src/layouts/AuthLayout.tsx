import type { ReactNode } from "react";
import { Wordmark } from "@/components/common/Wordmark";

interface AuthLayoutProps {
  children: ReactNode;
  /** Bottom bar of the screen (Back / Continue buttons or meta text). */
  footer?: ReactNode;
  /** Horizontal page padding — the Figma frames use 88px (104px on welcome). */
  paddingClass?: string;
  /** Gap between the wordmark and the screen content (per-screen rhythm). */
  mainGapClass?: string;
}

/**
 * Full-screen black layout used by Welcome, Setup and Unlock.
 *
 * Vertical rhythm uses `clamp()` so the whole screen fits the window height
 * without scrolling: spacing shrinks on small displays and reaches the
 * Figma values (1440x960) on large ones.
 */
export function AuthLayout({
  children,
  footer,
  paddingClass = "px-[clamp(24px,6vw,88px)]",
  mainGapClass = "mt-[clamp(24px,7.5vh,72px)]",
}: AuthLayoutProps) {
  return (
    <div
      className={`auth-screen flex h-dvh flex-col overflow-hidden pb-[clamp(16px,5vh,48px)] pt-[clamp(24px,5.8vh,56px)] ${paddingClass}`}
    >
      <Wordmark />

      <div className={`auth-main ${mainGapClass} flex min-h-0 flex-1 flex-col`}>
        {children}
      </div>

      {footer && (
        <div className="auth-footer mt-[clamp(16px,5vh,48px)]">{footer}</div>
      )}
    </div>
  );
}
