import { useEffect } from "react";
import { Link } from "react-router-dom";
import type { TDict } from "../locales";
import { EUROPE_SOURCE } from "../config/europeSource";
import { methodologyExplainers } from "../config/explainers";
import ExplainerSections from "../components/content/ExplainerSections";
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
          {EUROPE_SOURCE.url ? <a href={EUROPE_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inlineLink">{new URL(EUROPE_SOURCE.url).hostname.replace(/^www\./, "")} ↗︎</a> : null}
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

      <ExplainerSections sections={methodologyExplainers(lang)} />
      <p className="contentBody"><Link to="/road-trip-fuel-guide" className="inlineLink">{t.roadTripTitle}</Link></p>

      <AdsterraBannerAd location="methodology-after-analysis" />
    </article>
  );
}
