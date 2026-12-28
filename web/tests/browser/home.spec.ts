import { TEST_NOW, diesel, euros, notice } from "./reference";
import { expect, test, type Page } from "@playwright/test";
import { tripSearch } from "../../src/utils/trip";

const origin = "https://karburantisot.com";
// A picture still loading when a test ends must not count as a failure.
test.afterEach(async ({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));
async function isolate(page: Page, options: { noPrices?: boolean; reducedMotion?: boolean } = {}) {
  // Keep historical calculator regression fixtures at a fixed date before the board closure.
  await page.clock.setFixedTime(TEST_NOW);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false }));
    localStorage.setItem("lang", "en");
  });
  if (options.reducedMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (options.noPrices && url.pathname === "/data/eu-weekly.v1.json") return route.abort();
    if ([origin, "http://127.0.0.1:4175"].includes(url.origin)) {
      const response = await route.fetch({ url: `http://127.0.0.1:4175${url.pathname}${url.search}` });
      return route.fulfill({ response });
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
  await expect(rows.nth(0)).toContainText((notice.prices.gasoline ?? notice.prices.gasoline95) + " ALL/L");
  await expect(rows.nth(1)).toContainText(diesel + " ALL/L");
  if (notice.prices.gas) await expect(rows.nth(2)).toContainText("Gas (type unspecified)");
  await expect(board(page)).toContainText("Sources and details");
  await rows.nth(2).click();
  await expect(rows.nth(2)).toHaveAttribute("aria-pressed", "true");
  await board(page).getByRole("combobox").click();
  await page.getByRole("option", { name: "Andorra", exact: true }).click();
  await expect(rows.nth(2)).toContainText("Not reported");
  await expect(rows.nth(2)).not.toContainText("€");
  await expect(readout(page)).not.toContainText("€");
  await expect(page.locator("#journey .lrBasis")).toContainText("No LPG reference price is reported for Andorra");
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
  await expect(readout(page)).toContainText(euros(diesel * 7 / 100));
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

test("failed refresh retains the accepted notice and the retry notice reachable on a small phone", async ({ page }) => {
  const errors = await isolate(page, { noPrices: true });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(origin);
  await expect(board(page)).toContainText(diesel + " ALL/L");
  await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.getByRole("button", { name: "Refresh", exact:true }).click();
  await expect(page.locator(".alert")).toContainText("Try again");
  await expect(board(page)).toContainText(diesel + " ALL/L");
  await expect(readout(page)).toContainText("€");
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

test("fuel answers lead their pages and are linked from the home and Albania pages", async ({ page }) => {
  const errors = await isolate(page);
  for (const path of ["/", "/sq", "/fuel-prices/albania"]) {
    await page.goto(origin + path);
    for (const fuel of ["naftes", "benzines", "gazit"]) await expect(page.locator(`#root a[href="/sq/cmimi-i-${fuel}-sot"]`)).toHaveCount(1);
  }
  await page.goto(`${origin}/sq/cmimi-i-naftes-sot`);
  await expect(page.locator("main header")).toContainText("Sa është nafta sot në Shqipëri?");
  await expect(page.locator("main header")).toContainText(`${diesel} lekë për litër`);
  expect(errors).toEqual([]);
});
