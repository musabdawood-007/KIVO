// Verifies the Projects plan feature:
//   create a project → add plan steps (preset + custom) → tick them →
//   the project progress follows the ticks → the plan survives a reload.
// Usage: node scripts/check-plan.mjs [baseUrl]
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
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });

await page.goto(`${base}/app/projects`, { waitUntil: "networkidle" });

// Create a project via the side panel.
await page.getByLabel("Project name").fill("Plan Demo");
await page.getByLabel("Description").fill("Demoing the plan ticks");
await page.getByRole("button", { name: "Create project" }).click();
await page.waitForTimeout(500);

const card = page.locator("article").filter({ hasText: "Plan Demo" });
expect((await card.count()) === 1, "project card is created");
expect(
  (await card.getByText("No steps yet — add the first one below.").count()) === 1,
  "new project starts with an empty plan",
);

// Quick-add a preset step.
await card.getByRole("button", { name: "+ Planning" }).click();
await page.waitForTimeout(350);
expect((await card.getByRole("checkbox").count()) === 1, "preset step added");
expect(
  (await card.getByText("0 of 1 plan steps").count()) === 1,
  "progress row counts plan steps",
);
expect((await card.getByText("0%").count()) === 1, "progress starts at 0%");

// Ticking it moves the progress to 100%.
await card.getByRole("checkbox").first().check();
await page.waitForTimeout(350);
expect(
  (await card.getByText("1 of 1 plan steps").count()) === 1,
  "ticking a step updates the count",
);
expect((await card.getByText("100%").count()) === 1, "progress follows the tick (100%)");

// Add a custom step → progress recalculates to 50%.
await card.getByLabel("Add a plan step to Plan Demo").fill("Coding");
await card.getByRole("button", { name: "Add", exact: true }).click();
await page.waitForTimeout(350);
expect(
  (await card.getByText("1 of 2 plan steps").count()) === 1,
  "custom step added (1 of 2)",
);
expect((await card.getByText("50%").count()) === 1, "progress recalculates (50%)");

// Tick the custom step → back to 100%.
await card
  .getByRole("checkbox")
  .nth(1)
  .check();
await page.waitForTimeout(350);
expect(
  (await card.getByText("2 of 2 plan steps").count()) === 1,
  "both steps ticked (2 of 2)",
);
expect((await card.getByText("100%").count()) === 1, "progress at 100% again");

// The plan is persisted (web build: localStorage / desktop: Turso).
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(500);
const reloaded = page.locator("article").filter({ hasText: "Plan Demo" });
expect((await reloaded.getByText("2 of 2 plan steps").count()) === 1, "plan survives reload");
expect(
  (await reloaded.getByRole("checkbox").first().isChecked()) ?? false,
  "ticked state survives reload",
);

await browser.close();
console.log(
  failures === 0
    ? "\nPASS: project plan ticks drive the progress."
    : `\nFAIL: ${failures} plan check(s) failed.`,
);
process.exit(failures === 0 ? 0 : 1);
