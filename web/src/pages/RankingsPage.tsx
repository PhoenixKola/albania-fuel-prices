import { RANKINGS_EXPLAINERS } from "../config/explainers";
import ExplainerSections from "../components/content/ExplainerSections";
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Lang } from "../models/i18n";
import type { TDict } from "../locales";
import type { LatestEurope, FuelType } from "../models/fuel";
import type { Currency } from "../models/currency";
import type { FxRates } from "../utils/currency";
import type { Trends } from "../models/trends";
import RankingCard from "../components/fuel/RankingCard";
import { useNearViewport } from "../hooks/useNearViewport";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";

const EuropeChoroplethMap = lazy(() => import("../components/fuel/EuropeChoroplethMap"));

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  fuelType: FuelType;
  setFuelType: (v: FuelType) => void;
  currency: Currency;
  fxRates: FxRates | null;
  trends: Trends | null;
  country: string;
  onOpen: (country: string) => void;
};

export default function RankingsPage({
  t,
  lang,
  data,
  fuelType,
  setFuelType,
  currency,
  fxRates,
  trends,
  country,
  onOpen,
}: Props) {
  const navigate = useNavigate();
  const [mapElement, setMapElement] = useState<HTMLDivElement | null>(null);
  const mapNear = useNearViewport(mapElement, "250px");

  const openCountry = (c: string) => {
    onOpen(c);
    navigate("/");
  };

  return (
    <>
      <RankingCard
        t={t}
        lang={lang}
        data={data}
        fuelType={fuelType}
        setFuelType={setFuelType}
        currency={currency}
        fxRates={fxRates}
        trends={trends}
        currentCountry={country}
        onOpen={openCountry}
      />

      <div ref={setMapElement} className="deferredMap">
        {mapNear ? <Suspense fallback={null}><EuropeChoroplethMap t={t} lang={lang} data={data} fuelType={fuelType} currentCountry={country} onOpen={openCountry} /></Suspense> : null}
      </div>
      <AdsterraNativeAd location="rankings-after-map" />

      <article className="contentPage">
        <section className="contentSection">
          <h2 className="contentHeading">{t.rankingsEditorialTitle}</h2>
          <p className="contentBody">{t.rankingsEditorialP1}</p>
          <p className="contentBody">{t.rankingsEditorialP2}</p>
          <p className="contentBody">{t.rankingsEditorialP3}</p>
          <p className="contentBody">{t.rankingsEditorialP4}</p>
        </section>

        <ExplainerSections sections={RANKINGS_EXPLAINERS[lang].sections} />

        <section className="contentSection">
          <h2 className="contentHeading">{RANKINGS_EXPLAINERS[lang].related}</h2>
          <ul className="contentList">
            {RANKINGS_EXPLAINERS[lang].links.map(([to, label, note]) => <li key={to}><Link className="inlineLink" to={to}>{label}</Link>: {note}</li>)}
          </ul>
        </section>
      </article>
    </>
  );
}
