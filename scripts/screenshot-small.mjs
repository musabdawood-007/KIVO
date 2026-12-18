// Captures the auth/setup screens at the smallest supported window size.
// Usage: node scripts/screenshot-small.mjs [baseUrl]
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:5173";

const routes = [
  ["small_01_welcome", "/"],
  ["small_02_setup_workspace", "/setup"],
  ["small_03_setup_security", "/setup/security"],
  ["small_04_setup_appearance", "/setup/appearance"],
  ["small_05_setup_complete", "/setup/complete"],
  ["small_06_unlock", "/unlock"],
];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1024, height: 700 },
  deviceScaleFactor: 1,
});

for (const [name, route] of routes) {
  await page.goto(base + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: `screenshots/${name}.png` });
  console.log(`captured ${name} (${route})`);
}

await browser.close();
