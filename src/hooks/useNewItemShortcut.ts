import { useEffect, useRef } from "react";

/** Name of the window event dispatched by the global Ctrl+N shortcut. */
export const NEW_ITEM_EVENT = "kivo:new-item";

/**
 * Opens the active module's "create" form when Ctrl+N is pressed anywhere
 * in the workspace. `open` is read through a ref so views can pass an
 * inline closure without re-subscribing on every render.
 */
export function useNewItemShortcut(open: () => void): void {
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const handler = () => openRef.current();
    window.addEventListener(NEW_ITEM_EVENT, handler);
    return () => window.removeEventListener(NEW_ITEM_EVENT, handler);
  }, []);
}
