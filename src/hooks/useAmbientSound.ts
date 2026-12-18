import { useEffect } from "react";

/**
 * Plays the bundled ambient sound (`public/audio/kivo-sound.mp3`) while
 * `active` is true. The audio loops; it is stopped as soon as
 * `active` becomes false.
 *
 * The file ships with the app (copied from Downloads), so the web build,
 * the Tauri production build and the dev server all serve it at
 * `/audio/kivo-sound.mp3`.
 */
export function useAmbientSound(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const audio = new Audio("/audio/kivo-sound.mp3");
    audio.loop = true;
    audio.play().catch(() => {
      // Autoplay can be blocked until a user gesture; ignore.
    });
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, [active]);
}
