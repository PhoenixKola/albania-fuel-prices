import { useEffect } from "react";
import { Link } from "react-router-dom";
import type { TDict } from "../locales";
import type { Lang } from "../models/i18n";
import { SQ_ALBANIA_PATH } from "../config/localizedAlbania";
import { countryLabel } from "../utils/countryLabel";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import AdsterraBannerAd from "../components/ads/AdsterraBannerAd";

type Props = { t: TDict; lang: Lang };

const LINKED_COUNTRIES = ["Albania", "Kosovo", "Greece", "Italy", "Croatia", "Portugal"];

export default function EuropeFuelComparisonPage({ t, lang }: Props) {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  const sq = lang === "sq";
  return (
    <article className="contentPage">
      <h1 className="contentPageTitle">{t.europeCompTitle}</h1>
      <p className="contentBody">{t.europeCompIntro}</p>

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompWhyTitle}</h2>
        <p className="contentBody">{t.europeCompWhyP1}</p>
        <p className="contentBody">{t.europeCompWhyP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompRegionsTitle}</h2>
        <p className="contentBody">{t.europeCompRegionsP1}</p>
        <p className="contentBody">{t.europeCompRegionsP2}</p>
        <p className="contentBody">{t.europeCompRegionsP3}</p>
        <p className="contentBody">{t.europeCompRegionsP4}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompDieselVsPetrolTitle}</h2>
        <p className="contentBody">{t.europeCompDieselVsPetrolP1}</p>
        <p className="contentBody">{t.europeCompDieselVsPetrolP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompLpgTitle}</h2>
        <p className="contentBody">{t.europeCompLpgP1}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompBorderTitle}</h2>
        <p className="contentBody">{t.europeCompBorderP1}</p>
        <p className="contentBody">{t.europeCompBorderP2}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompExchangeTitle}</h2>
        <p className="contentBody">{t.europeCompExchangeP1}</p>
      </section>

      <AdsterraNativeAd location="europe-guide-after-primary-content" />

      <section className="contentSection">
        <h2 className="contentHeading">{t.europeCompSummaryTitle}</h2>
        <p className="contentBody">{t.europeCompSummaryP1}</p>
        <p className="contentBody">
          <Link to="/how-fuel-prices-work" className="inlineLink">{t.navHowPricesWork}</Link>
          {" · "}
          <Link to="/rankings" className="inlineLink">{t.navRankings}</Link>
          {" · "}
          <Link to="/road-trip-fuel-guide" className="inlineLink">{t.navRoadTripGuide}</Link>
        </p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Shqipëria përballë vendeve të tjera" : "Albania next to other countries"}</h2>
        <p className="contentBody">{sq
          ? "Buletini javor i BE-së mbulon vetëm shtetet anëtare. Shqipëria dhe Kosova kanë njoftime të veçanta me datën e tyre, prandaj nuk i vendosim në të njëjtën renditje me Greqinë, Italinë ose Kroacinë."
          : "The EU weekly bulletin covers member states only. Albania and Kosovo have separate notices with their own dates, so we do not place them in the same ranking as Greece, Italy or Croatia."}</p>
        <p className="contentBody">{sq
          ? "Për një rrugë që kalon kufirin, krahaso të njëjtin karburant dhe shiko datën e çdo çmimi."
          : "For a trip across a border, compare the same fuel and look at the date of each price."}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Çmimi më i ulët nuk është gjithmonë udhëtimi më i lirë" : "The lowest price is not always the cheapest trip"}</h2>
        <p className="contentBody">{sq
          ? "Një mesatare më e ulët nuk e bën vetvetiu më të lirë të gjithë udhëtimin. Devijimi deri në kufi, pagesat e rrugës, trafiku dhe kursi i këmbimit mund ta hanë një pjesë të kursimit."
          : "A lower country average does not make the whole trip cheaper by itself. The detour to the border, tolls, traffic and the exchange rate can use up part of the saving."}</p>
        <p className="contentBody">{sq ? "Çmimet sipas vendit: " : "Prices by country: "}
          {LINKED_COUNTRIES.map((country, index) => <span key={country}>{index ? " · " : ""}<Link className="inlineLink"
            to={sq && country === "Albania" ? SQ_ALBANIA_PATH : `/fuel-prices/${country.toLowerCase()}`}>{countryLabel(country, lang)}</Link></span>)}
        </p>
      </section>

      <AdsterraBannerAd location="europe-guide-after-practical-examples" />
    </article>
  );
}
