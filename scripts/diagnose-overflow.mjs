// Reports elements that stick out below the viewport for a given route/size.
// Usage: node scripts/diagnose-overflow.mjs <route> <width> <height>
import { chromium } from "playwright";

const [route, w, h] = [
  process.argv[2] ?? "/setup",
  Number(process.argv[3] ?? 1024),
  Number(process.argv[4] ?? 700),
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h } });
await page.goto("http://localhost:5173" + route, { waitUntil: "networkidle" });
await page.waitForTimeout(300);

const result = await page.evaluate(() => {
  const vh = window.innerHeight;
  const offenders = [];
  for (const el of document.querySelectorAll("*")) {
    const rect = el.getBoundingClientRect();
    const overflowPx = Math.round(rect.bottom - vh);
    if (overflowPx > 0 && rect.height > 0) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className || "").toString().slice(0, 90),
        bottom: Math.round(rect.bottom),
        height: Math.round(rect.height),
        over: overflowPx,
        top: Math.round(rect.top),
      });
    }
  }
  // deepest offenders last-in-DOM with largest bottom first
  offenders.sort((a, b) => b.bottom - a.bottom);
  return { vh, docH: document.documentElement.scrollHeight, offenders: offenders.slice(0, 25) };
});

console.log(`viewport ${w}x${h} | doc height ${result.docH} | offenders:`);
for (const o of result.offenders) {
  console.log(`  <${o.tag}> bottom=${o.bottom} (over +${o.over}) h=${o.height} top=${o.top}`);
  console.log(`     class="${o.cls}"`);
}
await browser.close();
