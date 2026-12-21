/**
 * Build-time analysis of the European Commission Weekly Oil Bulletin series
 * (data/v2/eu-weekly.json). Every comparison names its baseline Monday and
 * uses only member states reported in both weeks; nothing is interpolated
 * into daily points and no other source is joined to the series.
 */
import { acceptedWeeks, EU27_NAMES, EU_REFERENCE_SOURCE, EU_REFERENCE_URL, type EuWeeklyFile } from "../src/models/webReference";
import type { FuelType } from "../src/models/fuel";
import { countryLabel } from "../src/utils/countryLabel";
import { formatDate as localDate, formatNumber } from "../src/utils/localeFormat";
import { litrePrice } from "../src/utils/money";
import { formatDate, renderLineChart, renderSparkline, type Point } from "./charts";

type Week = ReturnType<typeof acceptedWeeks>[number];
type Lang = "en" | "sq";

export type WeeklyContext = { ok: boolean; weeks: Week[]; latest: Week | null; startLabel: string; endLabel: string };

export function weeklyContext(file: EuWeeklyFile | null | undefined, now = new Date()): WeeklyContext {
  const weeks = acceptedWeeks(file, now);
  return { ok: weeks.length > 0, weeks, latest: weeks[0] ?? null, startLabel: weeks.length ? formatDate(weeks.at(-1)!.as_of) : "", endLabel: weeks.length ? formatDate(weeks[0].as_of) : "" };
}

