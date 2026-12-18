// Captures every KIVO screen for visual review against the Figma exports.
// Usage: node scripts/screenshot.mjs [baseUrl]
// Requires a running dev/preview server (default http://localhost:5173).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:5173";
const outDir = "screenshots";
mkdirSync(outDir, { recursive: true });

const routes = [
  ["01_welcome", "/"],
  ["02_setup_workspace", "/setup"],
  ["03_setup_security", "/setup/security"],
  ["04_setup_appearance", "/setup/appearance"],
  ["05_setup_complete", "/setup/complete"],
  ["06_unlock", "/unlock"],
  ["07_dashboard", "/app/dashboard"],
  ["08_tasks", "/app/tasks"],
  ["09_projects", "/app/projects"],
  ["10_notes", "/app/notes"],
  ["11_calendar", "/app/calendar"],
  ["12_focus", "/app/focus"],
  ["13_goals", "/app/goals"],
  ["14_analytics", "/app/analytics"],
  ["15_security", "/app/security"],
  ["16_notifications", "/app/notifications"],
  ["17_settings", "/app/settings"],
  ["18_workspace", "/app/workspace"],
];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 960 },
  deviceScaleFactor: 1,
});

for (const [name, route] of routes) {
  await page.goto(base + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log(`captured ${name} (${route})`);
}

await browser.close();
