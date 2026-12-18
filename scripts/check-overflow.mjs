// Verifies that no screen requires scrolling at desktop sizes.
// Usage: node scripts/check-overflow.mjs [baseUrl]
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:5173";

const routes = [
  ["/", "01_welcome"],
  ["/setup", "02_setup_workspace"],
  ["/setup/security", "03_setup_security"],
  ["/setup/appearance", "04_setup_appearance"],
  ["/setup/complete", "05_setup_complete"],
  ["/unlock", "06_unlock"],
  ["/app/dashboard", "07_dashboard"],
  ["/app/tasks", "08_tasks"],
  ["/app/projects", "09_projects"],
  ["/app/notes", "10_notes"],
  ["/app/calendar", "11_calendar"],
  ["/app/focus", "12_focus"],
  ["/app/goals", "13_goals"],
  ["/app/analytics", "14_analytics"],
  ["/app/security", "15_security"],
  ["/app/notifications", "16_notifications"],
  ["/app/settings", "17_settings"],
  ["/app/workspace", "18_workspace"],
];

const viewports = [
  { width: 1024, height: 700, label: "1024x700" },
  { width: 1280, height: 800, label: "1280x800" },
  { width: 1440, height: 960, label: "1440x960" },
  { width: 1920, height: 1080, label: "1920x1080" },
];

const browser = await chromium.launch();
let failures = 0;

for (const vp of viewports) {
  const page = await browser.newPage({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
  });

  for (const [route, name] of routes) {
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);

    const result = await page.evaluate(() => {
      const doc = document.documentElement;
      // Find any element whose content overflows its own box (internal scroll
      // containers are OK as long as the page itself does not scroll).
      const pageScrolls = doc.scrollHeight > doc.clientHeight + 1;
      // Report the deepest overflowing scroller for diagnostics.
      const scrollers = [...document.querySelectorAll("*")]
        .filter((el) => el.scrollHeight > el.clientHeight + 1)
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || "").toString().slice(0, 60),
          over: el.scrollHeight - el.clientHeight,
        }))
        .slice(0, 3);
      return { pageScrolls, pageOver: doc.scrollHeight - doc.clientHeight, scrollers };
    });

    const status = result.pageScrolls ? "SCROLLS" : "ok";
    if (result.pageScrolls) failures++;
    console.log(
      `[${vp.label}] ${name}: ${status}` +
        (result.pageScrolls ? ` (+${result.pageOver}px)` : ""),
    );
    if (result.pageScrolls && result.scrollers.length) {
      for (const s of result.scrollers) {
        console.log(`    overflow in <${s.tag} class="${s.cls}"> +${s.over}px`);
      }
    }
  }

  await page.close();
}

await browser.close();
console.log(failures === 0 ? "\nPASS: no page-level scrolling anywhere." : `\nFAIL: ${failures} route/viewport combos scroll.`);
process.exit(failures === 0 ? 0 : 1);
