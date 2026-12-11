import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";

const root = resolve(process.argv[2] ?? "dist");
const runs = Number(process.argv[3] ?? 2);
if (runs !== 2 && runs !== 3) throw new Error("Use 2 or 3 cold runs per path.");
const representative = ["/", "/fuel-prices/albania", "/sq/cmimet-e-karburanteve-ne-shqiperi", "/stations"];
const paths = process.argv[4] ? representative.filter(path => path === process.argv[4]) : representative;
if (!paths.length) throw new Error("Choose one of the representative release routes.");
const types = { css: "text/css", js: "text/javascript", html: "text/html", json: "application/json", webp: "image/webp", svg: "image/svg+xml", png: "image/png", avif: "image/avif" };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    const path = url.pathname === "/" ? "/index.html" : url.pathname.includes(".") ? url.pathname : `${url.pathname}.html`;
    const file = resolve(root, "." + path);
    const fromRoot = relative(root, file);
    if (fromRoot.startsWith("..") || isAbsolute(fromRoot)) { response.writeHead(404).end(); return; }
    const contents = await readFile(file);
    const ext = file.split(".").at(-1);
    const compress = ["html", "css", "js", "json", "svg"].includes(ext);
    response.setHeader("Content-Type", types[ext] ?? "application/octet-stream");
    if (compress) response.setHeader("Content-Encoding", "gzip");
    response.end(compress ? gzipSync(contents) : contents);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  for (const path of paths) {
    for (let run = 0; run < runs; run++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block" });
      // Use the same offline third-party fixture before and after. No ads or tracking requests.
      await context.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.addInitScript((advertising) => {
        if (typeof advertising === "boolean") {
          localStorage.setItem("karburanti-privacy-v1", JSON.stringify({ version: 1, necessary: true, advertising }));
        }
        window.releasePerf = { lcp: null, shifts: [], tasks: [] };
        for (const type of ["largest-contentful-paint", "layout-shift", "longtask"]) {
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              if (type === "largest-contentful-paint") {
                const element = entry.element;
                const label = element?.closest('[role="dialog"]') ? "privacy dialog" : element?.className?.toString();
                window.releasePerf.lcp = { at: entry.startTime, tag: element?.tagName, label, url: entry.url };
              } else if (type === "layout-shift" && !entry.hadRecentInput) {
                window.releasePerf.shifts.push({ at: entry.startTime, score: entry.value });
              } else if (type === "longtask") window.releasePerf.tasks.push({ at: entry.startTime, duration: entry.duration });
            }
          }).observe({ type, buffered: true });
        }
      }, process.env.PERF_PRIVACY === "allow" ? true : process.env.PERF_PRIVACY === "decline" ? false : null);
      await page.goto(origin + path, { waitUntil: "load" });
      await page.waitForTimeout(1800);
      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const resources = performance.getEntriesByType("resource").filter(r => r.name.startsWith(location.origin + "/"));
        const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
        const { lcp, shifts, tasks } = window.releasePerf;
        const image = resources.find(r => lcp?.url && r.name === lcp.url);
        let cls = 0, score = 0, start = 0, previous = 0;
        for (const shift of shifts) {
          if (shift.at - previous > 1000 || shift.at - start > 5000) { score = 0; start = shift.at; }
          previous = shift.at;
          score += shift.score;
          cls = Math.max(cls, score);
        }
        return {
          fcp: Math.round(fcp), lcp: Math.round(lcp?.at ?? 0), cls: +cls.toFixed(4),
          blockingAfterFcp: Math.round(tasks.reduce((sum, task) => sum + (task.at >= fcp ? Math.max(0, task.duration - 50) : 0), 0)),
          requests: resources.length + 1, kb: Math.round((nav.transferSize + resources.reduce((sum, r) => sum + r.transferSize, 0)) / 1024),
          jsKb: Math.round(resources.filter(r => r.name.endsWith(".js")).reduce((sum, r) => sum + r.encodedBodySize, 0) / 1024),
          element: lcp ? `${lcp.tag} ${lcp.label}` : null, image: image ? new URL(image.name).pathname : null,
          ttfb: Math.round(nav.responseStart), discovery: image ? Math.round(Math.max(0, image.requestStart - nav.responseStart)) : null,
          imageLoad: image ? Math.round(image.responseEnd - image.requestStart) : null,
          renderDelay: Math.round(Math.max(0, (lcp?.at ?? 0) - (image?.responseEnd ?? nav.responseStart))),
        };
      });
      console.log(JSON.stringify({ path, run: run + 1, ...metrics }));
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