const DAY = 86_400_000;
const FUEL_EN: Record<FuelType, string> = { diesel: "Diesel", gasoline95: "Petrol 95", lpg: "LPG" };
const FUEL_SQ: Record<FuelType, string> = { diesel: "Nafta", gasoline95: "Benzina 95", lpg: "LPG" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const longDate = (iso: string, lang: Lang) => localDate(iso, lang, { month: "long" });
const percent = (v: number, lang: Lang) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${formatNumber(Math.abs(v), lang, { min: 1, max: 1 })}%`;
const codeOf = (country: string) => Object.entries(EU27_NAMES).find(([, name]) => name === country)?.[0];

/** Newest accepted week at least `days` before the latest, if it is within one extra week of that target. */
export function baselineWeek(ctx: WeeklyContext, days: number): Week | null {
  if (!ctx.latest) return null;
  const target = Date.parse(`${ctx.latest.as_of}T00:00:00Z`) - days * DAY;
  const base = ctx.weeks.find((w) => Date.parse(`${w.as_of}T00:00:00Z`) <= target);
  return base && Date.parse(`${base.as_of}T00:00:00Z`) >= target - 7 * DAY ? base : null;
}

/** EU-27 mean over member states reported in every week compared, so coverage never shifts the average. */
export function sameCoverageAverage(weeks: Week[], fuel: FuelType): { values: number[]; markets: number } | null {
  if (!weeks.length) return null;
  const codes = Object.keys(EU27_NAMES).filter((code) => weeks.every((w) => typeof w.countries[code]?.[fuel] === "number"));
  if (!codes.length) return null;
  return { values: weeks.map((w) => codes.reduce((sum, code) => sum + w.countries[code][fuel]!, 0) / codes.length), markets: codes.length };
}

function ranked(week: Week, fuel: FuelType) {
  return Object.entries(week.countries)
    .flatMap(([code, fuels]) => typeof fuels[fuel] === "number" ? [{ country: EU27_NAMES[code], price: fuels[fuel]! }] : [])
    .sort((a, b) => a.price - b.price || a.country.localeCompare(b.country));
}

function points(ctx: WeeklyContext, code: string, fuel: FuelType): Point[] {
  return [...ctx.weeks].reverse().flatMap((w) => typeof w.countries[code]?.[fuel] === "number" ? [{ date: w.as_of, value: w.countries[code][fuel]! }] : []);
}

function change(ctx: WeeklyContext, code: string, fuel: FuelType, days: number) {
  const base = baselineWeek(ctx, days);
  const now = ctx.latest?.countries[code]?.[fuel];
  const then = base?.countries[code]?.[fuel];
  return base && typeof now === "number" && typeof then === "number" ? { pct: ((now - then) / then) * 100, since: base.as_of } : null;
}

const cite = `<a href="${EU_REFERENCE_URL}" target="_blank" rel="noopener noreferrer">${EU_REFERENCE_SOURCE}</a> (CC BY 4.0)`;

/** Country-page section for an EU member state; "" for every other market. */
export function renderCountryWeekly(ctx: WeeklyContext, country: { dataCountryName: string; label: string }, lang: Lang = "en"): string {
  const code = codeOf(country.dataCountryName);
  if (!ctx.ok || !code || !ctx.latest?.countries[code]) return "";
  const sq = lang === "sq";
  const label = esc(countryLabel(country.label, lang));
  const names = sq ? FUEL_SQ : FUEL_EN;
  const start = longDate(ctx.weeks.at(-1)!.as_of, lang);
  const end = longDate(ctx.latest.as_of, lang);
  const fuels = (["diesel", "gasoline95", "lpg"] as FuelType[]).filter((f) => typeof ctx.latest!.countries[code][f] === "number");
  const moved = (change: { pct: number; since: string } | null) =>
    change ? `${percent(change.pct, lang)} <small>${sq ? "nga" : "since"} ${localDate(change.since, lang)}</small>` : "—";
  const rows = fuels.map((fuel) => {
    const series = points(ctx, code, fuel);
    const values = series.map((p) => p.value);
    return `
            <tr>
              <th scope="row">${names[fuel]}</th>
              <td>${litrePrice(values.at(-1)!, lang)}</td>
              <td>${litrePrice(Math.min(...values), lang)}</td>
              <td>${litrePrice(Math.max(...values), lang)}</td>
              <td>${moved(change(ctx, code, fuel, 30))}</td>
              <td>${moved(change(ctx, code, fuel, 90))}</td>
              <td>${renderSparkline(series)}</td>
            </tr>`;
  }).join("");
  const headline = fuels[0];
  const chart = renderLineChart({
    points: points(ctx, code, headline),
    title: sq ? `${names[headline]} në ${countryLabel(country.label, lang)}, referencë javore, ${start} – ${end}` : `${country.label} ${names[headline].toLowerCase()} weekly reference, ${start} to ${end}`,
    format: (v) => litrePrice(v, lang),
    formatDate: (iso) => localDate(iso, lang, { year: false }),
  });
  const short = baselineWeek(ctx, 90) ? "" : sq ? " Seria është ende e shkurtër për krahasim 90-ditor." : " The series is still too short for a 90-day comparison.";
  const heads = sq
    ? ["Karburanti", `Java e ${end}`, "Më e ulëta", "Më e larta", "30 ditë", "90 ditë", "Trendi"]
    : ["Fuel", `Week of ${end}`, "Series low", "Series high", "30-day", "90-day", "Trend"];
  return `
        <section class="contentSection">
          <h2 class="contentHeading">${sq ? `Historiku javor i çmimeve në ${label}` : `${label} weekly fuel reference history`}</h2>
          <p class="contentBody">${sq
            ? `${ctx.weeks.length} lexime javore të Komisionit për ${label}, nga java e ${start} deri në javën e ${end}. Çdo shifër është çmimi kombëtar me taksa që shteti raportoi për atë të hënë.`
            : `${ctx.weeks.length} weekly Commission readings for ${label}, from the week of ${start} to the week of ${end}. Each figure is the national consumer price including taxes that ${label} reported for that Monday.`}${short}</p>
          ${chart}
          <div class="tableScroll">
          <table class="contentTable">
            <caption class="tableCaption">${label}, ${start} – ${end}. ${sq ? "Euro për litër." : "EUR per litre."}</caption>
            <thead>
              <tr>${heads.map((head) => `<th scope="col">${head}</th>`).join("")}</tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
          </div>
          <p class="contentBodyMuted">${sq ? "Burimi" : "Source"}: ${cite}. ${sq
            ? "Vlerat javore nuk janë çmime ditore dhe as çmime të një pompe. Shiko <a href=\"/methodology\">metodologjinë</a>."
            : "Weekly values are not daily prices and are not station prices. See <a href=\"/methodology\">the methodology</a>."}</p>
        </section>`;
}

/** Short homepage summary, identical in prerender and React. */
export function renderHomeWeekly(ctx: WeeklyContext, lang: Lang): string {
  if (!ctx.latest) return "";
  const diesel = ranked(ctx.latest, "diesel");
  if (diesel.length < 2) return "";
  const avg = sameCoverageAverage([ctx.latest], "diesel");
  const base = baselineWeek(ctx, 30);
  const trend = base ? sameCoverageAverage([ctx.latest, base], "diesel") : null;
  const cheapest = diesel[0];
  const dearest = diesel.at(-1)!;
  const date = longDate(ctx.latest.as_of, lang);
  const moved = trend ? percent(((trend.values[0] - trend.values[1]) / trend.values[1]) * 100, lang) : "";
  const place = (country: string) => esc(countryLabel(country, lang));
  if (lang === "sq") {
    const move = trend ? ` Krahasuar me javën e ${longDate(base!.as_of, lang)}, mesatarja e ${trend.markets} shteteve me të dhëna në të dyja javët lëvizi ${moved}.` : "";
    return `
        <section class="contentSection">
          <h2 class="contentHeading">Referenca javore e BE-së</h2>
          <p class="contentBody">Në javën e ${date}, nafta në BE shkonte nga ${litrePrice(cheapest.price, lang)} në ${place(cheapest.country)} deri në ${litrePrice(dearest.price, lang)} në ${place(dearest.country)}; mesatarja e ${avg!.markets} shteteve ishte ${litrePrice(avg!.values[0], lang)} për litër.${move} Buletini nuk përfshin Shqipërinë dhe Kosovën; njoftimet për to shfaqen veçmas.</p>
        </section>`;
  }
  const move = trend ? ` Against the week of ${longDate(base!.as_of, lang)}, the average of the ${trend.markets} member states reported in both weeks moved ${moved}.` : "";
  return `
        <section class="contentSection">
          <h2 class="contentHeading">EU weekly reference</h2>
          <p class="contentBody">In the Commission's week of ${date}, EU-27 diesel ranged from ${litrePrice(cheapest.price, lang)} in ${place(cheapest.country)} to ${litrePrice(dearest.price, lang)} in ${place(dearest.country)}; the ${avg!.markets}-country average was ${litrePrice(avg!.values[0], lang)} per litre.${move} The bulletin does not cover Albania or Kosovo; notices for them are shown separately.</p>
        </section>`;
}

/** The /market-report article. */
export function renderWeeklyReport(ctx: WeeklyContext, slugByCountry: Map<string, string>, lang: Lang = "en"): string {
  if (!ctx.latest) return "";
  const sq = lang === "sq";
  const names = sq ? FUEL_SQ : FUEL_EN;
  const link = (country: string) => slugByCountry.has(country) ? `<a href="/fuel-prices/${slugByCountry.get(country)}">${esc(countryLabel(country, lang))}</a>` : esc(countryLabel(country, lang));
  const start = longDate(ctx.weeks.at(-1)!.as_of, lang);
  const end = longDate(ctx.latest.as_of, lang);
  const prev = baselineWeek(ctx, 7);
  const spans: [Week | null, string][] = [[prev, sq ? "java e kaluar" : "previous week"], [baselineWeek(ctx, 30), sq ? "30 ditë" : "30 days"], [baselineWeek(ctx, 90), sq ? "90 ditë" : "90 days"]];
  const fuelBlocks = (["diesel", "gasoline95"] as FuelType[]).map((fuel) => {
    const list = ranked(ctx.latest!, fuel);
    if (!list.length) return "";
    const avg = sameCoverageAverage([ctx.latest!], fuel)!;
    const comparisons = spans.map(([base, name]) => {
      if (!base) return `<li>${name}: ${sq ? "ende nuk ka javë të mjaftueshme" : "not enough accepted weeks"}.</li>`;
      const pair = sameCoverageAverage([ctx.latest!, base], fuel);
      if (!pair) return "";
      const moved = percent(((pair.values[0] - pair.values[1]) / pair.values[1]) * 100, lang);
      return sq
        ? `<li>Krahasuar me javën e ${longDate(base.as_of, lang)} (${name}): ${moved} në ${pair.markets} shtetet e raportuara në të dyja javët.</li>`
        : `<li>Against the week of ${longDate(base.as_of, lang)} (${name}): ${moved} across the ${pair.markets} member states reported in both weeks.</li>`;
    }).join("");
    const movers = prev ? list.flatMap(({ country, price }) => {
      const before = prev.countries[codeOf(country)!]?.[fuel];
      return typeof before === "number" ? [{ country, delta: price - before }] : [];
    }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.country.localeCompare(b.country)).slice(0, 3) : [];
    const prices = (rows: typeof list) => rows.map((r) => `${link(r.country)} ${litrePrice(r.price, lang)}`).join(", ");
    const cents = (delta: number) => `${delta > 0 ? "+" : delta < 0 ? "−" : ""}${formatNumber(Math.abs(delta * 100), lang, { min: 1, max: 1 })} ${sq ? "cent" : "cents"}`;
    return `
        <section class="contentSection" id="market-${fuel === "diesel" ? "diesel" : "petrol"}">
          <h2 class="contentHeading">${names[fuel]}: ${sq ? "mesatarja e BE-27" : "EU-27 average"} ${litrePrice(avg.values[0], lang)} ${sq ? "për litër" : "per litre"}</h2>
          <p class="contentBody">${sq
            ? `Më lirë: ${prices(list.slice(0, 3))}. Më shtrenjtë: ${prices(list.slice(-3).reverse())}. Këtë javë raportuan ${list.length} shtete.`
            : `Lowest: ${prices(list.slice(0, 3))}. Highest: ${prices(list.slice(-3).reverse())}. ${list.length} member states reported ${names[fuel].toLowerCase()} this week.`}</p>
          <ul class="contentList">${comparisons}</ul>
          ${movers.length ? `<p class="contentBody">${sq ? "Lëvizjet më të mëdha që nga java e" : "Largest moves since the week of"} ${longDate(prev!.as_of, lang)}: ${movers.map((m) => `${link(m.country)} ${cents(m.delta)}`).join(", ")}.</p>` : ""}
        </section>`;
  }).join("");
  return `
      <article class="contentPage marketReportArticle">
        <h1 class="contentPageTitle">${sq ? `Raporti i tregut të BE-27, java e ${end}` : `EU-27 Fuel Market Report — week of ${end}`}</h1>
        <p class="contentBody">${sq
          ? `Raport javor nga ${ctx.weeks.length} buletine të Komisionit Evropian (nga java e ${start} deri në javën e ${end}). Shifrat janë çmime kombëtare me taksa që çdo shtet raporton për të hënën e javës, në euro për litër. Mesataret dhe ndryshimet përdorin vetëm shtetet e raportuara në çdo javë të krahasuar. Buletini nuk mbulon Shqipërinë, Kosovën dhe tregjet e tjera jashtë BE-së, ndaj ato nuk renditen.`
          : `A weekly briefing from ${ctx.weeks.length} European Commission Weekly Oil Bulletin readings (weeks of ${start} to ${end}). Figures are national consumer prices including taxes reported by each member state for the Monday of the week, in EUR per litre. Averages and changes use only member states reported in every week compared. Albania, Kosovo and other non-EU markets are not covered by the bulletin and are not ranked.`}</p>${fuelBlocks}
        <p class="contentBodyMuted">${sq ? "Burimi" : "Source"}: ${cite}. ${sq ? "Referencat javore kombëtare nuk janë çmimi i një pompe të caktuar." : "Weekly national references are not pump prices at a particular station."}</p>
      </article>`;
}
