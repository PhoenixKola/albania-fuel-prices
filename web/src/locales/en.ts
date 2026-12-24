export const en = {
  title: "Karburanti Sot",
  subtitleAsOf: (d: string) => `EU prices ${d}`,
  subtitleLoading: "Loading latest data…",
  region: (r: string) => `Region: ${r}`,
  selectCountry: "Select a country",
  gasoline95: "Gasoline 95",
  diesel: "Diesel",
  lpg: "LPG",
  updated: (s: string) => `Fetched at: ${s}`,
  source: "Source",
  open: "Open",
  refresh: "Refresh",
  refreshing: "Refreshing…",
  couldntLoad: "Couldn’t load data",
  tryAgain: "Try again",
  hint: "National averages. Values come from the source and update automatically.",
  langEN: "EN",
  langSQ: "AL",

  currency: "Currency",
  eurPerL: "EUR / L",
  allPerL: "ALL / L",
  exchangeRate: "Exchange rate (ALL per 1 EUR)",
  estimated: "Estimated",
  localEstimate: "Local estimate (Albania)",
  pickCity: "Pick a city",
  cityBias: "Bias",
  estimateNote: "This is an estimate to feel more local (not official station prices).",

  compareCountriesTitle: "Compare countries",
  compareCountriesIntro: "Choose the countries you want side by side.",
  watchlist: "Watchlist",
  addToWatchlist: "Add",
  remove: "Remove",
  compare: "Compare",
  openCountry: "Open",
  emptyWatchlist: "Add countries to compare quickly.",

  rankings: "Rankings",
  cheapest: "Cheapest",
  mostExpensive: "Most expensive",
  fuelType: "Fuel type",
  rankingsYou: "You",
  rankingsExcludedNote: (markets: string) => `Not ranked: ${markets}. The latest value could not be confirmed as current, so it is not compared with this week's readings.`,
  rankingsTableNote:
    "All European countries in the dataset, sorted from cheapest to most expensive. Treat values as public market guidance rather than an exact price for every local station.",
  rankingsEuropeAverage: "Europe average",
  rankingsCountryCol: "Country",
  rankingsTrendCol: "30 days",
  rankingsWeekCol: "7d",
  rankingsPriceCol: "Price",
  rankingsShowLess: "Show less",
  rankingsShowAll: (n: number) => `Show all ${n} countries`,
  rankingsGlobalTitle: "Beyond Europe",
  rankingsGlobalNote: "Reference estimates for global markets",

  trendTitle: "Recorded price trend",
  trendCurrent: "Current",
  trendLow: "30-day low",
  trendHigh: "30-day high",
  trendFlatWeek: "Stable this week",
  trendWeekSuffix: "vs last week",

  accordionMethodology: "How this data is collected and interpreted",
  accordionGuide: "Full guide: today's prices, routes, and FAQs",

  tools: "Quick tools",
  tabFill: "Fill-up",
  tabBudget: "Budget",
  tabTrip: "Trip",
  liters: "Litres",
  cost: "Cost",
  budget: "Budget",
  youGet: "You get",
  distanceKm: "Distance (km)",
  consumption: "Consumption (L/100km)",
  litersNeeded: "Litres needed",

  copy: "Copy",
  copied: "Copied",
  share: "Share",
  shareTextTitle: "Fuel prices summary",
  currencyMode: "Currency",
  currencyEUR: "EUR",
  currencyLocal: "Local",

  stationsNearbyTitle: "Fuel stations near me",
  stationsUseMyLocation: "Use my location",
  stationsGettingLocation: "Getting location…",
  stationsRadius: "Radius",
  stations2km: "2 km",
  stations5km: "5 km",
  stations10km: "10 km",
  stationsFound: (n: number) => `Found ${n} stations`,
  stationsOpen: "Open",
  stationsOpenNow: "Open now",
  stationsClosed: "Closed",
  stationsHoursUnknown: "Hours unknown",
  stationsRefresh: "Refresh",
  stationsNone: "No stations found nearby.",
  stationsSearchUnavailable: "Station search unavailable. Refresh to retry.",
  stationsShowing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
  stationsShowMore: "Show more",
  stationsShowAll: "Show all",
  stationsCollapse: "Collapse",
  stationsChoosePlace: "Choose a place",
  stationsClosePlacePicker: "Close place search",
  stationsSearchPlace: "Search Albanian towns and villages",
  stationsSearchPlaceHint: "Try Shkodër, Korçë, or a village",
  stationsPlacesLoading: "Loading places…",
  stationsPlacesUnavailable: "Places could not load. You can still use your location.",
  stationsPlacePrompt: "Enter at least two letters to search all places.",
  stationsPlaceResults: (n: number) => `${n} matching places`,
  stationsNoPlaces: "No matching places. Try another spelling.",
  stationsPlacesSource: (date: string) => `Place list retrieved ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))} from`,
  stationsNearPlace: (place: string) => `Near ${place}`,
  stationsGpsMode: "Using your location",
  stationsManualMode: "Chosen place",
  stationsPrevious: "Previous",
  stationsNext: "Next",
  stationsPage: (page: number, total: number) => `Page ${page} of ${total}`,
  stationsUnnamed: "Unnamed fuel station",
  stationsDistance: (km: number) => km < 1 ? `${Math.round(km * 1000)} m` : `${new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(km)} km`,
  stationsMapLabel: "Nearby fuel station map",
  stationsMapZoomControls: "Station map zoom controls",
  stationsZoomIn: "Zoom in",
  stationsZoomOut: "Zoom out",
  stationsLocationError: (code: "unsupported" | "insecure" | "denied" | "unavailable" | "timeout") => ({ unsupported: "This browser does not support location. Choose a place instead.", insecure: "Location needs a secure connection. Choose a place instead.", denied: "Location permission was denied. Allow it in your browser settings, or choose a place.", unavailable: "Your location is unavailable. Check device location settings or choose a place.", timeout: "Location took too long. Try again or choose a place." })[code],
  stationsProviderError: (code: "timeout" | "busy" | "provider" | "invalid" | "network") => ({ timeout: "Station search timed out. Try again or use a smaller radius.", busy: "The station service is busy. Please try again shortly.", provider: "The station service is temporarily unavailable. Please retry.", invalid: "The station service returned an invalid response. Please retry.", network: "Could not reach the station service. Check your connection and retry." })[code],
  stationsPreviouslyLoaded: "Showing results loaded earlier for this exact place and radius. Refresh failed; details may have changed.",
  stationsSnapshotDate: (date: string) => `Last verified Albania station snapshot: ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))}`,
  stationsRetrievedNow: "Search checked now; the underlying station data may be older.",

  heroTitle: "Fuel prices in Albania and Europe, explained clearly",
  heroSubtitle:
    "Karburanti Sot helps drivers compare fuel prices, estimate trip costs, and understand how pricing changes across countries. Instead of showing only raw numbers, the site adds context around price rankings, likely cost differences, exchange-rate effects, and practical travel use cases.",
  heroLiveFallback: "Live price tools and country comparisons",
  heroUpdatedAt: (s: string) => `Updated ${s}`,
  heroShowcaseBadge: "Source-dated \u00b7 Europe-wide coverage",
  heroShowcaseTitle: "Fuel prices across Europe, made beautifully simple.",
  heroShowcaseSubtitle:
    "Compare countries, follow the weekly EU prices, and find nearby stations.",
  heroShowcasePrimaryCta: "Explore prices",
  heroShowcaseSecondaryCta: "Find stations",
  heroShowcaseTrust1: "Weekly EU prices",
  heroShowcaseTrust2: "Europe-wide coverage",
  heroShowcaseTrust3: "Compare in seconds",
  heroShowcaseFloat1: (n: number) => `${n} countries`,
  heroShowcaseFloat2: "Diesel \u00b7 Petrol \u00b7 LPG",
  heroShowcaseMockupStatus: "Updated today",
  heroShowcaseMockupPill: "Albania \u00b7 Diesel",
  heroShowcaseMockupCardTitle: "Today's fuel pulse",
  heroShowcaseMockupRow1: "#14 cheapest in Europe",
  heroShowcaseMockupRow2: "Below Europe average",
  heroShowcaseMockupRow3: "Updated today",
  heroShowcaseRank: (rank: number) => `#${rank} cheapest in Europe`,
  heroShowcaseBelowAverage: "Below Europe average",
  heroShowcaseAboveAverage: "Above Europe average",
  homeCopyFailed: "Could not copy. Please try again.",
  homeLiveStatus: "National reference snapshot",
  homeCockpitKicker: "ALBANIA / EUROPE FUEL PRICES",
  homeCockpitTitle: "Know the fuel cost before the road starts.",
  homeCockpitSubtitle:
    "Check dated national petrol, diesel and LPG reference prices, compare the road ahead, and turn the latest available reading into a practical trip estimate.",
  homeCockpitPrimaryCta: "Calculate a trip",
  homeCockpitSecondaryCta: "Find fuel nearby",
  homeAlbaniaPricesCta: "Albania fuel prices",
  homeTripCalculatorCta: "Trip calculator",
  homeEuropeRankingsCta: "Europe rankings",
  homeQuickLinksLabel: "Popular fuel tools",
  homeTelemetryLabel: "Market snapshot",
  homeTelemetryMarkets: (n: number) => `${n} European markets`,
  homeTelemetryFuel: "Active fuel",
  homeTelemetrySource: "Source",
  homeTelemetryUpdated: "Prices dated",
  homeGaugePriceLabel: "Selected market price",
  homeGaugeUnavailable: "Price unavailable",
  homeGaugeRank: "Europe rank",
  homeGaugeRankValue: (rank: number, total: number) => `#${rank} of ${total}`,
  homeGaugeAverage: "vs Europe average",
  homeGaugeAverageValue: (value: string) => `${value} EUR/L`,
  homeGaugeWeek: "7-day movement",
  homeGaugeWeekFlat: "No material change",
  homeGaugeWeekValue: (value: string) => `${value} EUR/L`,
  homeGaugeA11y: (country: string, fuel: string, price: string, rank: string, average: string, week: string) =>
    `${country}, ${fuel}. Price ${price}. Europe rank ${rank}. Difference from European average ${average}. Seven-day movement ${week}.`,
  homeCommandKicker: "FUEL PULSE",
  homeCommandTitle: "One market. Three fuel prices.",
  homeCommandSubtitle: "Choose a country, switch fuel with one tap, and see the reference price, European position, and 30-day movement as one connected reading.",
  homeRoutesKicker: "THE DRIVER'S ROUTE",
  homeRoutesTitle: "From market price to the next stop.",
  homeRoutesSubtitle: "Follow the decision path: compare borders, scan Europe, check the road, then locate fuel.",
  homeRouteCompareTitle: "Compare borders",
  homeRouteCompareText: "Put the countries on your route side by side and expose the real cost difference.",
  homeRouteRankingsTitle: "Scan Europe",
  homeRouteRankingsText: "See where your selected market sits—from the lowest pump price to the highest.",
  homeRouteStationsTitle: "Find the next stop",
  homeRouteStationsText: "Use your location to surface nearby fuel stations when the road calls for a decision.",
  homeRouteCta: "Open tool",
  homeCalculatorKicker: "ROUTE COMPUTER",
  homeCalculatorTitle: "Turn a pump price into your number.",
  homeCalculatorSubtitle: "Model a fill-up, reverse a budget, or price an entire trip with the market currently selected above.",
  homeStoryKicker: "THIS WEEK'S PRICES",
  homeStoryTitle: "What the numbers say.",
  homeStorySubtitle: "The latest EU weekly reference, with the lowest and highest reported prices and their spreads.",
  homeTransparencyKicker: "SOURCES",
  homeTransparencyTitle: "Where the prices come from.",
  homeTransparencySubtitle: "Sources, dates and method for every figure on this page.",
  homeAdvertisement: "Advertisement",
  homeStaleNotice: (date: string, days: number) =>
    `The market feed was last updated on ${date}, ${days} days ago. Treat these readings as reference values while the next update arrives.`,
  homeTrendUnavailableTitle: "Trend signal unavailable",
  homeTrendUnavailableText: "There are not enough recent readings to draw a reliable 30-day line for this market and fuel.",

  editorialTitle: "This week's EU fuel prices",
  editorialEmpty:
    "Prices for this comparison are not available right now. This section normally shows which EU countries have the cheapest and most expensive fuel this week.",
  editorialLead:
    "The cheapest and most expensive national prices in this week's EU bulletin, and how far apart they are.",
  editorialCheapestPetrol: "Cheapest petrol",
  editorialMostExpensivePetrol: "Most expensive petrol",
  editorialPetrolSpread: "Petrol spread across listed countries",
  editorialCheapestDiesel: "Cheapest diesel",
  editorialMostExpensiveDiesel: "Most expensive diesel",
  editorialDieselSpread: "Diesel spread across listed countries",
  notAvailable: "n/a",

  methodologyTitle: "How the data is collected and interpreted",
  methodologyParagraph1:
    "Karburanti Sot displays public fuel price information and converts that data into simple comparisons for drivers and travellers. The site is meant to be practical, but it also explains what the figures mean, how country differences affect trip planning, and why estimates should be treated as guidance rather than guarantees for a specific station or route.",
  methodologyParagraph2:
    "Country rankings and comparisons are built from the fuel datasets made available to the app. When exchange-rate conversions are needed, the site uses a public FX source so that values can be displayed more consistently across regions. Because fuel markets change over time and data sources can update on different schedules, users should read the figures as the best currently available public estimate rather than a promise of the exact pump price they will see at a given location.",
  methodologyParagraph3:
    "Trip calculations are estimates. They depend on the route assumptions, chosen fuel type, displayed price data, and any conversion logic applied between currencies. Nearby station data can also vary because local prices, taxes, promotions, and reporting times are not always identical.",
  methodologyFuelSource: "Fuel source",
  methodologyFxSource: "FX source",
  methodologyUpdatePattern: "Update pattern",
  methodologyFuelSourceDefault: "Public fuel price sources used by the app",
  methodologyFxSourceDefault: "Public exchange-rate source used by the app",
  methodologyUpdateFrequencyDefault: "Data updates depend on the upstream public sources and the app refresh cycle",

  faqTitle: "Frequently asked questions",
  faqQ1: "How often are fuel prices updated?",
  faqA1:
    "Update frequency depends on the public data sources connected to the site and the app refresh cycle. Some values may refresh faster than others.",
  faqQ2: "Are the prices exact for every station?",
  faqA2:
    "No. Country-level and regional figures are best read as public market estimates or averages unless a station-specific source is shown.",
  faqQ3: "Why can nearby station prices differ from the country average?",
  faqA3:
    "Local taxes, promotions, competition, station brand, and data timing can all create differences between a station price and a broader country figure.",
  faqQ4: "How is the trip calculator estimate made?",
  faqA4:
    "The estimate uses the selected distance and fuel assumptions together with the displayed fuel price and any required currency conversion.",
  faqQ5: "Which exchange rates are used?",
  faqA5:
    "The site uses a public exchange-rate source when price comparison or trip estimation requires conversion between currencies.",
  faqQ6: "Does the website store my location?",
  faqA6:
    "Location use should be optional and only used when needed for nearby station features. It should never be required for basic country comparison tools.",

  watchlistGuidance:
    "Use the watchlist to keep a small comparison set of countries you care about most. This is helpful for quick side-by-side checks, but the values should still be read as general price guidance rather than a station-by-station guarantee.",
  nearbyGuidance:
    "Albania station locations come from a dated OpenStreetMap snapshot. Border searches may omit stations across the border. Coverage and listed hours may be incomplete; this is not live pump-price data.",
  nearbyGuidanceGlobal:
    "Outside Albania, stations are searched through a public OpenStreetMap service. Availability and listed hours may be incomplete; this is not live pump-price data.",
  rankingsGuidance:
    "Rankings show relative fuel price levels across countries for the selected fuel type. They are useful for spotting market differences quickly, but local station prices can still vary.",

  sourceUpdatedLabel: "Updated",
  sourceCardSubtitle: "Source information and how these fuel figures should be interpreted.",
  sourceCardInterpretationNote:
    "The figures on this page should be read as a practical comparison of public fuel data, not as a guarantee of the exact pump price at every station. Local stations, taxes, reporting times, and exchange-rate effects can all change the final price users see.",
  sourceCardMethodologyNote:
    "Methodology: the site compares country-level fuel prices and presents them in a simpler format for travel planning, comparison, and rough cost estimation. These numbers are most useful as market guidance rather than as a promise for one exact station.",
  sourceUrlLabel: "URL",

  // Navigation & Footer
  navHome: "Home",
  navStations: "Stations",
  navCompare: "Compare",
  navRankings: "Rankings",
  navAbout: "About",
  navContact: "Contact",
  navGuides: "Guides",
  navPrivacy: "Privacy Policy",
  navTerms: "Terms of Use",
  footerTagline: "Independent fuel price data for drivers and travellers across Europe.",
  footerCopyright: (year: number) => `© ${year} Karburanti Sot. All rights reserved.`,

  // About page
  aboutTitle: "About Karburanti Sot",
  aboutIntro:
    "Karburanti Sot is an independent fuel price information service that collects, compares, and explains public fuel pricing data across Albania and the wider European region. The project was started to give drivers, commuters, and cross-border travellers a straightforward way to compare fuel costs without needing to visit many separate third-party and industry sources.",
  aboutMissionTitle: "Our mission",
  aboutMissionP1:
    "Fuel prices vary between European countries, and the difference depends on the fuel and source date. Those gaps matter for household budgets and road-trip plans. Public price data comes from sources with different formats, schedules and reporting methods.",
  aboutMissionP2:
    "Karburanti Sot brings that fragmented information together in one place. The goal is to show dated country-level reference prices, fuel-specific gaps and exchange-rate estimates alongside separately mapped station locations. We do not report each station's pump price.",
  aboutDataTitle: "Where the data comes from",
  aboutDataP1:
    "Fuel price data is collected from publicly available third-party fuel price sources and may be supplemented with official or statistical references where available. The site fetches data programmatically and converts it into a consistent format so that values can be compared side by side across countries.",
  aboutDataP2:
    "Exchange-rate conversions use a public FX data source so that comparisons between countries with different currencies remain practical. All conversions are clearly labeled, and users are reminded that converted values are estimates rather than guaranteed pump prices.",
  aboutDataP3:
    "Update frequency depends on upstream publication. We check for new data regularly, but the source date shown on price pages is the publication or observation date, not the time our system fetched it. A market with an unverified date is labelled accordingly.",
  aboutEditorialTitle: "Editorial approach",
  aboutEditorialP1:
    "Every data point on the site is accompanied by editorial context. Rather than showing only a raw table of numbers, the site explains what the numbers mean: which country has the cheapest petrol, how large the diesel spread is, and what factors — such as taxes, subsidies, or local market conditions — typically drive those differences.",
  aboutEditorialP2:
    "The methodology section on the home page explains the data pipeline in detail, and the FAQ covers the most common questions about accuracy, update timing, and the difference between national averages and individual station prices.",
  aboutWhoTitle: "Who maintains this project",
  aboutWhoP1:
    "Karburanti Sot is built and maintained by a small independent team based in Tirana, Albania. The project is not affiliated with any fuel company, government agency, or advertising network. The site is funded through advertising, which allows it to remain free for all users.",
  aboutWhoP2:
    "If you have feedback, data corrections, or partnership inquiries, you can reach the maintainer through the contact page.",

  // Contact page
  contactTitle: "Contact Us",
  contactIntro:
    "Whether you have a question about the data, want to report an inaccuracy, or have a suggestion for improving the site, we welcome your message. We typically respond within a few business days.",
  contactEmailTitle: "Email",
  contactEmailValue: "fenixkola@gmail.com",
  contactEmailNote:
    "This is the best way to reach us for data corrections, feedback, or general inquiries. Please include as much detail as possible so we can help you quickly.",
  contactTopicsTitle: "Common topics we can help with",
  contactTopic1: "Reporting a price that looks incorrect or outdated for a specific country",
  contactTopic2: "Asking about data sources or methodology",
  contactTopic3: "Suggesting a new country or feature",
  contactTopic4: "Reporting a technical issue with the website or mobile app",
  contactTopic5: "Partnership or data-licensing inquiries",
  contactResponseTitle: "What to expect",
  contactResponseP1:
    "We read every message. For data corrections, we verify the report against our upstream sources before making changes. For feature requests, we add them to a public backlog and prioritize based on user demand.",
  contactResponseP2:
    "If your inquiry is urgent — for example, if we are displaying clearly wrong information — please mention that in the subject line and we will prioritize it.",

  // Privacy page
  privacyTitle: "Privacy Policy",
  privacyUpdated: "Last updated: 15 September 2026",
  privacyIntro:
    "This Privacy Policy describes how Karburanti Sot (\"the Service\") handles information when you use our website and mobile applications. We are committed to transparency about what data we collect and how it is used.",
  privacyCollectTitle: "What data we collect",
  privacyCollectP1:
    "We do not ask for or collect personal information such as your name, email address, phone number, or precise location. The Service works without requiring you to create an account or log in.",
  privacyLocalTitle: "Data stored on your device",
  privacyLocalP1:
    "The Service stores a small number of preferences locally on your device (using browser local storage or on-device storage on mobile). These include your selected language, preferred country, currency mode, and theme preference. This data never leaves your device and is not transmitted to our servers.",
  privacyFetchTitle: "Data the Service fetches",
  privacyFetchP1:
    "The Service fetches publicly available fuel price data and exchange-rate data from remote sources. These network requests are standard HTTPS calls and do not contain personal user information.",
  privacyAdsTitle: "Advertising",
  privacyAdsP1:
    "The website may display advertising through Adsterra on selected pages, but only when site advertising is enabled and you have explicitly allowed optional advertising. Third-party advertising resources may process technical request and usage information, including:",
  privacyAdItem1: "IP address (used for network communication and approximate geographic targeting)",
  privacyAdItem2: "Basic device information such as device model, operating system version, and screen size",
  privacyAdItem3: "Ad performance and interaction data (impressions, clicks)",
  privacyAdItem4: "Cookies or mobile advertising identifiers, subject to your device and browser settings",
  privacyAdsP2:
    "No Adsterra resource is requested before you allow advertising. You can decline without limiting the website and change the preference at any time through Privacy & cookies in the footer. Adsterra and its delivery partners apply their own privacy terms when their resources load.",
  privacyAnalyticsTitle: "Analytics",
  privacyAnalyticsP1:
    "Cloudflare Web Analytics measures aggregate traffic and performance without adding analytics cookies or personal identifiers through our integration. It is separate from the optional advertising preference.",
  privacySharingTitle: "Data sharing",
  privacySharingP1:
    "We do not sell personal data. Third-party ad providers may process the data described above for the purpose of delivering and measuring advertising, in accordance with their own privacy policies.",
  privacySecurityTitle: "Security",
  privacySecurityP1:
    "The Service does not use accounts or passwords. It downloads only public data and stores only local preferences on your device. All network communication uses HTTPS encryption.",
  privacyChildrenTitle: "Children's privacy",
  privacyChildrenP1:
    "The Service is intended for a general audience. It does not knowingly collect personal information from children under the age of 13.",
  privacyChangesTitle: "Changes to this policy",
  privacyChangesP1:
    "We may update this Privacy Policy from time to time. When we do, the \"Last updated\" date at the top of this page will be revised. We encourage you to review this page periodically.",
  privacyContactTitle: "Contact",
  privacyContactP1:
    "If you have questions about this Privacy Policy, you can reach us at fenixkola@gmail.com.",

  // Terms page
  termsTitle: "Terms of Use",
  termsUpdated: "Last updated: March 2026",
  termsIntro:
    "By accessing and using Karburanti Sot (\"the Service\"), you agree to be bound by these Terms of Use. If you do not agree with any part of these terms, please do not use the Service.",
  termsServiceTitle: "Description of the Service",
  termsServiceP1:
    "Karburanti Sot is a free, publicly accessible fuel price comparison service. It collects public fuel price data from third-party and industry sources across Europe, converts that data into a consistent format, and presents it with editorial context to help drivers and travellers make informed decisions.",
  termsAccuracyTitle: "Data accuracy and limitations",
  termsAccuracyP1:
    "The fuel prices displayed on this site are sourced from publicly available datasets. While we make reasonable efforts to ensure accuracy and timeliness, we cannot guarantee that every price shown matches the exact pump price at any specific fuel station at any given time.",
  termsAccuracyP2:
    "Country-level figures represent broad reference values from available datasets, not individual station prices. Local taxes, promotions, brand-specific pricing, and reporting delays can all cause differences between displayed values and actual station prices.",
  termsAccuracyP3:
    "Exchange-rate conversions are based on public FX data and should be treated as estimates. The Service is not a financial advisory tool and should not be relied upon for currency trading or investment decisions.",
  termsUseTitle: "Acceptable use",
  termsUseP1:
    "You may use the Service for personal, non-commercial purposes such as trip planning, price comparison, and general information. You may not use automated tools to scrape, download, or redistribute the data in bulk without prior written permission.",
  termsIpTitle: "Intellectual property",
  termsIpP1:
    "The editorial content, design, code, and visual elements of the Service are the property of Karburanti Sot. The underlying fuel price data comes from public sources and remains subject to the terms of those original sources.",
  termsLinksTitle: "Third-party links and services",
  termsLinksP1:
    "The Service may contain links to third-party websites, such as fuel data sources or mapping services. We are not responsible for the content, accuracy, or privacy practices of those external sites.",
  termsAdsTitle: "Advertising",
  termsAdsP1:
    "The Service is funded through third-party advertising. Ads are clearly separated from editorial content and do not influence the fuel price data or comparisons shown on the site.",
  termsLiabilityTitle: "Limitation of liability",
  termsLiabilityP1:
    "The Service is provided \"as is\" without warranties of any kind, express or implied. To the fullest extent permitted by law, Karburanti Sot shall not be liable for any direct, indirect, incidental, or consequential damages arising from your use of the Service or reliance on any information provided.",
  termsChangesTitle: "Changes to these terms",
  termsChangesP1:
    "We may update these Terms of Use from time to time. Continued use of the Service after changes are posted constitutes acceptance of the revised terms.",
  termsContactTitle: "Contact",
  termsContactP1:
    "If you have questions about these Terms of Use, please contact us at fenixkola@gmail.com.",

  navGames: "Games",
  navFuelQuiz: "Fuel Quiz",
  navDailyChallenge: "Daily Challenge",
  navEditorialPolicy: "Editorial Policy",
  navDisclaimer: "Disclaimer",

  // Guide navigation
  navMethodology: "Methodology",
  navHowPricesWork: "How Fuel Prices Work",
  navEuropeComparison: "Europe Fuel Comparison",
  navRoadTripGuide: "Road Trip Fuel Guide",
  footerGuidesHeading: "Guides",

  // ── Stations page editorial ──
  stationsEditorialTitle: "Why nearby station prices differ from national averages",
  stationsEditorialP1:
    "National average fuel prices are useful as a market-level reference, but the price you actually pay at a pump depends on local factors. Independent stations may price more aggressively than branded chains, city-centre locations often charge a premium because of higher property costs, and motorway stations are frequently the most expensive because of captive demand.",
  stationsEditorialP2:
    "Taxes can also vary inside a country, and stations take deliveries on different days, so two pumps a few kilometres apart can show different prices.",
  stationsEditorialP3:
    "Use the nearby stations tool alongside the country-level data on the home page for two different planning signals. The country view provides a broad price reference; this page shows mapped station locations, approximate distance and available opening-hour information. It does not report each station's current pump price.",
  stationsEditorialTipTitle: "Practical tip",
  stationsEditorialTip:
    "If you are driving near a national border, compare the latest country averages first, then use this finder to identify practical stops. Confirm the displayed pump price and opening hours locally before changing your route.",

  // ── Compare page editorial ──
  compareEditorialTitle: "How to use country comparisons effectively",
  compareEditorialP1:
    "Compare the same fuel and unit across markets. These are country-level EUR/L reference prices, not pump quotes; check the date shown for each source reading.",
  compareEditorialP2:
    "Keep relevant countries in your watchlist for trip planning. A changing gap in the collected readings can help you budget, but the next source update may revise the comparison.",
  compareEditorialP3:
    "Petrol, diesel and LPG can point in different directions. If a fuel price is missing, the comparison is unavailable; it does not prove that fuel is unavailable at stations.",
  compareEditorialTipTitle: "Cross-border tip",
  compareEditorialTip:
    "For a cross-border route, compare dated reference prices and then check reachable pumps, detours, tolls and your vehicle's consumption. A lower national reference alone does not prove a detour saves money.",

  // ── Rankings page editorial ──
  rankingsEditorialTitle: "Reading the ranking",
  rankingsEditorialP1:
    "The table lists EU countries from the cheapest national price to the most expensive for the fuel you selected. The order for petrol is often different from the order for diesel.",
  rankingsEditorialP2:
    "Tax is usually the biggest reason for the gap. Excise duty and VAT together are often about half of the pump price, and each country sets its own rates.",
  rankingsEditorialP3:
    "Some governments also cap prices or cut fuel tax for a while. When such a measure starts or ends, a country can move several places within a week or two.",
  rankingsEditorialP4:
    "A position is relative: a country can drop in the ranking simply because others became cheaper. Look at the price and its change, not only at the place.",

  // ── Methodology page (standalone) ──
  methodologyPageTitle: "Methodology: How Karburanti Sot Collects and Presents Fuel Price Data",
  methodologyPageIntro:
    "Transparency about how data is collected, processed, and displayed is essential for any site that helps people make real-world decisions based on numbers. This page explains every step of the data pipeline behind Karburanti Sot, from the original public sources through to the final figures shown on screen.",

  methodologySourcesTitle: "Data sources",
  methodologySourcesP1:
    "National prices for EU countries come from one source: the European Commission's Weekly Oil Bulletin. Albania and Kosovo are not in it, so for them we show official or reported price notices, each with its own date and source. Station prices are shown only for France, from the French government's open feed.",
  methodologySourcesP2:
    "We use only sources whose terms allow reuse. If a source changes its format or stops publishing, the last figure keeps its date and is marked as old instead of being replaced by an estimate.",

  methodologyNamedSourceTitle: "The EU weekly bulletin",
  methodologyNamedSourceP1: (source: string) =>
    `National reference prices for the 27 EU member states come from the ${source}: consumer prices including taxes that each member state reports for the Monday of the week, published by the Commission in EUR per 1,000 litres and shown here in EUR per litre. Rankings and averages are EU-27 figures for the same week, and charts use the Commission's own weekly series. Source page:`,
  methodologyNamedSourceP2:
    "These are national reference values, not prices at an individual pump. Albania's last ceilings and Kosovo's notices are shown separately and never mixed into them. The time we fetched a file is not the date a price was published, so each page shows the date the source gives.",
  methodologyNamedSourceP3:
    "For Switzerland, the United Kingdom, Montenegro and North Macedonia we have no source that allows reuse, so their pages show no figure rather than an estimate.",

  methodologyProcessTitle: "Data processing",
  methodologyProcessP1:
    "The bulletin gives prices in EUR per 1,000 litres and we show them per litre. Albanian notices are in lek and Kosovo notices in euro; we keep the original amount and convert it only when you ask for another currency.",
  methodologyProcessP2:
    "We do not adjust or estimate prices. The numbers shown are the values the source reports, converted and rounded to three decimals.",

  methodologyFxTitle: "Exchange rate conversions",
  methodologyFxP1:
    "Lek and other currency amounts are converted with a public exchange-rate feed. These are mid-market rates, not the rate a bank or card company gives you, so treat converted amounts as close approximations.",
  methodologyFxP2:
    "The rate is refreshed daily. If it cannot be loaded, the site uses the last saved rate or shows the original currency only. Do not use it for financial transactions.",

  methodologyAccuracyTitle: "Accuracy and limitations",
  methodologyAccuracyP1:
    "Country-level fuel prices represent broad reference values from available datasets. They do not reflect the exact pump price at any specific station. Several factors can cause the price at a station near you to differ from the displayed figure: local competition, brand markups, time-of-day pricing, promotions, and how recently the station received a wholesale delivery.",
  methodologyAccuracyP2:
    "The Nearby Stations feature uses mapped station locations and any listed opening hours. Station prices appear only for France, from the French government's open fuel-price feed, each with its own reported time; elsewhere it shows locations only. Treat country fuel values as dated planning references.",

  methodologyUpdateTitle: "Update frequency",
  methodologyUpdateP1:
    "The EU reference is weekly: each figure carries the Monday it describes, and a week older than ten days is marked delayed. Our checks run daily (France station prices about every six hours), but a recent check never makes an older reading current.",

  methodologyEditorialTitle: "Guides and commentary",
  methodologyEditorialP1:
    "The weekly summary on the home page is generated from the figures above. The guides explain broader topics such as how fuel prices are formed, how to compare countries fairly, and how to budget for a road trip.",
  methodologyEditorialP2:
    "Guides are reviewed by our team and updated when the data or the rules change. They are not financial advice.",

  methodologyOpenTitle: "Open approach",
  methodologyOpenP1:
    "The underlying fuel price data comes from public sources and the site does not gate it behind a paywall or registration. The methodology described on this page is intended to be transparent so users can judge for themselves how much weight to give the figures. If you have questions about a specific data source or want to suggest improvements, the contact page is open.",

  // ── How Fuel Prices Work page ──
  howPricesTitle: "How Fuel Prices Work: From Crude Oil to the Pump",
  howPricesIntro:
    "Fuel prices are not arbitrary. They follow a chain that starts with crude oil extraction, passes through refining and distribution, and ends at the pump with taxes and margins added on top. Understanding this chain helps you interpret the price differences you see between countries, fuel types, and time periods on this site.",

  howPricesCrudeTitle: "Crude oil: The starting point",
  howPricesCrudeP1:
    "Global crude oil prices set the floor for all refined fuel products. Crude is traded on international commodity markets — primarily as Brent (the European benchmark) and WTI (the US benchmark). When crude prices rise, pump prices tend to follow with a lag of one to three weeks, depending on how much refined product is already in the supply chain.",
  howPricesCrudeP2:
    "Crude oil prices are influenced by geopolitical events, OPEC+ production decisions, global demand patterns (seasonal driving, industrial activity), currency movements (oil is priced in USD), and inventory levels. A single event — such as a production cut or a pipeline disruption — can move prices across every country covered on this site.",

  howPricesRefiningTitle: "Refining: Turning crude into petrol and diesel",
  howPricesRefiningP1:
    "Crude oil is processed in refineries into different products: petrol (gasoline), diesel, kerosene, LPG, heating oil, and others. The refining margin — the difference between the cost of crude and the wholesale price of refined products — fluctuates based on refinery capacity, maintenance schedules, and seasonal demand. Diesel and petrol are refined in different proportions, which is why their prices do not always move in lockstep.",
  howPricesRefiningP2:
    "Europe imports refined products as well as crude oil, which means that refining capacity in the Middle East, the US Gulf, and Asia can also affect European pump prices. When global refining capacity is tight, the refining margin widens and pump prices rise even if crude prices stay flat.",

  howPricesDistributionTitle: "Distribution and wholesale",
  howPricesDistributionP1:
    "Refined fuel is transported from refineries to regional storage depots and then to individual stations via pipelines, tanker trucks, or rail. Distribution costs vary by geography: landlocked countries or regions far from major refining centres face higher transport costs, which adds to the retail price.",
  howPricesDistributionP2:
    "Wholesale prices — the cost a station pays to stock fuel — reflect the refined product price plus distribution costs plus a small wholesale margin. Stations buy at wholesale and add their own retail margin on top.",

  howPricesTaxTitle: "Taxes: The biggest variable between countries",
  howPricesTaxP1:
    "In most European countries, taxes are a large share of the pump price, often around half. The two main parts are excise duty (a fixed amount per litre set by national law) and VAT (a percentage of the final price including excise). The EU sets minimum excise rates, and member states are free to go higher.",
  howPricesTaxP2:
    "This is why the same fuel can cost very different amounts in two neighbouring countries. Most of the gap is usually tax rather than crude oil or refining. The weekly rankings on this site show the current order.",
  howPricesTaxP3:
    "Some countries also apply special levies: carbon taxes, strategic reserve contributions, or road maintenance surcharges. These are less visible to consumers but still affect the pump price.",

  howPricesRetailTitle: "Retail margins and station-level pricing",
  howPricesRetailP1:
    "The retail margin is what the station owner keeps after paying for wholesale fuel, distribution, and taxes. It is typically small — a few cents per litre — but varies by competition, location, and brand. Motorway stations, which have less competition, charge higher margins. Urban stations in competitive areas may operate on very thin margins to attract volume.",
  howPricesRetailP2:
    "This is why the price at your station can differ from the national average. The average smooths out local differences, while a station's price reflects its own costs and competition.",

  howPricesSeasonalTitle: "Seasonal and demand patterns",
  howPricesSeasonalP1:
    "Fuel prices tend to follow seasonal patterns. Petrol demand rises in summer (driving season), which can push petrol prices up. Diesel demand tends to rise in winter in countries where diesel is also used for heating. These seasonal swings are layered on top of the global crude price movements.",
  howPricesSeasonalP2:
    "Holiday weekends, back-to-school periods, and major travel events can also create short-term demand spikes. If you are planning a road trip during a high-demand period, expect slightly higher prices at stations along popular routes.",

  howPricesSummaryTitle: "Putting it all together",
  howPricesSummaryP1:
    "The pump price is roughly crude oil + refining + distribution + excise duty + VAT + the station's margin. Between countries, most of the difference usually comes from tax. Between stations in one country, it comes from margins and local competition.",

  // ── Europe Fuel Comparison page ──
  europeCompTitle: "Why Fuel Prices Differ Across Europe",
  europeCompIntro:
    "The same litre of diesel costs clearly more in some European countries than in others. This guide explains where the difference comes from and how to use it when you plan a trip.",

  europeCompWhyTitle: "Why fuel prices vary so much across Europe",
  europeCompWhyP1:
    "The base cost of fuel — crude oil and refining — is broadly similar for all European countries because they draw on the same global commodity market. The differences come almost entirely from three factors: taxes (the dominant factor), local distribution costs, and government interventions like subsidies or price caps.",
  europeCompWhyP2:
    "The EU sets minimum excise duty rates for petrol and diesel, and each member state chooses its own rate above that floor. Countries outside the EU set their own rules.",

  europeCompRegionsTitle: "What the weekly figures show",
  europeCompRegionsP1:
    "Neighbouring countries often sit far apart in the ranking, so geography is a poor guide to price. The order also changes from week to week and is different for petrol, diesel and LPG.",
  europeCompRegionsP2:
    "For the current picture, open the rankings: they list every EU member state with a price for the same week, cheapest first.",
  europeCompRegionsP3:
    "The market report shows the three cheapest and three most expensive countries for petrol and diesel, and how the EU average moved.",
  europeCompRegionsP4:
    "Albania, Kosovo and the other Western Balkan countries are not in the EU bulletin. We show price notices for Albania and Kosovo on their own pages, and we do not claim that the region is cheaper or dearer than the EU.",

  europeCompDieselVsPetrolTitle: "Diesel vs. petrol: Not always what you expect",
  europeCompDieselVsPetrolP1:
    "Historically, many European countries taxed diesel more lightly than petrol to support the transport and agriculture sectors. This gave diesel a consistent price advantage at the pump. However, that trend has been slowly reversing. Environmental concerns about diesel particulates and NO₂ emissions have led some countries to equalize or even reverse the tax differential.",
  europeCompDieselVsPetrolP2:
    "In some countries diesel now costs more than petrol, which surprises many drivers. Switch between petrol, diesel and LPG on the rankings page to see where each one stands.",

  europeCompLpgTitle: "LPG: The overlooked alternative",
  europeCompLpgP1:
    "Autogas (LPG) usually costs much less per litre than petrol or diesel, although a car burns more litres of it. Availability varies a lot: some countries have dense LPG networks and others almost none. The bulletin does not give an LPG price for every country.",

  europeCompBorderTitle: "Prices at the border",
  europeCompBorderP1:
    "Where two countries tax fuel differently, drivers near the border often fill up on the cheaper side. Whether it pays off depends on the detour, how much you buy and which fuel you use.",
  europeCompBorderP2:
    "Keep your home country and nearby markets in the watchlist to compare dated prices for the same fuel. The result cannot establish whether a separate border trip is worthwhile without actual pump prices, fuel already in the tank and route costs.",

  europeCompExchangeTitle: "Exchange rate effects for travellers",
  europeCompExchangeP1:
    "If the country you visit uses another currency, what you pay also depends on the rate your bank or card company applies. The site shows euro prices and, where possible, an approximate local amount.",

  europeCompSummaryTitle: "How to use this information",
  europeCompSummaryP1:
    "Use the country prices for a rough budget, the station finder for possible stops and the trip calculator for your own distance and consumption. Then check the price at the pump.",

  // ── Road Trip Fuel Guide page ──
  roadTripTitle: "Road Trip Fuel Cost Guide: How to Estimate and Reduce Your Fuel Expenses",
  roadTripIntro:
    "Planning a road trip across one or more countries? Fuel is usually one of the biggest variable costs of a drive, and it pays to estimate it in advance. This guide explains how to calculate fuel costs for any trip, how to factor in cross-border price differences, and practical tips for keeping your fuel bill as low as possible.",

  roadTripCalcTitle: "How the trip calculator works",
  roadTripCalcP1:
    "The estimated fuel cost for a trip is calculated using three inputs: the distance you plan to drive (in kilometres), your vehicle's fuel consumption (in litres per 100 km), and the fuel price per litre. The formula is simple: (distance ÷ 100) × consumption × price per litre = estimated fuel cost.",
  roadTripCalcP2:
    "The trip calculator applies this formula to each country you drive through, starting from its latest dated price. You can type in the pump price you see for Albania. A return journey doubles the distance.",

  roadTripConsumptionTitle: "Understanding fuel consumption",
  roadTripConsumptionP1:
    "Your vehicle's fuel consumption — expressed in litres per 100 km (L/100km) in Europe — is the most important personal variable. Manufacturer-stated consumption figures are measured under standardized test conditions and are almost always optimistic. Real-world consumption is typically 10–30% higher, depending on driving conditions.",
  roadTripConsumptionP2:
    "Factors that increase real-world consumption include: driving at higher speeds (especially above 120 km/h), frequent acceleration and braking in city traffic, running air conditioning, driving in hilly or mountainous terrain, carrying heavy loads or a roof box, and driving with underinflated tires.",
  roadTripConsumptionP3:
    "For a realistic estimate, use your vehicle's trip computer average if available. If not, add 15–20% to the manufacturer's combined figure. A car rated at 6.0 L/100km will likely average 7.0–7.5 L/100km on a mixed highway-and-city trip.",

  roadTripCrossBorderTitle: "Cross-border refueling strategy",
  roadTripCrossBorderP1:
    "On a multi-country drive, compare the same fuel across the markets on your route, then check the pumps you can reach. National references alone do not determine the cheapest practical stop.",
  roadTripCrossBorderP2:
    "For example, a Germany–Austria–Slovenia–Italy route crosses several fuel markets. Add each country's planned distance to the calculator and inspect the source dates before comparing estimated fuel costs.",
  roadTripCrossBorderP3:
    "Keep in mind that some countries have legal limits on how much fuel you can carry in portable containers across borders. Stick to filling your vehicle's built-in tank and avoid carrying jerry cans across EU borders unless you have checked the regulations.",

  roadTripPaymentTitle: "Payment and currency tips",
  roadTripPaymentP1:
    "In countries that use the euro, paying at the pump is straightforward. Elsewhere, such as Albania, Serbia or North Macedonia, you need local currency or a card that works well abroad. Some small rural stations take cash only.",
  roadTripPaymentP2:
    "If paying by card in a non-Euro country, choose to pay in the local currency rather than accepting the station's dynamic currency conversion. Your bank's exchange rate is almost always better than the rate offered at the pump.",

  roadTripSavingsTitle: "Practical tips to reduce fuel costs",
  roadTripSavingsP1:
    "Drive at moderate speeds. Air resistance rises quickly with speed, so slowing from 130 km/h to 110 km/h can cut consumption noticeably.",
  roadTripSavingsP2:
    "Maintain steady speed. Use cruise control on highways when possible. Avoid unnecessary acceleration and hard braking.",
  roadTripSavingsP3:
    "Check tire pressure before the trip. Underinflated tires increase rolling resistance and fuel consumption. Check your vehicle's recommended pressure (usually on a sticker inside the driver's door frame).",
  roadTripSavingsP4:
    "Remove unnecessary weight and drag. Roof boxes, bike racks, and heavy items in the trunk all increase consumption. Remove them if not needed for the trip.",
  roadTripSavingsP5:
    "Plan your refuelling stops. Compare the countries on your route before you leave, and fill up before crossing into a dearer one. A few cents per litre add up over a full tank.",

  roadTripExampleTitle: "Example: Estimating a Balkans road trip",
  roadTripExampleP1:
    "For a purely illustrative 300 km drive at an assumed 7.5 L/100 km, the vehicle would use 22.5 litres. Enter the distance for each actual country leg rather than treating this example as a route measurement.",
  roadTripExampleP2:
    "At a hypothetical €2.000/L, 22.5 litres would cost €45.00. This is arithmetic, not an Albania or Greece price quote. Use the live calculator's dated references and verify pump prices before travelling.",
  roadTripExampleP3:
    "On a longer trip, differences depend on distance driven in each country, consumption, source age and the pumps used. The calculator shows each leg separately so you can adjust those assumptions.",

  roadTripSummaryTitle: "Summary",
  roadTripSummaryP1:
    "Fuel cost estimation is not complicated, but being aware of consumption realities, cross-border price differences, and refueling strategy can save meaningful money on any road trip. Use the tools on this site — country comparison, rankings, trip calculator, and nearby stations — to plan your refueling stops before you leave.",

  // 404 page
  notFoundTitle: "Page not found",
  notFoundSubtitle: "404 — This page doesn't exist",
  notFoundMessage:
    "The page you're looking for isn't here. It may have been moved, or you may have followed an incorrect link. Return to the home page to continue comparing fuel prices.",
  notFoundTrip: "Trip cost calculator",
  notFoundRankings: "EU price rankings",
  notFoundContact: "Contact",
  notFoundButtonHome: "Back to home",
} as const;
