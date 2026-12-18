import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Sidebar } from "@/components/navigation/Sidebar";
import { Topbar } from "@/components/navigation/Topbar";
import { CommandPalette } from "@/components/common/CommandPalette";
import { UpdateDialog } from "@/components/common/UpdateDialog";
import { NEW_ITEM_EVENT } from "@/hooks/useNewItemShortcut";
import { checkForUpdates, type AvailableUpdate } from "@/services/updater";

/** Toggles the browser/Tauri full-screen mode (F11). */
function toggleFullScreen(): void {
  try {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    }
  } catch {
    // Full-screen unsupported in this webview — ignore.
  }
}

/**
 * Application shell for signed-in screens: sidebar + top bar + route outlet.
 *
 * Also owns the global keyboard shortcuts (see Settings → Shortcuts):
 *   Ctrl+K  command palette · Ctrl+N  new item in the active module
 *   Ctrl+,  Settings · Ctrl+L  open the Lock screen · Ctrl+B  sidebar
 *   F11     full screen
 */
export function AppLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);

  // Auto-update: one quiet check a few seconds after launch (desktop only;
  // the web build and an offline machine resolve `null` and stay silent).
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkForUpdates().then((found) => {
        if (!cancelled && found) setUpdate(found);
      });
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const combo = event.ctrlKey || event.metaKey;

      if (combo && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (combo && event.key.toLowerCase() === "n") {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent(NEW_ITEM_EVENT));
        return;
      }
      if (combo && event.key === ",") {
        event.preventDefault();
        navigate("/app/settings");
        return;
      }
      if (combo && event.key.toLowerCase() === "l") {
        event.preventDefault();
        navigate("/unlock");
        return;
      }
      if (combo && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setSidebarOpen((open) => !open);
        return;
      }
      if (event.key === "F11") {
        event.preventDefault();
        toggleFullScreen();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {sidebarOpen && <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
      />
      {update && <UpdateDialog update={update} onClose={() => setUpdate(null)} />}
    </div>
  );
}
