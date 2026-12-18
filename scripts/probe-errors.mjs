// Prints console errors + stack traces for a route.
// Usage: node scripts/probe-errors.mjs [route]
import { chromium } from "playwright";

const route = process.argv[2] ?? "/setup";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });

page.on("console", (msg) => {
  if (msg.type() === "error" || msg.type() === "warning") {
    console.log(`[console.${msg.type()}] ${msg.text()}`);
  }
});
page.on("pageerror", (err) => {
  console.log(`[pageerror] ${err.message}`);
  console.log(err.stack);
});

await page.goto("http://localhost:5173" + route, { waitUntil: "networkidle" });
await page.waitForTimeout(500);

const overlay = await page.evaluate(() => {
  const el = document.querySelector("vite-error-overlay");
  if (!el) return null;
  const shadow = el.shadowRoot;
  return shadow ? shadow.textContent : el.textContent;
});
if (overlay) console.log(`[vite-overlay] ${overlay.slice(0, 500)}`);

const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 300));
console.log(`[body] ${bodyText}`);

await browser.close();
