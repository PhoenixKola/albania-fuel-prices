import { useEffect } from "react";
import { Link } from "react-router-dom";
import type { TDict } from "../locales";
import { EUROPE_SOURCE } from "../config/europeSource";
import { ANALYSIS_META } from "../generated/analysisMeta";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import AdsterraBannerAd from "../components/ads/AdsterraBannerAd";

import SourceStatus from "../components/content/SourceStatus";
import type { Lang } from "../models/i18n";

type Props = { t: TDict; lang: Lang };

export default function MethodologyPage({ t, lang }: Props) {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <article className="contentPage">
      <h1 className="contentPageTitle">{t.methodologyPageTitle}</h1>
      <p className="contentBody">{t.methodologyPageIntro}</p>
      <SourceStatus lang={lang} />

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologySourcesTitle}</h2>
        <p className="contentBody">{t.methodologySourcesP1}</p>
        <p className="contentBody">{t.methodologySourcesP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyNamedSourceTitle}</h2>
        <p className="contentBody">
          {t.methodologyNamedSourceP1(EUROPE_SOURCE.name)}{" "}
          {EUROPE_SOURCE.url ? <a href={EUROPE_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inlineLink">{new URL(EUROPE_SOURCE.url).hostname.replace(/^www\./, "")} ↗</a> : null}
        </p>
        <p className="contentBody">{t.methodologyNamedSourceP2}</p>
        <p className="contentBody">{t.methodologyNamedSourceP3}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyProcessTitle}</h2>
        <p className="contentBody">{t.methodologyProcessP1}</p>
        <p className="contentBody">{t.methodologyProcessP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyFxTitle}</h2>
        <p className="contentBody">{t.methodologyFxP1}</p>
        <p className="contentBody">{t.methodologyFxP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyAccuracyTitle}</h2>
        <p className="contentBody">{t.methodologyAccuracyP1}</p>
        <p className="contentBody">{t.methodologyAccuracyP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyUpdateTitle}</h2>
        <p className="contentBody">{t.methodologyUpdateP1}</p>
      </section>

      <AdsterraNativeAd location="methodology-after-data-process" />

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyEditorialTitle}</h2>
        <p className="contentBody">{t.methodologyEditorialP1}</p>
        <p className="contentBody">{t.methodologyEditorialP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.methodologyOpenTitle}</h2>
        <p className="contentBody">
          {t.methodologyOpenP1}{" "}
          <Link to="/contact" className="inlineLink">{t.navContact}</Link>
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">Data source and update summary</h2>
        <p className="contentBody">
          This website publishes informational country-level fuel prices sourced from public datasets and normalized for comparison use. Update timing depends on upstream publication schedules, so not every country changes at the same frequency.
        </p>
        <p className="contentBody">
          The timestamp shown in the tool indicates when the dataset was refreshed. It should be interpreted as data availability timing, not as a guarantee of real-time pump updates.
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">How we build our historical record</h2>
        <p className="contentBody">
          Charts and changes use the Commission's own weekly series: <strong>{ANALYSIS_META.weeksObserved || 0}
          weeks</strong> from {ANALYSIS_META.startLabel || "—"} to {ANALYSIS_META.endLabel || "—"} across{" "}
          {ANALYSIS_META.countriesAnalysed || 0} member states, backfilled only from the Commission's history
          workbook after it matched the accepted weeks exactly. Each point is a Monday reading, not a daily
          price, and a 30- or 90-day change names the week it compares against. The earlier aggregator
          history is not joined to this series.
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">How the analysis is calculated</h2>
        <p className="contentBody">
          Every derived figure is computed at build time from the accepted Commission weeks, and the
          same values appear in the page source and in the app:
        </p>
        <ul className="contentList">
<li><strong>Weekly reference</strong> — the national consumer price including taxes that each EU member state reported to the European Commission for the Monday of the week, converted from EUR per 1,000 litres to EUR per litre.</li>
          <li><strong>Series low and high</strong> — the lowest and highest weekly values among the accepted Commission weeks shown for that country and fuel.</li>
          <li><strong>30- and 90-day change</strong> — the difference against the newest accepted week at least 30 or 90 days earlier; the table names that baseline week, and shows nothing if the series is too short.</li>
          <li><strong>EU-27 average and ranking</strong> — computed only from member states reported for the same week; comparisons between weeks use only member states reported in both.</li>
        </ul>
        <p className="contentBody">
          Markets outside the bulletin show no national figure rather than an estimate, and country
          pages with neither a licensed reference nor an official decision module are excluded from
          search indexing.
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">Fuel types and limitations</h2>
        <p className="contentBody">
          Petrol (95), diesel, and LPG are shown only when each value exists in the source. Missing fields are not guessed or interpolated. Local station offers, promotions, and micro-regional pricing are outside country-level scope.
        </p>
        <p className="contentBody">
          Before making travel or purchasing decisions, users should verify prices with local stations or official channels. For practical examples, see <Link to="/road-trip-fuel-guide" className="inlineLink">Road trip fuel guide</Link>.
        </p>
      </section>

      <AdsterraBannerAd location="methodology-after-analysis" />


    </article>
  );
}
