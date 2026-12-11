/**
 * Build-time analysis of the European Commission Weekly Oil Bulletin series
 * (data/v2/eu-weekly.json). Every comparison names its baseline Monday and
 * uses only member states reported in both weeks; nothing is interpolated
 * into daily points and no other source is joined to the series.
 */
import { acceptedWeeks, EU27_NAMES, EU_REFERENCE_SOURCE, EU_REFERENCE_URL, type EuWeeklyFile } from "../src/models/webReference";
import type { FuelType } from "../src/models/fuel";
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
const SQ_MONTHS = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
const sqDate = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${SQ_MONTHS[m - 1]} ${y}`; };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const eur3 = (v: number) => `€${v.toFixed(3)}`;
const eur3sq = (v: number) => `€${v.toFixed(3).replace(".", ",")}`;
const signed = (v: number, digits = 1) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v).toFixed(digits)}`;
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
export function renderCountryWeekly(ctx: WeeklyContext, country: { dataCountryName: string; label: string }): string {
  const code = codeOf(country.dataCountryName);
  if (!ctx.ok || !code || !ctx.latest?.countries[code]) return "";
  const label = esc(country.label);
  const fuels = (["diesel", "gasoline95", "lpg"] as FuelType[]).filter((f) => typeof ctx.latest!.countries[code][f] === "number");
  const rows = fuels.map((fuel) => {
    const series = points(ctx, code, fuel);
    const values = series.map((p) => p.value);
    const d30 = change(ctx, code, fuel, 30);
    const d90 = change(ctx, code, fuel, 90);
    return `
            <tr>
              <th scope="row">${FUEL_EN[fuel]}</th>
              <td>${eur3(values.at(-1)!)}</td>
              <td>${eur3(Math.min(...values))}</td>
              <td>${eur3(Math.max(...values))}</td>
              <td>${d30 ? `${signed(d30.pct)}% <small>since ${formatDate(d30.since)}</small>` : "—"}</td>
              <td>${d90 ? `${signed(d90.pct)}% <small>since ${formatDate(d90.since)}</small>` : "—"}</td>
              <td>${renderSparkline(series)}</td>
            </tr>`;
  }).join("");
  const headline = fuels[0];
  const chart = renderLineChart({ points: points(ctx, code, headline), title: `${country.label} ${FUEL_EN[headline].toLowerCase()} weekly reference, ${ctx.startLabel} to ${ctx.endLabel}` });
  const d90 = baselineWeek(ctx, 90);
  return `
        <section class="contentSection">
          <h2 class="contentHeading">${label} weekly fuel reference history</h2>
          <p class="contentBody">${ctx.weeks.length} weekly Commission readings for ${label}, from the week of ${ctx.startLabel} to the week of ${ctx.endLabel}. Each figure is the national consumer price including taxes that ${label} reported for that Monday.${d90 ? "" : " The accepted series is too short for a 90-day comparison."}</p>
          ${chart}
          <div class="tableScroll">
          <table class="contentTable">
            <caption class="tableCaption">${label} weekly references, ${ctx.startLabel} – ${ctx.endLabel}. EUR per litre.</caption>
            <thead>
              <tr>
                <th scope="col">Fuel</th>
                <th scope="col">Week of ${ctx.endLabel}</th>
                <th scope="col">Series low</th>
                <th scope="col">Series high</th>
                <th scope="col">30-day</th>
                <th scope="col">90-day</th>
                <th scope="col">Trend</th>
              </tr>
            </thead>
            <tbody>${rows}
            </tbody>
          </table>
          </div>
          <p class="contentBodyMuted">Source: ${cite}. Weekly values are not daily prices and are not station prices; earlier aggregator readings are not joined to this series. See <a href="/methodology">the methodology</a>.</p>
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
  if (lang === "sq") {
    const date = sqDate(ctx.latest.as_of);
    const move = trend ? ` Krahasuar me javën e ${sqDate(base!.as_of)}, mesatarja e ${trend.markets} shteteve me të dhëna në të dyja javët lëvizi ${signed(((trend.values[0] - trend.values[1]) / trend.values[1]) * 100).replace(".", ",")}%.` : "";
    return `
        <section class="contentSection">
          <h2 class="contentHeading">Referenca javore e BE-së</h2>
          <p class="contentBody">Në javën e ${date}, nafta në BE-27 shkonte nga ${eur3sq(cheapest.price)} në ${esc(cheapest.country)} deri në ${eur3sq(dearest.price)} në ${esc(dearest.country)}; mesatarja e ${avg!.markets} shteteve ishte ${eur3sq(avg!.values[0])} për litër.${move} Buletini nuk përfshin Shqipërinë dhe Kosovën; vendimet e tyre zyrtare shfaqen veçmas.</p>
        </section>`;
  }
  const move = trend ? ` Against the week of ${formatDate(base!.as_of)}, the average of the ${trend.markets} member states reported in both weeks moved ${signed(((trend.values[0] - trend.values[1]) / trend.values[1]) * 100)}%.` : "";
  return `
        <section class="contentSection">
          <h2 class="contentHeading">EU weekly reference</h2>
          <p class="contentBody">In the Commission's week of ${formatDate(ctx.latest.as_of)}, EU-27 diesel ranged from ${eur3(cheapest.price)} in ${esc(cheapest.country)} to ${eur3(dearest.price)} in ${esc(dearest.country)}; the ${avg!.markets}-country average was ${eur3(avg!.values[0])} per litre.${move} The bulletin does not cover Albania or Kosovo; their official decisions are shown separately.</p>
        </section>`;
}

/** The /market-report article. */
export function renderWeeklyReport(ctx: WeeklyContext, slugByCountry: Map<string, string>): string {
  if (!ctx.latest) return "";
  const link = (country: string) => slugByCountry.has(country) ? `<a href="/fuel-prices/${slugByCountry.get(country)}">${esc(country)}</a>` : esc(country);
  const prev = baselineWeek(ctx, 7);
  const b30 = baselineWeek(ctx, 30);
  const b90 = baselineWeek(ctx, 90);
  const fuelBlocks = (["diesel", "gasoline95"] as FuelType[]).map((fuel) => {
    const list = ranked(ctx.latest!, fuel);
    if (!list.length) return "";
    const avg = sameCoverageAverage([ctx.latest!], fuel)!;
    const comparisons = [[prev, "previous week"], [b30, "30 days"], [b90, "90 days"]].map(([base, name]) => {
      if (!base) return `<li>${name}: not enough accepted weeks.</li>`;
      const pair = sameCoverageAverage([ctx.latest!, base as Week], fuel);
      return pair ? `<li>Against the week of ${formatDate((base as Week).as_of)} (${name}): ${signed(((pair.values[0] - pair.values[1]) / pair.values[1]) * 100)}% across the ${pair.markets} member states reported in both weeks.</li>` : "";
    }).join("");
    const movers = prev ? list.flatMap(({ country, price }) => {
      const before = prev.countries[codeOf(country)!]?.[fuel];
      return typeof before === "number" ? [{ country, delta: price - before }] : [];
    }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.country.localeCompare(b.country)).slice(0, 3) : [];
    return `
        <section class="contentSection" id="market-${fuel === "diesel" ? "diesel" : "petrol"}">
          <h2 class="contentHeading">${FUEL_EN[fuel]}: EU-27 average ${eur3(avg.values[0])} per litre</h2>
          <p class="contentBody">Lowest: ${list.slice(0, 3).map((r) => `${link(r.country)} ${eur3(r.price)}`).join(", ")}. Highest: ${list.slice(-3).reverse().map((r) => `${link(r.country)} ${eur3(r.price)}`).join(", ")}. ${list.length} member states reported ${FUEL_EN[fuel].toLowerCase()} this week.</p>
          <ul class="contentList">${comparisons}</ul>
          ${movers.length ? `<p class="contentBody">Largest moves since the week of ${formatDate(prev!.as_of)}: ${movers.map((m) => `${link(m.country)} ${signed(m.delta * 100, 1)} cents`).join(", ")}.</p>` : ""}
        </section>`;
  }).join("");
  return `
      <article class="contentPage marketReportArticle">
        <h1 class="contentPageTitle">EU-27 Fuel Market Report — week of ${ctx.endLabel}</h1>
        <p class="contentBody">A weekly briefing from ${ctx.weeks.length} European Commission Weekly Oil Bulletin readings (weeks of ${ctx.startLabel} to ${ctx.endLabel}). Figures are national consumer prices including taxes reported by each member state for the Monday of the week, in EUR per litre. Averages and changes use only member states reported in every week compared. Albania, Kosovo and other non-EU markets are not covered by the bulletin and are not ranked.</p>${fuelBlocks}
        <p class="contentBodyMuted">Source: ${cite}. Weekly national references are not pump prices at a particular station.</p>
      </article>`;
}
