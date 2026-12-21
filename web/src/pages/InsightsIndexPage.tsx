import { useEffect } from "react";
import { Link } from "react-router-dom";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import { getPublishedArticles, INSIGHTS_INDEX } from "../config/articles";
import type { Lang } from "../models/i18n";
import { formatDate } from "../utils/localeFormat";

export default function InsightsIndexPage({ lang }: { lang: Lang }) {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const copy = INSIGHTS_INDEX[lang];

  return (
    <article className="contentPage">
      <h1 className="contentPageTitle">{copy.title}</h1>
      <p className="contentBody">{copy.intro}</p>

      {getPublishedArticles().map((article) => (
        <section key={article.slug} className="contentSection">
          <h2 className="contentHeading">
            <Link to={`/insights/${article.slug}`} className="inlineLink">{article.text[lang].title}</Link>
          </h2>
          <p className="contentBodyMuted">
            {formatDate(article.dateModified ?? article.datePublished, lang, { month: "long" })} · {copy.minutes(article.readMinutes)}
          </p>
          <p className="contentBody">{article.text[lang].description}</p>
          <Link to={`/insights/${article.slug}`} className="inlineLink" aria-label={`${copy.read}: ${article.text[lang].title}`}>{copy.read} →</Link>
        </section>
      ))}
      <AdsterraNativeAd location="insights-after-articles" />

      <section className="contentSection">
        <h2 className="contentHeading">{copy.more}</h2>
        <ul className="contentList">
          {copy.links.map(([to, label]) => <li key={to}><Link to={to} className="inlineLink">{label}</Link></li>)}
        </ul>
      </section>
    </article>
  );
}
