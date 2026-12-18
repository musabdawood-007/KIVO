import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  /** Rendered flush right (usually a primary Button). */
  action?: ReactNode;
}

/**
 * Module page header: icon + title, subtitle underneath, action on the right.
 * Shared by every /app/* module screen (Figma 08–19).
 */
export function PageHeader({ icon: Icon, title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <Icon className="h-7 w-7 shrink-0 text-foreground" strokeWidth={1.75} />
          <h1 className="text-[clamp(26px,2.4vw,32px)] font-semibold leading-none tracking-tight text-foreground">
            {title}
          </h1>
        </div>
        <p className="mt-3 text-[15px] text-subtle">{subtitle}</p>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
