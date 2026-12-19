import { test, expect } from "@playwright/test";

const ROUTES = ["/", "/explore/", "/systems/", "/systems/energy/", "/countries/", "/countries/ind/", "/compare/", "/relationships/", "/timeline/", "/scenarios/", "/journeys/", "/journeys/how-energy-systems-differ/", "/insights/", "/data/", "/methodology/", "/about/", "/privacy/", "/terms/"];

for (const route of ROUTES) {
  test(`renders ${route} with one h1 and no page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(`${route}?webgl=off`);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/TELLURIVIA/);
    expect(errors).toEqual([]);
  });
}

test("unknown routes show the not-found page", async ({ page }) => {
  const res = await page.goto("/no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
