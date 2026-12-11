import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
        {mapNear ? <Suspense fallback={null}><EuropeChoroplethMap data={data} fuelType={fuelType} currentCountry={country} onOpen={openCountry} /></Suspense> : null}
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

        <section className="contentSection">
          <h2 className="contentHeading">How rankings are calculated</h2>
          <p className="contentBody">
            Rankings use tax-inclusive national reference prices from the same European Commission bulletin week, in EUR per litre. Only covered EU member states with a reading for the selected fuel are ranked.
          </p>
          <p className="contentBody">
            The ranking algorithm is straightforward: lower EUR/L price = higher rank (cheaper). Countries with missing or unavailable data for a specific fuel type are excluded from that ranking. This means the number of ranked countries may differ between petrol, diesel, and LPG views.
          </p>
        </section>

        <section className="contentSection">
          <h2 className="contentHeading">Why rankings change over time</h2>
          <p className="contentBody">
            Fuel price rankings are not static. They shift due to several factors: changes in international crude oil prices affect all countries but at different speeds depending on local supply chains; government interventions (subsidy introductions, excise adjustments, price caps) can move a country up or down rapidly; exchange-rate movements change the EUR-equivalent price for non-eurozone countries even when local prices are unchanged; and seasonal demand patterns create temporary shifts.
          </p>
          <p className="contentBody">
            Albania and Kosovo are outside the bulletin. Their dated retail ceiling notices are shown on their market pages and stay outside the rankings.
          </p>
        </section>

        <section className="contentSection">
          <h2 className="contentHeading">How tax, FX, and source timing affect what you see</h2>
          <p className="contentBody">
            Taxes are included in the weekly figures. A ranking difference alone cannot establish how much came from taxes, distribution or the wholesale price.
          </p>
          <p className="contentBody">
            The Commission reports prices in euros, including for EU members with another currency. The site does not substitute prices from a different national series.
          </p>
          <p className="contentBody">
            Use the displayed bulletin observation date to judge freshness. Missing markets are left out of that fuel’s ranking.
          </p>
        </section>

        <section className="contentSection">
          <h2 className="contentHeading">Related tools and guides</h2>
          <ul className="contentList">
            <li><Link className="inlineLink" to="/compare">Compare specific countries</Link> — build a watchlist for targeted comparisons</li>
            <li><Link className="inlineLink" to="/europe-fuel-comparison">Europe fuel comparison guide</Link> — understand regional patterns</li>
            <li><Link className="inlineLink" to="/how-fuel-prices-work">How fuel prices work</Link> — crude oil to pump price chain</li>
            <li><Link className="inlineLink" to="/methodology">Methodology</Link> — data sources and processing details</li>
          </ul>
        </section>
      </article>
    </>
  );
}
