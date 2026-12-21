import { expect, test } from "@playwright/test";
import { existsSync } from "node:fs";

const origin = "https://karburantisot.com";
// A picture still loading when a test ends must not count as a failure.
test.afterEach(async ({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));
const station = { type: "way", id: 390046236, center: { lat: 42.0711832, lon: 19.5069972 }, tags: { amenity: "fuel", name: "Kastrati" } };

test("reviewed France snapshot serves station prices, True Savings and a labelled cache fallback", async ({ page }) => {
  test.skip(process.env.VITE_FR_STATION_PILOT !== "true" || !existsSync("public/station-data/fr/latest.json"), "Requires the local France pilot fixture");
  const manifest = await page.request.get("http://127.0.0.1:4175/station-data/fr/latest.json").then(response => response.json());
  const fresh = Date.parse(manifest.checkedAt) + 60_000;
  await page.clock.setFixedTime(new Date(fresh));
  await page.addInitScript(() => localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false })));
  let failManifest = false;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin && url.origin !== "http://127.0.0.1:4175") return route.abort();
    if (failManifest && url.pathname === "/station-data/fr/latest.json") return route.fulfill({ status: 503 });
    return route.fulfill({ response: await route.fetch({ url: `http://127.0.0.1:4175${url.pathname}${url.search}` }) });
  });
  await page.goto(`${origin}/stations`);
  const panel = page.locator(".stationPilot");
  await expect(panel).toContainText("Choose a French city above");
  const chooseCity = async (name: string) => {
    await panel.getByRole("combobox", { name: "French city or search location" }).click();
    await page.getByRole("option", { name, exact:true }).click();
  };
  await chooseCity("Paris");
  await expect(panel.locator(".stationPilotList")).toContainText("EUR/L");
  await expect(panel.locator(".stationPilotList")).toContainText("Reported");
  await panel.getByRole("combobox", { name: "Compare with" }).click();
  await page.getByRole("option").nth(1).click();
  await panel.getByLabel("Total extra driving (km)").fill("5");
  await panel.getByLabel("Fuel used for driving (EUR/L)").fill("2");
  await expect(panel).toContainText("Estimated net saving");
  await chooseCity("Use search location");
  await expect(panel.locator(".stationPilotList")).toHaveCount(0);
  failManifest = true;
  await page.clock.setFixedTime(new Date(fresh + 16 * 60_000));
  await chooseCity("Paris");
  await expect(panel).toContainText("Saved results. Price sorting and savings estimates are paused.");
  await expect(panel.getByRole("heading", { name: "True Savings" })).toHaveCount(0);
  await chooseCity("Nice");
  await expect(panel).toContainText("Station prices are unavailable");
});

test("failed station request retries immediately, preserves empty/error distinction, and changes radius on mobile", async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false })));
  await context.grantPermissions(["geolocation"], { origin });
  await context.setGeolocation({ latitude: 42.0683, longitude: 19.5126 });
  await page.setViewportSize({ width: 360, height: 780 });
  let stationRequests = 0;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if ([origin, "http://127.0.0.1:4175"].includes(url.origin)) {
      const response = await route.fetch({ url: `http://127.0.0.1:4175${url.pathname}${url.search}` });
      return route.fulfill({ response });
    }
    if (url.hostname === "fuel-proxy.fenixkola.workers.dev") {
      stationRequests++;
      if (stationRequests === 1) return route.fulfill({ status: 503, body: "unavailable" });
      return route.fulfill({ json: { elements: [station] } });
    }
    return route.abort();
  });
  await page.goto(`${origin}/stations`);
  await expect(page.locator(".nearbyAlert")).toBeVisible();
  await expect(page.locator(".nearbyTable .mutedBox")).toHaveCount(0);
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(page.locator(".nearbyRow")).toHaveCount(1);
  expect(stationRequests).toBe(2);
  await page.getByRole("button", { name: /2 km/i }).click();
  await page.getByRole("button", { name: /10 km/i }).click();
  await expect(page.locator(".nearbyRow")).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("GPS outside Albania uses the global station path", async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false })));
  await context.grantPermissions(["geolocation"], { origin });
  await context.setGeolocation({ latitude: 52.52, longitude: 13.405 });
  let globalRequests = 0;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if ([origin, "http://127.0.0.1:4175"].includes(url.origin)) {
      const response = await route.fetch({ url: `http://127.0.0.1:4175${url.pathname}${url.search}` });
      return route.fulfill({ response });
    }
    if (url.hostname === "overpass.private.coffee") {
      globalRequests++;
      return route.fulfill({ json: { elements: [{ type: "node", id: 1, lat: 52.521, lon: 13.406, tags: { amenity: "fuel", name: "Berlin station" } }] } });
    }
    return route.abort();
  });
  await page.goto(`${origin}/stations`);
  await expect(page.locator(".nearbyRow")).toContainText("Berlin station");
  expect(globalRequests).toBe(1);
});

test("place search works without GPS and keeps Albanian feedback on a narrow screen", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false })));
  await page.setViewportSize({ width: 360, height: 780 });
  let failRefresh = false;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if ([origin, "http://127.0.0.1:4175"].includes(url.origin)) return route.fulfill({ response: await route.fetch({ url: `http://127.0.0.1:4175${url.pathname}${url.search}` }) });
    if (url.hostname === "fuel-proxy.fenixkola.workers.dev") return failRefresh ? route.fulfill({ status: 503, body: "unavailable" }) : route.fulfill({ json: { elements: [station] } });
    return route.abort();
  });
  await page.goto(`${origin}/stations`);
  await page.getByRole("button", { name: "Choose a place" }).click();
  const input = page.getByRole("searchbox", { name: "Search Albanian towns and villages" });
  await expect(input).toBeFocused();
  await input.fill("Shkoder");
  await expect(page.locator(".stationPlaceResults button").first()).toContainText("Shkodër");
  await page.locator(".stationPlaceResults button").first().click();
  await expect(page.locator(".nearbySub")).toContainText("Near Shkodër");
  await expect(page.locator(".nearbyRow")).toHaveCount(1);
  await page.locator(".hamburgerBtn").click();
  await page.getByRole("button", { name: "AL", exact: true }).click();
  await expect(page.locator(".nearbySub")).toContainText("Pranë vendit Shkodër");
  await page.getByRole("button", { name: "10 km" }).click();
  await expect(page.locator(".nearbyRow")).toHaveCount(1);
  failRefresh = true;
  await page.getByRole("button", { name: "Rifresko", exact: true }).click();
  await expect(page.locator(".nearbyAlert")).toContainText("Shërbimi i pikave nuk disponohet");
  await expect(page.locator(".nearbyAlert")).toContainText("rezultatet e mëparshme");
  await expect(page.locator(".nearbyRow")).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
