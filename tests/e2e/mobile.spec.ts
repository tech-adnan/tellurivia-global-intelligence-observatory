import { test, expect } from "@playwright/test";

test("mobile navigation opens, navigates and closes", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/about/");
  const toggle = page.getByRole("button", { name: /menu/i });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("navigation").getByRole("link", { name: "Compare" }).last().click();
  await expect(page).toHaveURL(/\/compare\//);
  await expect(page.getByRole("button", { name: /menu/i })).toHaveAttribute("aria-expanded", "false");
});

test("mobile explorer has no horizontal overflow", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/explore/?webgl=off");
  await expect(page.getByRole("img", { name: /World map showing/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
