// Measures LCP, CLS and transfer size for a few routes against the served static export.
// Usage: node scripts/dev/perf.mjs [baseUrl] [--throttle]
// Results depend heavily on the machine: record CPU/GPU/network with every run.
import { chromium } from "@playwright/test";
const base = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "http://localhost:4173";
const throttle = process.argv.includes("--throttle");
const routes = ["/", "/explore/", "/countries/ind/", "/compare/", "/data/"];
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const rows = [];
for (const r of routes) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  if (throttle) {
    // Approximates "Fast 4G" + 4x CPU slowdown (Lighthouse mobile-like profile).
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  let bytes = 0;
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(base + r, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(1500);
  const m = await page.evaluate(() => window.__m);
  rows.push({ route: r, lcpMs: Math.round(m.lcp), cls: +m.cls.toFixed(3), transferKB: Math.round(bytes / 1024) });
  await ctx.close();
}
console.table(rows);
await browser.close();
