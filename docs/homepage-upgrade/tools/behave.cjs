const { chromium } = require("e:/Programming/Projects/Karburanti Sot/albania-fuel-prices/web/node_modules/playwright");
const base = process.argv[2] || "http://localhost:5180/";
const out = process.argv[3] || "motion";
const log = (...a) => console.log(...a);
const carPos = (p, sel) => p.evaluate((sel) => { const c = document.querySelector(sel); if (!c) return null; const r = c.querySelector(".lrCarBody").getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), facing: c.dataset.facing ?? null }; }, sel);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { localStorage.setItem("theme", "dark"); localStorage.setItem("lang", "en"); localStorage.setItem("karburanti-privacy-v1", JSON.stringify({version:1,necessary:true,advertising:false})); });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  // Opening sequence frames
  await p.waitForSelector(".lrHero[data-ready]");
  log("opening class:", await p.evaluate(() => document.querySelector(".lrHero").classList.contains("is-opening")));
  for (const t of [0, 450, 900, 1800]) { await p.waitForTimeout(t === 0 ? 0 : (t - (t === 450 ? 0 : t === 900 ? 450 : 900))); await p.screenshot({ path: `${out}/open-${t}ms.png` }); }
  await p.waitForLoadState("networkidle");
  log("hero car at rest:", JSON.stringify(await carPos(p, ".lrHero .lrCar")));
  log("price-tool:", await p.locator("#price-tool").count(), "ad slot:", await p.locator("[data-slot='home-after-primary-prices'], [id*='home-after-primary-prices'], [class*='home-after-primary-prices']").count());
  // CTA → car departs, scroll to journey, focus
  await p.getByRole("link", { name: /Estimate this trip/ }).click();
  await p.waitForTimeout(160);
  log("hero car after 160ms:", JSON.stringify(await carPos(p, ".lrHero .lrCar")));
  await p.screenshot({ path: `${out}/depart-160ms.png` });
  await p.waitForTimeout(1600);
  log("active element:", await p.evaluate(() => document.activeElement?.id), "journey top:", await p.evaluate(() => Math.round(document.querySelector("#journey").getBoundingClientRect().top)));
  await p.waitForTimeout(1200);
  log("journey car @50:", JSON.stringify(await carPos(p, "#journey .lrCar")));
  const readout = () => p.evaluate(() => [document.querySelector(".lrReadout")?.innerText.replace(/\s+/g, " "), document.querySelector(".lrBasis")?.innerText.replace(/\s+/g, " ")].join(" || "));
  log("readout 50:", await readout());
  const distance = p.getByLabel("Distance", { exact: true });
  await distance.fill("300");
  await p.waitForTimeout(150);
  log("journey car mid-move:", JSON.stringify(await carPos(p, "#journey .lrCar")));
  await p.waitForTimeout(1500);
  log("journey car @300:", JSON.stringify(await carPos(p, "#journey .lrCar")));
  log("readout 300:", await readout());
  await p.locator("#journey").screenshot({ path: `${out}/journey-300.png` });
  // Resize mid-motion
  await distance.fill("1000");
  await p.waitForTimeout(120);
  await p.setViewportSize({ width: 1280, height: 860 });
  await p.waitForTimeout(1500);
  log("after resize @1000:", JSON.stringify(await carPos(p, "#journey .lrCar")), "scrollW", await p.evaluate(() => document.documentElement.scrollWidth));
  await p.setViewportSize({ width: 1440, height: 900 });
  // Over limit / zero / empty
  await distance.fill("20000"); await p.waitForTimeout(200);
  log("readout 20000:", await readout());
  await distance.fill("0"); await p.waitForTimeout(200);
  log("readout 0:", await readout(), "| car:", JSON.stringify(await carPos(p, "#journey .lrCar")));
  await distance.fill("120"); await distance.blur();
  const cons = p.getByLabel("Consumption", { exact: true });
  await cons.fill("0"); await p.waitForTimeout(200);
  log("readout cons 0:", await readout());
  await cons.fill("6,5"); await cons.blur(); await p.waitForTimeout(200);
  log("readout 120@6.5:", await readout());
  // Slider keyboard
  const slider = p.getByRole("slider", { name: /Distance/ });
  await slider.focus(); await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowRight");
  log("after 2x ArrowRight:", await distance.inputValue());
  // Fuel switch in journey syncs board
  await p.locator(".lrFuelPick button", { hasText: "Gasoline 95" }).click();
  await p.waitForTimeout(200);
  log("board selected:", await p.evaluate(() => document.querySelector(".lrBoardRow.is-selected")?.innerText.replace(/\s+/g, " ")), "| pump:", await p.evaluate(() => document.querySelector(".lrPumpLight")?.textContent));
  log("quick calc trip km synced:", await p.evaluate(() => [...document.querySelectorAll("#price-tool input, .quickCalc input, [class*='quickCalc'] input")].map(i => i.value).join(",")));
  // Countries: find one without LPG
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.locator(".lrBoardCountry .tripSelectTrigger").click();
  const options = await p.locator(".tripSelectOption").allInnerTexts();
  log("countries:", options.length);
  let found = null;
  for (const name of options.slice(0, 40)) {
    if (!(await p.locator(".tripSelectMenu").count())) await p.locator(".lrBoardCountry .tripSelectTrigger").click();
    await p.locator(".tripSelectOption", { hasText: new RegExp(`^${name}$`) }).first().click();
    await p.waitForTimeout(120);
    const lpg = await p.evaluate(() => [...document.querySelectorAll(".lrBoardRow")].at(-1)?.innerText.replace(/\s+/g, " "));
    if (/Not reported|—/.test(lpg)) { found = name; log("no-LPG market:", name, "row:", lpg); break; }
  }
  if (found) {
    await p.locator(".lrBoardRow").last().click();
    await p.waitForTimeout(200);
    log("readout no price:", await readout());
    await p.locator("#journey").screenshot({ path: `${out}/journey-noprice.png` });
  }
  await p.screenshot({ path: `${out}/hero-after-country.png` });
  log("errors:", errors.length ? errors.join(" | ") : "none");
  await b.close();
})();
