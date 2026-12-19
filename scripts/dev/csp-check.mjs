import { chromium } from "@playwright/test";
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage();
const v = [];
p.on("console", (m) => { if (/Content Security Policy|Refused/.test(m.text())) v.push(m.text().slice(0, 200)); });
await p.route("**/*", async (route) => { const r = await route.fetch(); const h = { ...r.headers() }; if ((h["content-type"] || "").includes("text/html")) h["content-security-policy"] = csp; await route.fulfill({ response: r, headers: h }); });
for (const u of ["/", "/explore/?c=ind", "/countries/ind/", "/compare/"]) { await p.goto("http://localhost:4173" + u, { waitUntil: "networkidle" }); await p.waitForTimeout(2500); }
console.log(v.length ? v.join("\n") : "no CSP violations");
await b.close();
