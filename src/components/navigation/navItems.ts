import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  Calendar,
  CheckSquare,
  CloudUpload,
  FolderKanban,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  StickyNote,
  Target,
  Timer,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/**
 * Sidebar navigation. Sections mirror the Figma information architecture.
 */
export const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", path: "/app/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Work",
    items: [
      { label: "Tasks", path: "/app/tasks", icon: CheckSquare },
      { label: "Projects", path: "/app/projects", icon: FolderKanban },
      { label: "Notes", path: "/app/notes", icon: StickyNote },
      { label: "Calendar", path: "/app/calendar", icon: Calendar },
    ],
  },
  {
    title: "Personal",
    items: [
      { label: "Focus Studio", path: "/app/focus", icon: Timer },
      { label: "Goals & Habits", path: "/app/goals", icon: Target },
    ],
  },
  {
    title: "Insights",
    items: [{ label: "Analytics", path: "/app/analytics", icon: BarChart3 }],
  },
  {
    title: "System",
    items: [
      { label: "Notifications", path: "/app/notifications", icon: Bell },
      { label: "Workspace", path: "/app/workspace", icon: CloudUpload },
      { label: "Security Center", path: "/app/security", icon: ShieldCheck },
      { label: "Settings", path: "/app/settings", icon: Settings },
    ],
  },
];
