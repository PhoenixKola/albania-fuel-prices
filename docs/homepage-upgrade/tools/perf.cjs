const { chromium } = require("e:/Programming/Projects/Karburanti Sot/albania-fuel-prices/web/node_modules/playwright");
const [,, base, runs = "3"] = process.argv;
const profiles = {
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1, net: { latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 } },
  mobile: { viewport: { width: 390, height: 844 }, mobile: true, cpu: 4, net: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 } },
};
const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
(async () => {
  const browser = await chromium.launch();
  for (const [name, p] of Object.entries(profiles)) {
    const res = { lcp: [], cls: [], bytes: [], img: [], js: [], lcpEl: "" };
    for (let i = 0; i < +runs; i++) {
      const ctx = await browser.newContext({ viewport: p.viewport, isMobile: !!p.mobile, hasTouch: !!p.mobile, deviceScaleFactor: p.mobile ? 2 : 1 });
      await ctx.addInitScript(() => {
        localStorage.setItem("theme", "dark");
        localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising: false }));
        window.__cls = 0; window.__lcp = 0; window.__lcpEl = "";
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => { const e = l.getEntries().at(-1); window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.className || e.element.tagName)) + ""; }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, ...p.net });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
      const types = {}; let bytes = 0, img = 0, js = 0;
      cdp.on("Network.responseReceived", (e) => { types[e.requestId] = e.type; });
      cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; if (types[e.requestId] === "Image") img += e.encodedDataLength; if (types[e.requestId] === "Script") js += e.encodedDataLength; });
      await page.goto(base, { waitUntil: "load", timeout: 90000 });
      await page.waitForTimeout(5000);
      const m = await page.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls, el: window.__lcpEl }));
      res.lcp.push(m.lcp); res.cls.push(m.cls); res.bytes.push(bytes); res.img.push(img); res.js.push(js); res.lcpEl = m.el;
      await ctx.close();
    }
    console.log(name, JSON.stringify({ lcpMs: Math.round(median(res.lcp)), cls: +median(res.cls).toFixed(3), transferKB: Math.round(median(res.bytes) / 1024), imageKB: Math.round(median(res.img) / 1024), jsKB: Math.round(median(res.js) / 1024), lcpElement: res.lcpEl.slice(0, 60), runs: res.lcp.map(Math.round) }));
  }
  await browser.close();
})();
