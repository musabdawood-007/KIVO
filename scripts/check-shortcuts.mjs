// Verifies the global keyboard shortcuts registered in AppLayout:
//   Ctrl+L → Lock screen · Ctrl+, → Settings · Ctrl+K → command palette
//   Ctrl+B → sidebar toggle · Ctrl+N → new item in the active module
// Usage: node scripts/check-shortcuts.mjs [baseUrl]
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:5173";
let failures = 0;

function expect(cond, label) {
  if (cond) {
    console.log(`ok   ${label}`);
  } else {
    failures += 1;
    console.log(`FAIL ${label}`);
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

// Ctrl+L → the Lock screen.
await page.goto(`${base}/app/dashboard`, { waitUntil: "networkidle" });
await page.keyboard.press("Control+l");
await page.waitForTimeout(300);
expect(page.url().endsWith("/unlock"), `Ctrl+L opens the Lock screen (got ${page.url()})`);

// Ctrl+, → Settings.
await page.goto(`${base}/app/dashboard`, { waitUntil: "networkidle" });
await page.keyboard.press("Control+Comma");
await page.waitForTimeout(300);
expect(page.url().endsWith("/app/settings"), `Ctrl+, opens Settings (got ${page.url()})`);

// Ctrl+K → command palette; typing + Enter navigates.
await page.goto(`${base}/app/dashboard`, { waitUntil: "networkidle" });
await page.keyboard.press("Control+k");
await page.waitForTimeout(300);
expect(
  (await page.locator('[role="dialog"][aria-label="Command palette"]').count()) === 1,
  "Ctrl+K opens the command palette",
);
await page.keyboard.type("notes");
await page.waitForTimeout(250);
await page.keyboard.press("Enter");
await page.waitForTimeout(300);
expect(page.url().endsWith("/app/notes"), `palette Enter navigates (got ${page.url()})`);

// Ctrl+B → sidebar hides and comes back.
await page.goto(`${base}/app/dashboard`, { waitUntil: "networkidle" });
const before = await page.locator("aside").count();
await page.keyboard.press("Control+b");
await page.waitForTimeout(250);
const hidden = await page.locator("aside").count();
expect(before === 1 && hidden === 0, `Ctrl+B hides the sidebar (${before}→${hidden})`);
await page.keyboard.press("Control+b");
await page.waitForTimeout(250);
expect((await page.locator("aside").count()) === 1, "Ctrl+B restores the sidebar");

// Ctrl+N → opens the create form of the active module.
await page.goto(`${base}/app/tasks`, { waitUntil: "networkidle" });
await page.keyboard.press("Control+n");
await page.waitForTimeout(300);
expect(
  (await page.getByRole("heading", { name: "New task" }).count()) >= 1,
  "Ctrl+N opens the New task form on Tasks",
);
await page.goto(`${base}/app/notes`, { waitUntil: "networkidle" });
await page.keyboard.press("Control+n");
await page.waitForTimeout(300);
expect(
  (await page.getByRole("heading", { name: "New note" }).count()) >= 1,
  "Ctrl+N opens the New note form on Notes",
);

await browser.close();
console.log(
  failures === 0
    ? "\nPASS: all global shortcuts work."
    : `\nFAIL: ${failures} shortcut check(s) failed.`,
);
process.exit(failures === 0 ? 0 : 1);
