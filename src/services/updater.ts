/**
 * Auto-update flow (tauri-plugin-updater).
 *
 * The desktop app checks the signed `latest.json` published with each GitHub
 * release (`musabdawood007/KIVO`). The web build, an offline machine and an
 * endpoint that has never served a release are all silent no-ops — an
 * unreachable update server must never block the workspace.
 */

import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { isDesktop } from "@/services/desktop";

/** An available update the user can install from the dialog. */
export interface AvailableUpdate {
  version: string;
  /** Release notes from `latest.json` (`null` when the release has none). */
  notes: string | null;
  /** Downloads, signature-verifies and installs the new version. */
  install: () => Promise<void>;
  /** Restarts the app into the freshly installed version. */
  restart: () => Promise<void>;
}

/**
 * Checks GitHub Releases for a newer signed version.
 * Resolves `null` whenever the check is not applicable or fails.
 */
export async function checkForUpdates(): Promise<AvailableUpdate | null> {
  if (!isDesktop()) return null; // web build has no updater
  try {
    const update = await check();
    if (!update) return null;
    return {
      version: update.version,
      notes: update.body ?? null,
      install: async () => {
        await update.downloadAndInstall();
      },
      restart: async () => {
        await relaunch();
      },
    };
  } catch {
    // Offline / endpoint unreachable / no release published yet — quiet.
    return null;
  }
}
