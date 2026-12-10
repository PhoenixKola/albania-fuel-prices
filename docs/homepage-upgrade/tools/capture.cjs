const { chromium } = require("e:/Programming/Projects/Karburanti Sot/albania-fuel-prices/web/node_modules/playwright");
const [,, base, outDir, tag = ""] = process.argv;
const shots = [
  { name: "desktop-1440", w: 1440, h: 900 },
  { name: "mobile-390", w: 390, h: 844, mobile: true },
];
(async () => {
  const browser = await chromium.launch();
  for (const theme of ["dark", "light"]) for (const lang of ["en", "sq"]) for (const s of shots) {
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1, isMobile: !!s.mobile, hasTouch: !!s.mobile });
    await ctx.addInitScript(([th, lg]) => { localStorage.setItem("theme", th); localStorage.setItem("lang", lg); localStorage.setItem("karburanti-privacy-v1", JSON.stringify({version:1,necessary:true,advertising:false})); }, [theme, lang]);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const t0 = Date.now();
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(3200);
    const metrics = await page.evaluate(() => {
      const lcp = performance.getEntriesByType("largest-contentful-paint").at(-1);
      return { scrollW: document.documentElement.scrollWidth, innerW: innerWidth, lang: document.documentElement.lang };
    });
    const f = `${outDir}/${s.name}-${theme}-${lang}${tag}.png`;
    await page.screenshot({ path: f });
    if (s.name.startsWith("desktop") && theme === "dark" && lang === "en") await page.screenshot({ path: `${outDir}/${s.name}-${theme}-${lang}${tag}-full.png`, fullPage: true });
    console.log(f, JSON.stringify(metrics), errors.length ? "ERR " + errors.join(" | ") : "", Date.now() - t0 + "ms");
    await ctx.close();
  }
  await browser.close();
})();
