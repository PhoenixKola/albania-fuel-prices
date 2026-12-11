import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { bulletinLicense, bulletinSource, distributionOrigin, embedPath, euro, fuelNames, fuels, locales, marketNames, markets, parseEmbedPath, regionalFuelReport, reportDate, themes } from "../src/config/regionalFuel";

const css = `
  :root { color-scheme: light dark; }
  :root[data-theme=light] { color-scheme: light; }
  :root[data-theme=dark] { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: .625rem; font: 1rem/1.45 system-ui, sans-serif; color: light-dark(#11362c,#e9faf4); background: light-dark(#f0f8f3,#102923); }
  main { max-width: 35rem; margin: auto; padding: clamp(.75rem, 4%, 1.5rem); border: 1px solid light-dark(#75988a,#628477); border-radius: .75rem; background: light-dark(#fff,#142f28); overflow-wrap: anywhere; }
  header p, footer { font-size: .875rem; }
  h1 { margin: .35rem 0; font-size: 1.25rem; line-height: 1.2; }
  p { margin: .4rem 0; }
  .price { font-size: clamp(1.5rem, 7vw, 2.25rem); font-variant-numeric: tabular-nums; }
  footer { border-top: 1px solid light-dark(#75988a,#628477); margin-top: .8rem; padding-top: .55rem; }
  a { color: light-dark(#095d46,#8defcd); text-underline-offset: .15em; }
  a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
`;

export const embedCsp = `default-src 'none'; style-src 'sha256-${createHash("sha256").update(css).digest("base64")}'; base-uri 'none'; form-action 'none'; frame-ancestors https: http://localhost:* http://127.0.0.1:*`;

const labels = {
  en: {
    reference: "National reference · Tax included", missing: "No recent verified reference available.",
    date: "Observation date", next: "Check the source for a newer reading after", note: "Pump prices vary.",
    provider: "European Commission · Weekly Oil Bulletin", conversion: "Converted to EUR/L", report: "Full report at Karburanti Sot",
  },
  sq: {
    reference: "Referencë kombëtare · Me taksa", missing: "Nuk ka referencë të verifikuar nga ditët e fundit.",
    date: "Data e vëzhgimit", next: "Për një lexim më të ri, kontrolloni burimin pas datës", note: "Çmimet në pompë ndryshojnë.",
    provider: "Komisioni Evropian · Buletini javor i naftës", conversion: "Kthyer në EUR/L", report: "Raporti i plotë te Karburanti Sot",
  },
};

export function fuelEmbedHtml(path: string, report = regionalFuelReport()) {
  const choice = parseEmbedPath(path);
  if (!choice) return null;
  const { market, fuel, lang, theme } = choice;
  const c = labels[lang];
  const title = `${marketNames[market][lang]} · ${fuelNames[fuel][lang]}`;
  const row = report.rows.find(r => r.market === market && r.fuel === fuel);
  const value = report.delayed ? null : row?.eurMilliPerL;
  return `<!doctype html>
<html lang="${lang}" data-theme="${theme}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, follow"><meta name="referrer" content="no-referrer">
<title>${title} · Karburanti Sot</title><style>${css}</style></head>
<body><main>
<header><p>${c.reference}</p><h1>${title}</h1></header>
${value == null ? `<p>${c.missing}</p>` : `<p><strong class="price">${euro(value / 1000, lang, 3)}</strong> / L</p>`}
${report.asOf ? `<p>${c.date}: <time datetime="${report.asOf}">${reportDate(report.asOf, lang)}</time></p>` : ""}
${value != null && report.reviewBy ? `<p>${c.next} <time datetime="${report.reviewBy}">${reportDate(report.reviewBy, lang)}</time>. ${c.note}</p>` : ""}
<footer><a href="${bulletinSource}" target="_blank" rel="noopener noreferrer">${c.provider}</a>
<p>${c.conversion} · <a href="${bulletinLicense}" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>
<a href="${distributionOrigin}/market-report#eu-weekly" target="_blank" rel="noopener noreferrer">${c.report}</a></footer>
</main></body></html>`;
}

export function writeFuelEmbeds(dist: string) {
  mkdirSync(resolve(dist, "embed"), { recursive: true });
  const rules = [];
  const report = regionalFuelReport();
  for (const market of markets) for (const fuel of fuels) for (const lang of locales) for (const theme of themes) {
    const path = embedPath({ market, fuel, lang, theme });
    const html = fuelEmbedHtml(path, report);
    if (!html) throw new Error(`Invalid widget path ${path}`);
    writeFileSync(resolve(dist, `.${path}.html`), html, "utf8");
    rules.push(`${path}
  ! X-Frame-Options
  Content-Security-Policy: ${embedCsp}
  Cache-Control: public, max-age=300, must-revalidate
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex, follow`);
  }
  appendFileSync(resolve(dist, "_headers"), `\n${rules.join("\n\n")}\n`, "utf8");
}
