import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { WelcomeView } from "@/views/welcome/WelcomeView";
import { GoogleSetupView } from "@/views/onboarding/GoogleSetupView";
import { SetupSecurityView } from "@/views/onboarding/SetupSecurityView";
import { SetupAppearanceView } from "@/views/onboarding/SetupAppearanceView";
import { SetupCompleteView } from "@/views/onboarding/SetupCompleteView";
import { UnlockView } from "@/views/security/UnlockView";
import { DashboardView } from "@/views/dashboard/DashboardView";
import { TasksView } from "@/views/modules/TasksView";
import { ProjectsView } from "@/views/modules/ProjectsView";
import { NotesView } from "@/views/modules/NotesView";
import { CalendarView } from "@/views/modules/CalendarView";
import { FocusStudioView } from "@/views/modules/FocusStudioView";
import { GoalsView } from "@/views/modules/GoalsView";
import { AnalyticsView } from "@/views/modules/AnalyticsView";
import { SecurityCenterView } from "@/views/modules/SecurityCenterView";
import { NotificationsView } from "@/views/modules/NotificationsView";
import { SettingsView } from "@/views/modules/SettingsView";
import { WorkspaceView } from "@/views/modules/WorkspaceView";

/**
 * Application routes.
 *
 * Onboarding flow : / → /setup (Google sign-in) → /setup/security →
 *                   /setup/appearance → /setup/complete → /unlock →
 *                   /app/dashboard
 * App shell       : /app/* (sidebar + top bar), one route per module.
 */
export const router = createBrowserRouter([
  { path: "/", element: <WelcomeView /> },
  { path: "/setup", element: <GoogleSetupView /> },
  { path: "/setup/security", element: <SetupSecurityView /> },
  { path: "/setup/appearance", element: <SetupAppearanceView /> },
  { path: "/setup/complete", element: <SetupCompleteView /> },
  { path: "/unlock", element: <UnlockView /> },
  {
    path: "/app",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/app/dashboard" replace /> },
      { path: "dashboard", element: <DashboardView /> },
      { path: "tasks", element: <TasksView /> },
      { path: "projects", element: <ProjectsView /> },
      { path: "notes", element: <NotesView /> },
      { path: "calendar", element: <CalendarView /> },
      { path: "focus", element: <FocusStudioView /> },
      { path: "goals", element: <GoalsView /> },
      { path: "analytics", element: <AnalyticsView /> },
      { path: "security", element: <SecurityCenterView /> },
      { path: "notifications", element: <NotificationsView /> },
      { path: "settings", element: <SettingsView /> },
      { path: "workspace", element: <WorkspaceView /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
