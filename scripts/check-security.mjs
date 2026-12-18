// Verifies the Security Center requirement:
//   pressing "Protection settings" must SHOW the lock settings inline
//   (lock method, auto-lock delay, Windows Hello configure) and must
//   NEVER navigate to or trigger the Lock screen.
// Usage: node scripts/check-security.mjs [baseUrl]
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
await page.goto(`${base}/app/security`, { waitUntil: "networkidle" });

// The lock settings start hidden.
expect(
  (await page.getByText("Lock method").count()) === 0,
  "lock settings are hidden before pressing Protection settings",
);

// Pressing the button must expand the settings in place.
await page.getByRole("button", { name: /Protection settings/i }).click();
await page.waitForTimeout(350);

expect(page.url().endsWith("/app/security"), `stays on the Security Center (got ${page.url()})`);
expect(
  (await page.getByText("Lock method").count()) >= 1,
  "Lock method setting is shown",
);
expect(
  (await page.getByText(/Auto-lock/i).count()) >= 1,
  "Auto-lock delay setting is shown",
);
expect(
  (await page.getByText(/Windows Hello/i).count()) >= 1,
  "Windows Hello configure option is shown",
);

// Choosing a real auto-lock delay (2 minutes) must not lock anything.
const autoLockSelect = page.getByLabel("Auto-lock delay");
if ((await autoLockSelect.count()) >= 1) {
  await autoLockSelect.selectOption("2");
  await page.waitForTimeout(200);
}
expect(page.url().endsWith("/app/security"), "still on Security Center after changing the delay");

// Pressing it again collapses the section.
await page.getByRole("button", { name: /Hide settings/i }).click();
await page.waitForTimeout(350);
expect(
  (await page.getByText("Lock method").count()) === 0,
  "pressing Protection settings again collapses the settings",
);
expect(page.url().endsWith("/app/security"), "never navigated to the Lock screen");

// --- App lock setup: selecting it must ask for a PIN and persist it -----
await page.getByRole("button", { name: /Protection settings/i }).click();
await page.waitForTimeout(300);
await page.getByLabel("Lock method").selectOption("app_lock");
await page.waitForTimeout(300);
expect(
  (await page.getByText("Set up App lock").count()) >= 1,
  "selecting App lock asks the user to set it up",
);

// Mismatched PINs are rejected.
await page.getByLabel("New app lock PIN").fill("1234");
await page.getByLabel("Confirm app lock PIN").fill("9999");
await page.getByRole("button", { name: /Save App lock/i }).click();
await page.waitForTimeout(200);
expect(
  (await page.getByText("The two PINs don't match.").count()) >= 1,
  "mismatched PINs show an error",
);

// A matching pair is stored.
await page.getByLabel("Confirm app lock PIN").fill("1234");
await page.getByRole("button", { name: /Save App lock/i }).click();
await page.waitForTimeout(300);
expect(
  (await page.getByText("App lock is set up").count()) >= 1,
  "App lock setup is confirmed after saving",
);

// The stored hash really reaches the backend storage layer (localStorage
// cache in the web build — the desktop build mirrors it to Turso).
const stored = await page.evaluate(() => localStorage.getItem("kivo.preferences"));
const parsed = stored ? JSON.parse(stored) : null;
expect(
  typeof parsed?.appLockPinHash === "string" && parsed.appLockPinHash.length >= 8,
  "app-lock hash persisted with the preferences",
);

// --- The Lock screen now offers the App lock PIN gate -------------------
await page.goto(`${base}/unlock`, { waitUntil: "networkidle" });
await page.waitForTimeout(300);
expect(
  (await page.getByRole("heading", { name: "Unlock with App lock" }).count()) === 1,
  "Lock screen shows the App lock gate",
);

await page.getByLabel("App lock PIN").fill("0000");
await page.getByRole("button", { name: "Unlock", exact: true }).click();
await page.waitForTimeout(250);
expect(page.url().endsWith("/unlock"), "wrong PIN stays on the Lock screen");

await page.getByLabel("App lock PIN").fill("1234");
await page.getByRole("button", { name: "Unlock", exact: true }).click();
await page.waitForTimeout(400);
expect(page.url().endsWith("/app/dashboard"), `correct PIN unlocks (got ${page.url()})`);

// --- No lock selected → account card + one Unlock button -----------------
await page.goto(`${base}/app/security`, { waitUntil: "networkidle" });
await page.waitForTimeout(250);
await page.getByRole("button", { name: /Protection settings/i }).click();
await page.waitForTimeout(250);
await page.getByLabel("Lock method").selectOption("none");
await page.waitForTimeout(250);
expect(
  (await page.getByText("Set up App lock").count()) === 0,
  "App lock setup hides when the lock is Off",
);

// The app keeps the signed-in session; show it on the unlock screen.
await page.evaluate(() =>
  localStorage.setItem(
    "kivo.session",
    JSON.stringify({
      sub: "123",
      email: "sam.tester@example.com",
      name: "Sam Tester",
      picture: null,
    }),
  ),
);
await page.goto(`${base}/unlock`, { waitUntil: "networkidle" });
await page.waitForTimeout(300);
expect(
  (await page.getByText("Sam Tester").count()) >= 1,
  "no lock → the account is shown",
);
expect(
  (await page.getByRole("button", { name: "Unlock & open workspace" }).count()) === 1,
  "no lock → a single Unlock button",
);
expect(
  (await page.getByRole("button", { name: /Unlock with fingerprint/i }).count()) === 0,
  "no lock → no verification gate is offered",
);
await page.getByRole("button", { name: "Unlock & open workspace" }).click();
await page.waitForTimeout(400);
expect(
  page.url().endsWith("/app/dashboard"),
  `Unlock button opens the app (got ${page.url()})`,
);

await browser.close();
console.log(
  failures === 0
    ? "\nPASS: Protection settings shows lock settings without locking."
    : `\nFAIL: ${failures} security check(s) failed.`,
);
process.exit(failures === 0 ? 0 : 1);
