/**
 * Dated editorial, shared by the client, prerenderer and sitemap.
 * Historical readings are collection-day observations; the old archive did
 * not consistently verify the upstream publication date.
 */
export type InsightArticle = {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  published: boolean;
  readMinutes: number;
  html: string;
};

const archiveNote = `<p class="contentBodyMuted">For dated notice coverage, see <a href="/fuel-prices/albania">Albania</a> and <a href="/fuel-prices/kosovo">Kosovo</a>. The <a href="/market-report">market report</a> uses the licensed EU Weekly Oil Bulletin for like-for-like references.</p>`;

export const INSIGHT_ARTICLES: InsightArticle[] = [
  {
    slug: "six-months-of-balkan-fuel-prices",
    title: "Balkan Fuel Price History and Coverage",
    seoTitle: "Balkan Fuel Price History and Coverage",
    description: "Find the dated fuel data available for the Western Balkans and nearby EU markets, with source and coverage limits.",
    datePublished: "2026-08-05", dateModified: "2026-12-11", published: true, readMinutes: 3,
    html: `
      <section class="contentSection"><h2 class="contentHeading">What was recorded</h2>
        <p class="contentBody">Collection dates in the earlier reference archive did not consistently establish when a source published a price. The website now uses the European Commission weekly series for comparable national references. View dated charts for <a href="/fuel-prices/greece">Greece</a>, <a href="/fuel-prices/croatia">Croatia</a> and <a href="/fuel-prices/bulgaria">Bulgaria</a>.</p></section>
      <section class="contentSection"><h2 class="contentHeading">Albania and Kosovo</h2>
        <p class="contentBody">The EU bulletin does not cover Albania or Kosovo. Their pages show available dated ceiling notices separately, with the original unit and sources. Sparse announcement dates do not establish a continuous retail history.</p></section>
      <section class="contentSection"><h2 class="contentHeading">How to use the history</h2>
        <p class="contentBody">Historical ranges describe the values in this sample. They cannot predict the next price or explain tax, wholesale and retail causes by themselves. For a trip, compare the same fuel in each country using the <a href="/compare">comparison tool</a>, then account for the actual pump, route and consumption in the <a href="/trip-cost-calculator">trip calculator</a>.</p></section>
      ${archiveNote}`,
  },
  {
    slug: "why-albanian-fuel-costs-more-than-the-balkans",
    title: "How to Compare Albanian Diesel With Nearby Markets",
    seoTitle: "How to Compare Albania Diesel Prices With Nearby Markets",
    description: "Check the difference between a dated retail ceiling and a national fuel reference before calculating a trip budget.",
    datePublished: "2026-07-10", dateModified: "2026-12-11", published: true, readMinutes: 3,
    html: `
      <section class="contentSection"><h2 class="contentHeading">Check what the numbers measure</h2>
        <p class="contentBody">An Albanian notice can express a retail ceiling in lek per litre. The European Commission publishes a weekly national reference in euros per litre for EU members. For a station comparison, use two posted pump prices of the same grade and convert them to the same currency at a dated exchange rate.</p></section>
      <section class="contentSection"><h2 class="contentHeading">What the figures cannot establish</h2>
        <p class="contentBody">Country price data alone cannot isolate the contribution of taxation, imports, exchange rates, distribution or retail competition. Those mechanisms may affect prices, but the reference-price gap is not evidence of any one cause. Check the <a href="/fuel-prices/greece">Greece</a> and <a href="/fuel-prices/kosovo">Kosovo</a> pages for newer readings and their provenance.</p></section>
      ${archiveNote}`,
  },
  {
    slug: "diesel-petrol-lpg-real-cost-albania",
    title: "Petrol, Diesel or LPG: An Illustrative Albania Fuel Budget",
    seoTitle: "Albania Petrol, Diesel and LPG Cost Example",
    description: "Compare fuel spending using explicit distance, consumption and illustrative manual price assumptions.",
    datePublished: "2026-08-05", dateModified: "2026-12-11", published: true, readMinutes: 3,
    html: `
      <section class="contentSection"><h2 class="contentHeading">Set the assumptions first</h2>
        <p class="contentBody">Assume 15,000 km per year and consumption of 7.0 L/100 km for petrol, 5.5 for diesel or 8.4 for LPG. That requires 1,050 L, 825 L or 1,260 L respectively. Multiply each volume by your own observed price in a common currency. For example, 825 L at an illustrative €1.80/L costs €1,485 in fuel.</p></section>
      <section class="contentSection"><h2 class="contentHeading">Why this is not a vehicle recommendation</h2>
        <p class="contentBody">Real consumption, maintenance, conversion cost, fuel availability and resale value vary by vehicle and route. A cheaper reference price per litre does not settle total ownership cost. Enter your own kilometres and consumption into the <a href="/trip-cost-calculator">trip fuel cost calculator</a> and check the source date before planning.</p></section>
      ${archiveNote}`,
  },
  {
    slug: "cross-border-fill-up-math",
    title: "Cross-Border Fuel Math: A 50 L Example",
    seoTitle: "Albania Border Fuel Price Comparison Example",
    description: "Work out whether a 50-litre fill-up justifies extra driving when you know two comparable pump prices.",
    datePublished: "2026-08-05", dateModified: "2026-12-11", published: true, readMinutes: 3,
    html: `
      <section class="contentSection"><h2 class="contentHeading">Subtract the detour from the price gap</h2>
        <p class="contentBody">If your two posted prices for the same grade are €1.80 and €1.70 per litre, a 50 L fill has an illustrative €5 gross difference. An extra 20 km at 7 L/100 km and €1.80/L costs €2.52 in fuel. The estimated net difference is €2.48 before time and tolls.</p></section>
      <section class="contentSection"><h2 class="contentHeading">Fuel type and route change the answer</h2>
        <p class="contentBody">The cheaper option can change by grade and route. Enter the prices you can actually reach in the <a href="/fuel-detour-calculator">detour calculator</a> and check the dated EU reference context in <a href="/compare">Compare</a>.</p></section>
      ${archiveNote}`,
  },
  {
    slug: "lek-euro-fuel-prices",
    title: "The Lek, the Euro and a Fuel Price Comparison",
    description: "How a EUR/L reference can be converted into an indicative lek amount, and why an FX conversion is not a pump quote.",
    datePublished: "2026-08-05", dateModified: "2026-10-20", published: true, readMinutes: 3,
    html: `
      <section class="contentSection"><h2 class="contentHeading">Two different readings</h2>
        <p class="contentBody">Fuel prices here are stored as EUR per litre so markets can be compared on one unit. The displayed ALL value is an indicative conversion using the available exchange rate. It is not an independently verified Albanian pump quote; bank rates, rounding and local retail pricing can differ.</p>
        <p class="contentBody">For example, at a purely hypothetical 100 ALL per EUR, a €2.000/L reference converts to 200 ALL/L. If that hypothetical rate changes to 98, the conversion becomes 196 ALL/L even when the EUR reference is unchanged. The example explains the arithmetic, not a historic or current exchange rate.</p></section>
      <section class="contentSection"><h2 class="contentHeading">Check both timestamps</h2>
        <p class="contentBody">A fuel source date and an exchange-rate date describe different observations. If the rate is unavailable, rely on the EUR value rather than inventing a local price. See the <a href="/fuel-prices/albania">Albania reading</a> and <a href="/methodology">methodology</a> for source details.</p></section>`,
  },
  {
    slug: "how-albania-fuel-retail-market-works",
    title: "Reading Albania Fuel Prices: Source and Station Limits",
    description: "What country-level reference prices can reveal about Albania's fuel market, and what requires separate station or regulatory evidence.",
    datePublished: "2026-08-05", dateModified: "2026-10-20", published: true, readMinutes: 3,
    html: `
      <section class="contentSection"><h2 class="contentHeading">A country reference is not a pump survey</h2>
        <p class="contentBody">This site's Albania price is a national reference from an upstream aggregator. The <a href="/stations">station finder</a> uses mapped locations and any listed opening hours; it does not collect each station's current retail price. A visible difference between two country references cannot establish the spread among stations in Tirana or identify the cheapest retailer.</p></section>
      <section class="contentSection"><h2 class="contentHeading">What can and cannot be inferred</h2>
        <p class="contentBody">Fuel supply can involve import, distribution, taxation and retail pricing, but our price dataset does not measure the contribution of each factor or prove market concentration. Collection-day price movements also cannot establish why retailers changed a price. We therefore use the record to describe price changes, not to assign a cause.</p>
        <p class="contentBody">For a practical decision, inspect the source date on the <a href="/fuel-prices/albania">Albania page</a>, compare the same fuel in another market on <a href="/compare">Compare</a>, and verify actual station prices before a special trip.</p></section>`,
  },
];

export function getPublishedArticles(): InsightArticle[] {
  return INSIGHT_ARTICLES.filter((article) => article.published).sort((a, b) =>
    (b.dateModified ?? b.datePublished).localeCompare(a.dateModified ?? a.datePublished)
  );
}

export function getArticle(slug: string): InsightArticle | undefined {
  return INSIGHT_ARTICLES.find((article) => article.slug === slug && article.published);
}
