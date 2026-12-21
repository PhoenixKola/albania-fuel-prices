import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import { getArticle, INSIGHTS_INDEX } from "../config/articles";
import type { Lang } from "../models/i18n";
import { formatDate } from "../utils/localeFormat";

export default function InsightArticlePage({ lang }: { lang: Lang }) {
  const { articleSlug } = useParams<{ articleSlug: string }>();
  const article = articleSlug ? getArticle(articleSlug) : undefined;
  const sq = lang === "sq";
  const long = { month: "long" } as const;

  useEffect(() => { window.scrollTo(0, 0); }, [articleSlug]);

  if (!article) {
    return (
      <article className="contentPage">
        <h1 className="contentPageTitle">{sq ? "Udhëzuesi nuk u gjet" : "Guide not found"}</h1>
        <p className="contentBody">
          {sq ? "Ky udhëzues nuk ekziston." : "This guide does not exist."}{" "}
          <Link to="/insights" className="inlineLink">{sq ? "Shiko të gjithë udhëzuesit" : "See all guides"}</Link>
        </p>
      </article>
    );
  }

  return (
    <article className="contentPage">
      <h1 className="contentPageTitle">{article.text[lang].title}</h1>
      <p className="contentBodyMuted">
        {sq ? "Nga ekipi i Karburanti Sot · Publikuar më" : "By the Karburanti Sot team · Published"} {formatDate(article.datePublished, lang, long)}
        {article.dateModified ? ` · ${sq ? "Përditësuar më" : "Updated"} ${formatDate(article.dateModified, lang, long)}` : ""}
        {" "}· {INSIGHTS_INDEX[lang].minutes(article.readMinutes)}
      </p>
      <div dangerouslySetInnerHTML={{ __html: article.text[lang].html }} />
      <AdsterraNativeAd location="insight-after-article" />
      <section className="contentSection">
        <h2 className="contentHeading">{INSIGHTS_INDEX[lang].more}</h2>
        <ul className="contentList">
          <li><Link to="/insights" className="inlineLink">{sq ? "Të gjithë udhëzuesit" : "All guides"}</Link></li>
          <li><Link to="/fuel-prices/albania" className="inlineLink">{sq ? "Çmimet në Shqipëri" : "Albania fuel prices"}</Link></li>
          <li><Link to="/rankings" className="inlineLink">{sq ? "Renditja e BE-së" : "EU fuel price rankings"}</Link></li>
        </ul>
      </section>
    </article>
  );
}
