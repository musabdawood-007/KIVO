/**
 * Framework-agnostic domain types.
 *
 * Consumed by the React frontend and mirrored by the Rust backend
 * (`src-tauri/src/models`). Keep this file free of React/Tauri imports.
 */

/** Signed-in Google profile (mirrors `auth::GoogleUser` in Rust). */
export interface GoogleUser {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

/**
 * Domains (buckets) stored in the `records` table. Each module owns one
 * domain and reads/writes only its own bucket.
 */
export type Domain =
  | "tasks"
  | "notes"
  | "projects"
  | "goals"
  | "habits"
  | "events"
  | "notifications"
  | "focus_sessions"
  | "activity";

/** A single persisted record — the unit every module stores and reads. */
export interface DataRecord<T = RecordData> {
  id: string;
  userId: string;
  /** Bucket this record belongs to — one of [`Domain`]. */
  domain: string;
  data: T;
  createdAt: string;
  updatedAt: string;
}

/** Free-form payload; each module narrows it with its own interface. */
export type RecordData = { [key: string]: unknown };

// ---------------------------------------------------------------------------
// Module payload shapes
// ---------------------------------------------------------------------------

export interface TaskData {
  title: string;
  notes?: string;
  status?: "todo" | "doing" | "done";
  priority?: "low" | "medium" | "high";
  due?: string | null;
  project?: string | null;
}

export interface NoteData {
  title: string;
  body: string;
  folder?: string;
}

export interface PlanStep {
  id: string;
  label: string;
  done: boolean;
}

export interface ProjectData {
  name: string;
  description?: string;
  status?: "planning" | "active" | "on_hold" | "done";
  due?: string | null;
  /**
   * The project's plan (Planning, Coding, …). Each step can be ticked off;
   * when steps exist they drive the project's progress percentage.
   */
  plan?: PlanStep[];
}

export interface GoalData {
  title: string;
  progress?: number; // 0..100
  target?: string;
  due?: string | null;
}

export interface HabitData {
  title: string;
  /** ISO dates (yyyy-mm-dd) on which the habit was completed. */
  days?: string[];
}

export interface EventData {
  title: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  time?: string | null;
  notes?: string;
}

export interface NotificationData {
  title: string;
  description?: string;
  kind?: "task" | "goal" | "system" | "focus";
  read?: boolean;
}

export interface FocusSessionData {
  /** Minutes actually spent focusing. */
  minutes: number;
  label?: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
}

export interface ActivityData {
  kind: string;
  label: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
}

// ---------------------------------------------------------------------------
// Preferences (settings kv in the backend)
// ---------------------------------------------------------------------------

export type ThemeChoice = "light" | "dark" | "system";
export type AccentChoice = "blue" | "cream" | "coral" | "jade";

export interface Preferences {
  theme: ThemeChoice;
  accent: AccentChoice;
  /** Display name of the workspace (editable in Workspace settings). */
  workspaceName: string;
  /** Open Dashboard straight after launch. */
  openDashboard: boolean;
  /** Windows notifications for tasks/calendar. */
  reminders: boolean;
  /** Unlock method chosen during setup: windows_hello | app_lock | none. */
  lockMethod: "windows_hello" | "app_lock" | "none";
  /** Lock the app again after N minutes idle (0 = never). */
  autoLockMinutes: number;
  /** Ask Windows Hello when the app starts. */
  lockOnLaunch: boolean;
  /**
   * App-lock setup: salted hash of the KIVO PIN ("" = not set up yet).
   * Stored with the preferences, so it syncs to the Turso settings row.
   * The PIN itself is never persisted.
   */
  appLockPinHash: string;
  /** Quiet hours for notifications (end hours, 24h). */
  quietHours: { start: number; end: number };
  focus: {
    focusMinutes: number;
    breakMinutes: number;
    longBreakMinutes: number;
    sessionsBeforeLongBreak: number;
    doNotDisturb: boolean;
    ambientSounds: boolean;
  };
  /** Per-module toggles shown in Security center. */
  modules: { [key: string]: boolean };
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "dark",
  accent: "blue",
  workspaceName: "My Workspace",
  openDashboard: true,
  reminders: true,
  lockMethod: "windows_hello",
  autoLockMinutes: 5,
  lockOnLaunch: false,
  appLockPinHash: "",
  quietHours: { start: 22, end: 8 },
  focus: {
    focusMinutes: 25,
    breakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
    doNotDisturb: false,
    ambientSounds: false,
  },
  modules: {
    tasks: true,
    notes: true,
    calendar: true,
    analytics: false,
  },
};
