import { useEffect } from "react";
import { Link } from "react-router-dom";
import type { TDict } from "../locales";
import type { Lang } from "../models/i18n";
import { SQ_ALBANIA_PATH } from "../config/localizedAlbania";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import AdsterraBannerAd from "../components/ads/AdsterraBannerAd";

type Props = { t: TDict; lang: Lang };

export default function HowFuelPricesWorkPage({ t, lang }: Props) {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  const sq = lang === "sq";
  return (
    <article className="contentPage">
      <h1 className="contentPageTitle">{t.howPricesTitle}</h1>
      <p className="contentBody">{t.howPricesIntro}</p>

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesCrudeTitle}</h2>
        <p className="contentBody">{t.howPricesCrudeP1}</p>
        <p className="contentBody">{t.howPricesCrudeP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesRefiningTitle}</h2>
        <p className="contentBody">{t.howPricesRefiningP1}</p>
        <p className="contentBody">{t.howPricesRefiningP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesDistributionTitle}</h2>
        <p className="contentBody">{t.howPricesDistributionP1}</p>
        <p className="contentBody">{t.howPricesDistributionP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesTaxTitle}</h2>
        <p className="contentBody">{t.howPricesTaxP1}</p>
        <p className="contentBody">{t.howPricesTaxP2}</p>
        <p className="contentBody">{t.howPricesTaxP3}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesRetailTitle}</h2>
        <p className="contentBody">{t.howPricesRetailP1}</p>
        <p className="contentBody">{t.howPricesRetailP2}</p>
      </section>

      <AdsterraNativeAd location="fuel-prices-guide-after-primary-content" />

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesSeasonalTitle}</h2>
        <p className="contentBody">{t.howPricesSeasonalP1}</p>
        <p className="contentBody">{t.howPricesSeasonalP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.howPricesSummaryTitle}</h2>
        <p className="contentBody">{t.howPricesSummaryP1}</p>
        <p className="contentBody">
          <Link to="/methodology" className="inlineLink">{t.navMethodology}</Link>
          {" · "}
          <Link to="/europe-fuel-comparison" className="inlineLink">{t.navEuropeComparison}</Link>
          {" · "}
          <Link to="/road-trip-fuel-guide" className="inlineLink">{t.navRoadTripGuide}</Link>
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Shqipëria dhe fqinjët" : "Albania and its neighbours"}</h2>
        <p className="contentBody">{sq
          ? "E njëjta lëvizje e naftës bruto jep çmime të ndryshme në pompë. Shqipëria, Kosova, Mali i Zi, Maqedonia e Veriut dhe Greqia shpesh lëvizin në të njëjtin drejtim, por me shpejtësi të ndryshme, sepse taksat, transporti dhe varësia nga importi nuk janë njësoj."
          : "The same move in crude oil gives different pump prices. Albania, Kosovo, Montenegro, North Macedonia and Greece often move in the same direction but at different speeds, because taxes, transport routes and import dependence differ."}</p>
        <p className="contentBody">{sq ? "Për të planifikuar një rrugë, krahaso tregjet drejtpërdrejt: " : "To plan a route, compare the markets directly: "}
          <Link to="/europe-fuel-comparison" className="inlineLink">{t.navEuropeComparison}</Link>
          {" · "}<Link to={sq ? SQ_ALBANIA_PATH : "/fuel-prices/albania"} className="inlineLink">{sq ? "Shqipëri" : "Albania"}</Link>
          {" · "}<Link to="/fuel-prices/greece" className="inlineLink">{sq ? "Greqi" : "Greece"}</Link>
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Çfarë do të thotë kjo për shoferët" : "What this means for drivers"}</h2>
        <p className="contentBody">{sq
          ? "Përdori çmimet e vendeve për të llogaritur buxhetin, jo si çmim të garantuar në pikë. Nëse nisesh nga Tirana për në Prishtinë, Ohër ose Podgoricë, llogarit fillimisht koston dhe pastaj kontrollo çmimin lokal para nisjes."
          : "Use country prices to work out a budget, not as a guaranteed station price. For a trip from Tirana to Pristina, Ohrid or Podgorica, estimate the cost first, then check the local price before you leave."}</p>
      </section>

      <AdsterraBannerAd location="fuel-prices-guide-after-drivers" />
    </article>
  );
}
