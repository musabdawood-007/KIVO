import type { ReactNode } from "react";
import { PageHeader } from "@/components/module/PageHeader";
import type { LucideIcon } from "lucide-react";

interface ModulePageProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  action?: ReactNode;
  /** Toolbar / tabs row rendered under the header. */
  children?: ReactNode;
}

/**
 * Standard vertical rhythm for /app/* module screens: padded page,
 * PageHeader, then content with consistent spacing.
 */
export function ModulePage({ icon, title, subtitle, action, children }: ModulePageProps) {
  return (
    <div className="flex min-h-full flex-col px-[clamp(20px,2.5vw,32px)] py-[clamp(20px,3vh,32px)]">
      <PageHeader icon={icon} title={title} subtitle={subtitle} action={action} />
      {children}
    </div>
  );
}
