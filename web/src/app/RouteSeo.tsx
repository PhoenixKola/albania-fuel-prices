import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import Seo from "../components/meta/Seo";
import { getCountryEditorial } from "../config/countryContent";
import { countryMetaDescription } from "../config/countryMetaDescription";
import { getRouteConfig } from "../config/routes";
import { isCountryIndexable } from "../generated/indexableCountries";
import { getArticle } from "../config/articles";
import type { LatestEurope } from "../models/fuel";
import { normalizeCanonicalPath } from "../utils/canonical";
import { getRoadRoute } from "../data/roadRoutes";
import { roadRouteDescription, roadRouteDescriptionSq, roadRouteTitle, roadRouteTitleSq } from "../utils/roadSeo";
import { SQ_COUNTRY_PREFIX, SQ_ROADS_PATH } from "../config/sqPaths";
import { euCountryBySqSlug, sqCountryDescription, sqCountryTitle } from "../config/euCountries";
import { SQ_ALBANIA_PATH, EN_ALBANIA_PATH, sqAlbaniaSchema } from "../config/localizedAlbania";
import { WEB_REFERENCE } from "../config/webReference";
import { countryPageContent } from "../config/countryPageContent";
import { FRANCE_TOOL_DESCRIPTION, FRANCE_TOOL_PATH, FRANCE_TOOL_TITLE } from "../config/franceTool";

export default function RouteSeo({ data }: { data: LatestEurope | null }) {
  const { pathname } = useLocation();
  const canonicalPath = normalizeCanonicalPath(pathname);
  const pairedSchema = useMemo(() => {
    const reading = data ?? WEB_REFERENCE;
    if (canonicalPath === SQ_ALBANIA_PATH) return sqAlbaniaSchema(reading);
    if (canonicalPath === EN_ALBANIA_PATH) {
      const editorial = getCountryEditorial("albania")!;
      const copy = countryPageContent(editorial, reading, "en");
      return { "@context": "https://schema.org", "@type": "WebPage", inLanguage: "en", url: `https://karburantisot.com${EN_ALBANIA_PATH}`, name: editorial.metaTitle, mainEntity: { "@type": "FAQPage", mainEntity: copy.faqs.map(f => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) } };
    }
    return undefined;
  }, [canonicalPath, data]);

  const meta = useMemo(() => {
    const configured = getRouteConfig(canonicalPath);
    if (configured) return { title: configured.title, description: configured.description, path: canonicalPath, noindex: configured.noindex };
    if (canonicalPath === FRANCE_TOOL_PATH) return { title: FRANCE_TOOL_TITLE, description: FRANCE_TOOL_DESCRIPTION, path: canonicalPath };
    if (canonicalPath.startsWith("/road-status/")) {
      const route = getRoadRoute(canonicalPath.replace("/road-status/", ""));
      if (route) return { title: roadRouteTitle(route), description: roadRouteDescription(route), path: canonicalPath, noindex: !route.indexable };
    }
    if (canonicalPath.startsWith(`${SQ_ROADS_PATH}/`)) {
      const route = getRoadRoute(canonicalPath.slice(SQ_ROADS_PATH.length + 1));
      if (route) return { title: roadRouteTitleSq(route), description: roadRouteDescriptionSq(route), path: canonicalPath, noindex: !route.indexable };
    }
    if (canonicalPath.startsWith(SQ_COUNTRY_PREFIX)) {
      const country = euCountryBySqSlug(canonicalPath.slice(SQ_COUNTRY_PREFIX.length));
      if (country) return { title: sqCountryTitle(country), description: sqCountryDescription(country), path: canonicalPath, noindex: !isCountryIndexable(country.slug) };
    }
    if (canonicalPath.startsWith("/insights/")) {
      const slug = canonicalPath.replace("/insights/", "");
      const article = getArticle(slug);

      if (article) {
        return {
          title: `${article.seoTitle ?? article.text.en.title} | Karburanti Sot`,
          description: article.text.en.description,
          path: canonicalPath,
        };
      }
    }

    if (canonicalPath.startsWith("/fuel-prices/")) {
      const slug = canonicalPath.replace("/fuel-prices/", "");
      const editorial = getCountryEditorial(slug);

      if (editorial) {
        return {
          title: editorial.metaTitle,
          description: countryMetaDescription(editorial.metaDescription, editorial.dataCountryName, data),
          path: canonicalPath,
          noindex: !isCountryIndexable(slug),
        };
      }
    }

    return {
      title: "Page Not Found | Karburanti Sot",
      description:
        "The requested page could not be found. Explore Albania and Europe fuel price tools, methodology, and comparison guides from the homepage.",
      path: "/404",
      noindex: true,
    };
  }, [canonicalPath, data]);

  return (
    <Seo
      title={meta.title}
      description={meta.description}
      path={meta.path}
      noindex={meta.noindex}
      jsonLd={pairedSchema}
    />
  );
}
