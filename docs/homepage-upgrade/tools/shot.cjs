const { chromium } = require("e:/Programming/Projects/Karburanti Sot/albania-fuel-prices/web/node_modules/playwright");
// usage: node shot.cjs <url> <outDir> <w>x<h>[,...] <theme> <lang> [journey] [full]
const [,, base, outDir, sizes, theme = "dark", lang = "en", ...flags] = process.argv;
(async () => {
  const browser = await chromium.launch();
  for (const size of sizes.split(",")) {
    const [w, h] = size.split("x").map(Number);
    const mobile = w < 760;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: flags.includes("rm") ? "reduce" : "no-preference" });
    await ctx.addInitScript(([th, lg]) => { localStorage.setItem("theme", th); localStorage.setItem("lang", lg); localStorage.setItem("karburanti-privacy-v1", JSON.stringify({version:1,necessary:true,advertising:false})); sessionStorage.setItem("karburanti-living-road-opened","1"); }, [theme, lang]);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    const tag = `${w}-${theme}-${lang}`;
    await page.screenshot({ path: `${outDir}/hero-${tag}.png` });
    if (flags.includes("full")) await page.screenshot({ path: `${outDir}/full-${tag}.png`, fullPage: true });
    if (flags.includes("journey")) {
      const j = page.locator("#journey");
      await j.scrollIntoViewIfNeeded();
      await page.waitForTimeout(2500);
      await j.screenshot({ path: `${outDir}/journey-${tag}.png` });
    }
    const m = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: innerWidth }));
    console.log(tag, JSON.stringify(m), errors.length ? "ERR " + errors.join(" | ") : "ok");
    await ctx.close();
  }
  await browser.close();
})();
