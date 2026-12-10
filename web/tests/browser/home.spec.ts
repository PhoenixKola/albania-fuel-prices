import { expect, test, type Page } from "@playwright/test";
import { tripSearch } from "../../src/utils/trip";

const origin = "https://karburantisot.com";
const fixture = {
  as_of: "2026-09-08", region: "Europe", unit: "EUR/L", source: "Test price feed", source_url: "https://example.org/prices",
  fetched_at_utc: "2026-09-08T12:00:00Z", countries: [
    { country: "Albania", gasoline95_eur: 1.9, diesel_eur: 2, lpg_eur: null },
    { country: "Greece", gasoline95_eur: 1.8, diesel_eur: 1.5, lpg_eur: 0.8 },
  ],
};

// Every external request is intercepted; the homepage is served from the isolated fixture build.
async function isolate(page: Page, options: { noPrices?: boolean; reducedMotion?: boolean } = {}) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false }));
    localStorage.setItem("lang", "en");
  });
  if (options.reducedMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if ([origin, "http://127.0.0.1:4175"].includes(url.origin)) {
      const response = await route.fetch({ url: `http://127.0.0.1:4175${url.pathname}${url.search}` });
      return route.fulfill({ response });
    }
    if (url.hostname === "raw.githubusercontent.com" && url.pathname.endsWith("latest.json")) {
      return options.noPrices ? route.abort() : route.fulfill({ json: fixture });
    }
    if (url.hostname === "cdn.jsdelivr.net") return route.fulfill({ json: { date: "2026-09-08", eur: { all: 100, usd: 1.1 } } });
    return route.abort();
  });
  return errors;
}

const board = (page: Page) => page.locator(".lrHero .lrBoard");
const readout = (page: Page) => page.locator("#journey .lrReadout");

test("station board renders live feed prices and never invents a missing LPG price", async ({ page }) => {
  const errors = await isolate(page);
  await page.goto(origin);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const rows = board(page).locator(".lrBoardRow");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("€1.90");
  await expect(rows.nth(1)).toContainText("€2.00");
  await expect(rows.nth(2)).toContainText("Not reported");
  await expect(rows.nth(2)).not.toContainText("€");
  await expect(board(page)).toContainText("Test price feed");

  await rows.nth(2).click();
  await expect(rows.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(readout(page)).not.toContainText("€");
  await expect(page.locator("#journey .lrBasis")).toContainText("No LPG reference price is reported for Albania");

  await board(page).getByRole("combobox").click();
  await page.getByRole("option", { name: "Greece", exact: true }).click();
  await expect(rows.nth(2)).toContainText("€0.80");
  await expect(readout(page)).toContainText("€2.80");
  expect(errors).toEqual([]);
});

test("journey CTA reaches the estimator and inputs drive a real, bounded estimate", async ({ page }) => {
  const errors = await isolate(page);
  await page.goto(origin);
  await page.getByRole("link", { name: /Estimate this trip/ }).click();
  await expect(page.locator("#journey")).toBeFocused();
  await expect.poll(() => page.locator("#journey").evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeLessThan(200);

  const distance = page.getByLabel("Distance", { exact: true });
  const consumption = page.getByLabel("Consumption", { exact: true });
  await distance.fill("100");
  await consumption.fill("7");
  await expect(readout(page)).toContainText("7.0 L");
  await expect(readout(page)).toContainText("€14.00");
  const expected = `/trip-cost-calculator${tripSearch({ legs: [{ country: "Albania", km: "100" }], consumption: "7", fuel: "diesel", roundTrip: false })}`;
  await expect(page.locator("#journey .lrFullCalc")).toHaveAttribute("href", expected);

  const car = page.locator("#journey .lrCar");
  const before = await car.evaluate((el) => el.style.transform);
  await distance.fill("600");
  await expect.poll(() => car.evaluate((el) => el.style.transform)).not.toBe(before);

  for (const bad of ["0", "20000"]) {
    await distance.fill(bad);
    await expect(readout(page)).not.toContainText("€");
    await expect(distance).toHaveAttribute("aria-invalid", "true");
  }
  await distance.fill("100");
  await consumption.fill("0");
  await expect(readout(page)).not.toContainText("€");

  await consumption.fill("7");
  await page.getByRole("slider", { name: /Distance/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(distance).toHaveValue("105");
  expect(errors).toEqual([]);
});

test("reduced motion skips the opening and moves the car without animation", async ({ page }) => {
  const errors = await isolate(page, { reducedMotion: true });
  await page.goto(origin);
  await expect(page.locator(".lrHero")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".lrHero")).not.toHaveClass(/is-opening/);
  await page.getByRole("link", { name: /Estimate this trip/ }).click();
  await expect(page.locator("#journey")).toBeFocused();
  const car = page.locator("#journey .lrCar");
  await page.getByLabel("Distance", { exact: true }).fill("300");
  const first = await car.evaluate((el) => el.style.transform);
  await page.waitForTimeout(250);
  expect(await car.evaluate((el) => el.style.transform)).toBe(first);
  expect(errors).toEqual([]);
});

test("feed failure keeps the hero honest and the retry notice reachable on a small phone", async ({ page }) => {
  const errors = await isolate(page, { noPrices: true });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(origin);
  await expect(board(page).locator(".lrBoardRow").first()).toContainText("Unavailable");
  await expect(board(page)).not.toContainText("€");
  await expect(page.locator(".alert")).toContainText("Try again");
  await expect(page.locator("#journey .lrBasis")).toContainText("not available right now");
  await expect(readout(page)).not.toContainText("€");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(errors).toEqual([]);
});

test("production build ships no scene lab and keeps the price tool anchor", async ({ page }) => {
  const errors = await isolate(page);
  await page.goto(`${origin}/?lab`);
  await expect(page.locator(".lrHero")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".lrLab")).toHaveCount(0);
  await expect(page.locator("#price-tool")).toHaveCount(1);
  expect(errors).toEqual([]);
});
