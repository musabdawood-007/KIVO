import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Inter (bundled — works offline in the desktop app)
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";

import App from "@/app/App";
import { initPreferences } from "@/services/preferences";
import "@/styles/globals.css";

// Paint the saved theme/accent before React mounts (no flash of wrong theme).
initPreferences();

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root element #root was not found in index.html");
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
