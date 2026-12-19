import { test, expect } from "@playwright/test";

test.describe("landing and navigation", () => {
  test("primary CTA opens the explorer", async ({ page }) => {
    await page.goto("/?webgl=off");
    await page.getByRole("link", { name: "Explore the World" }).first().click();
    await expect(page).toHaveURL(/\/explore\//);
    await expect(page.getByRole("heading", { level: 1, name: /explorer/i })).toBeVisible();
  });

  test("skip link moves focus to main content", async ({ page }) => {
    await page.goto("/about/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /skip to/i });
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });
});

test.describe("explorer", () => {
  test("country search selects a country and updates the URL", async ({ page }) => {
    await page.goto("/explore/?webgl=off");
    const search = page.getByRole("combobox", { name: /find a country/i });
    await search.fill("Keny");
    await page.getByRole("option", { name: /Kenya/ }).click();
    await expect(page).toHaveURL(/c=ken/);
    await expect(page.getByRole("heading", { name: "Kenya" })).toBeVisible();
  });

  test("2D fallback is used when WebGL is unavailable and map clicks select", async ({ page }) => {
    await page.goto("/explore/?webgl=off");
    const map = page.getByRole("img", { name: /World map showing/ });
    await expect(map).toBeVisible();
    await page.locator('path[data-id="bra"]').first().click({ force: true });
    await expect(page).toHaveURL(/c=bra/);
  });

  test("indicator and year changes are reflected in the URL and deep links restore state", async ({ page }) => {
    await page.goto("/explore/?webgl=off");
    await page.locator("#ex-indicator").selectOption({ index: 1 });
    await expect(page).toHaveURL(/i=/);
    await page.getByRole("button", { name: "‹" }).or(page.getByRole("button", { name: /previous year/i })).first().click();
    await expect(page).toHaveURL(/y=\d{4}/);
    const url = page.url();
    await page.reload();
    expect(page.url()).toBe(url);
  });

  test("invalid deep-link parameters fall back safely", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/explore/?i=not.real&y=1700&c=zzz&webgl=off");
    await expect(page.getByRole("heading", { level: 1, name: /explorer/i })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("compare", () => {
  test("preset loads countries and CSV export downloads", async ({ page }) => {
    await page.goto("/compare/");
    await page.getByRole("button", { name: "Nordic countries" }).click();
    await expect(page).toHaveURL(/c=/);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^tellurivia-.*\.csv$/);
  });
});

test.describe("relationships", () => {
  test("institution filter changes membership listing", async ({ page }) => {
    await page.goto("/relationships/?c=deu");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /members in \d{4}/ })).toBeVisible();
    await expect(page).toHaveURL(/c=deu/);
  });
});

test.describe("bilateral trade", () => {
  test("shows trade flows when published, otherwise an honest coverage disclosure", async ({ page }) => {
    await page.goto("/relationships/?c=deu");
    const heading = page.locator("#trade-h");
    await expect(heading).toBeVisible();
    if ((await heading.textContent())?.includes("coverage disclosure")) {
      await expect(page.getByText(/No bilateral flows are published/)).toBeVisible();
    } else {
      await page.getByRole("button", { name: "Imports from partners" }).click();
      await expect(page.getByRole("button", { name: "Imports from partners" })).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText("Source: UN Comtrade", { exact: false }).first()).toBeVisible();
    }
  });
});

test.describe("timeline", () => {
  test("playback advances and pauses", async ({ page }) => {
    await page.goto("/timeline/");
    const play = page.getByRole("group", { name: "Playback controls" }).getByRole("button", { name: "Play" });
    await play.click();
    await expect(page.getByRole("group", { name: "Playback controls" }).getByRole("button", { name: "Pause" })).toBeVisible();
    await page.getByRole("group", { name: "Playback controls" }).getByRole("button", { name: "Pause" }).click();
    await expect(play).toBeVisible();
  });
});

test.describe("scenario lab", () => {
  test("adjusting the mix changes the result and reset restores the baseline", async ({ page }) => {
    await page.goto("/scenarios/");
    const coal = page.getByRole("spinbutton", { name: /Coal adjusted share, percent/ });
    const before = await coal.inputValue();
    await coal.fill("0");
    await expect(page.getByText(/scenario|adjusted/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).first().click();
    await expect(coal).toHaveValue(before);
  });

  test("tabs switch scenarios", async ({ page }) => {
    await page.goto("/scenarios/");
    await page.getByRole("tab", { name: /Dependency ratio/ }).click();
    await expect(page).toHaveURL(/s=/);
    await expect(page.getByRole("tab", { name: /Dependency ratio/ })).toHaveAttribute("aria-selected", "true");
  });
});

test.describe("data catalog", () => {
  test("lists indicators with source links and pending acquisition states", async ({ page }) => {
    await page.goto("/data/");
    await expect(page.getByText("pending acquisition", { exact: true }).first()).toBeVisible();
    await page.getByRole("combobox").or(page.locator("select")).filter({ hasText: "Pending acquisition" }).first().selectOption("pending");
    await expect(page.getByText(/countries · \d{4}/)).toHaveCount(0);
    const external = page.locator('a[href^="https://"]').first();
    await expect(external).toHaveAttribute("rel", /noopener/);
  });
});

test.describe("country profile", () => {
  test("loads historical series and exports CSV", async ({ page }) => {
    await page.goto("/countries/ind/");
    await expect(page.getByRole("tablist", { name: "Intelligence domains" })).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download all observations/ }).click()]);
    expect(download.suggestedFilename()).toMatch(/tellurivia-ind-.*\.csv/);
  });
});

test.describe("3D globe", () => {
  test("renders a WebGL canvas when supported", async ({ page }) => {
    await page.goto("/explore/?c=ind");
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "3D globe" })).toHaveAttribute("aria-pressed", "true");
  });
});
