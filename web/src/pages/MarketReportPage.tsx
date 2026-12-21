import type { Lang } from "../models/i18n";
import type { LatestEurope } from "../models/fuel";
import { editorialCopy } from "../config/editorialCopy";
import { MARKET_REPORT_HTML } from "../generated/marketReport";
import { ANALYSIS_META } from "../generated/analysisMeta";
import { holidayBulletinNote } from "../models/webReference";
import { countryLabel } from "../utils/countryLabel";
import { formatDate } from "../utils/localeFormat";
import { litrePrice } from "../utils/money";
import { isEuropeanCountry } from "../utils/regions";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import RegionalFuelReport from "../components/content/RegionalFuelReport";

/**
 * A market report is read for its numbers, so the headline figures sit above
 * the fold and the prose follows. It uses a horizontal jump strip rather than
 * the dossier contents rail: this is a briefing to scan, not a policy document
 * to navigate section by section.
 */
export default function MarketReportPage({ lang, data }: { lang: Lang; data: LatestEurope | null }) {
  const copy = editorialCopy[lang];
  const report = copy.report;
  const sq = lang === "sq";
  // The standalone static article has its own heading; the hero here replaces it.
  const reportBody = MARKET_REPORT_HTML[lang].replace(/<h1\b[^>]*>.*?<\/h1>/, "");
  const week = formatDate(ANALYSIS_META.endDate, lang, { month: "long" });

  const jumps = [
    { id: "market-diesel", label: sq ? "Nafta" : "Diesel" },
    { id: "market-petrol", label: sq ? "Benzina" : "Petrol" },
  ];

  const markets = data?.countries
    .filter((item) => isEuropeanCountry(item.country) && typeof item.diesel_eur === "number")
    .map((item) => ({ country: item.country, price: item.diesel_eur as number }))
    .sort((a, b) => a.price - b.price) ?? [];
  const cheapest = markets[0];
  const dearest = markets[markets.length - 1];
  const average = markets.length ? markets.reduce((sum, item) => sum + item.price, 0) / markets.length : null;
  const spread = cheapest && dearest ? dearest.price - cheapest.price : null;

  if (!reportBody) {
    return (
      <main className="reportPage">
        <header className="reportHero">
          <p className="reportEyebrow"><i aria-hidden="true" />{report.eyebrow}</p>
          <h1>{report.unavailableTitle}</h1>
          <p className="reportLede">{report.unavailableText}</p>
        </header>
        <RegionalFuelReport lang={lang} />
      </main>
    );
  }

  const figures = [
    { key: "cheap", label: sq ? "Nafta më e lirë" : "Cheapest diesel", value: cheapest ? litrePrice(cheapest.price, lang) : "—", note: cheapest ? countryLabel(cheapest.country, lang) : "—", tone: "good" },
    { key: "avg", label: sq ? "Mesatarja BE-27" : "EU-27 average", value: average == null ? "—" : litrePrice(average, lang), note: `${markets.length || ANALYSIS_META.countriesAnalysed} ${sq ? "tregje" : "markets"}`, tone: "" },
    { key: "dear", label: sq ? "Nafta më e shtrenjtë" : "Dearest diesel", value: dearest ? litrePrice(dearest.price, lang) : "—", note: dearest ? countryLabel(dearest.country, lang) : "—", tone: "bad" },
    { key: "spread", label: sq ? "Diferenca" : "Spread", value: spread == null ? "—" : litrePrice(spread, lang), note: sq ? "për litër" : "per litre", tone: "" },
  ];

  return (
    <main className="reportPage">
      <header className="reportHero">
        <div className="reportHeroTop">
          <p className="reportEyebrow"><i aria-hidden="true" />{report.eyebrow}</p>
          <p className="reportStamp">
            <span className={ANALYSIS_META.stale ? "reportStatus reportStatusStale" : "reportStatus"}>
              <i aria-hidden="true" />{ANALYSIS_META.stale ? report.stale : report.fresh}
            </span>
            <span>{sq ? "Java e" : "Week of"} {week}</span>
          </p>
        </div>
        <h1>{report.title}</h1>
        <p className="reportLede">{report.lede(ANALYSIS_META.weeksObserved)}</p>

        <div className="reportFigures">
          {figures.map((figure) => (
            <div className={`reportFigure${figure.tone ? ` reportFigure-${figure.tone}` : ""}`} key={figure.key}>
              <span>{figure.label}</span>
              <strong>{figure.value}</strong>
              <small>{figure.note}</small>
            </div>
          ))}
        </div>
      </header>

      <nav className="reportJump" aria-label={copy.contents}>
        <a href="#eu-weekly">{sq ? "Buletini i BE-së" : "EU bulletin"}</a>
        {jumps.map((jump) => <a key={jump.id} href={`#${jump.id}`}>{jump.label}</a>)}
      </nav>

      {ANALYSIS_META.stale ? (
        <p className="reportStaleNotice" role="status">
          {sq
            ? `Buletini më i ri i BE-së që kemi është ai i javës së ${week}.`
            : `The newest EU weekly bulletin we have is the week of ${week}.`} {holidayBulletinNote(lang)}
        </p>
      ) : null}

      <div className="reportBody marketReportHtml" dangerouslySetInnerHTML={{ __html: reportBody }} />
      <AdsterraNativeAd location="market-report-after-analysis" />
      <RegionalFuelReport lang={lang} />
    </main>
  );
}
