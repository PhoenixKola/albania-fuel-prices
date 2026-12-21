import { formatDate, formatNumber } from "../utils/localeFormat";
export const sq = {
  title: "Karburanti Sot",
  subtitleAsOf: (d: string) => `Çmimet e BE-së ${d}`,
  subtitleLoading: "Po ngarkohen të dhënat…",
  region: (r: string) => `Rajoni: ${r}`,
  selectCountry: "Zgjidh një shtet",
  gasoline95: "Benzinë 95",
  diesel: "Naftë",
  lpg: "LPG",
  updated: (s: string) => `Marrë më: ${s}`,
  source: "Burimi",
  open: "Hap",
  refresh: "Rifresko",
  refreshing: "Po rifreskohet…",
  couldntLoad: "S’u arrit të ngarkohen të dhënat",
  tryAgain: "Provo përsëri",
  hint: "Mesatare kombëtare. Vlerat vijnë nga burimi dhe përditësohen automatikisht.",
  langEN: "EN",
  langSQ: "AL",

  currency: "Monedha",
  eurPerL: "EUR / L",
  allPerL: "ALL / L",
  exchangeRate: "Kursi (ALL për 1 EUR)",
  estimated: "Vlerësim",
  localEstimate: "Vlerësim lokal (Shqipëri)",
  pickCity: "Zgjidh qytetin",
  cityBias: "Rregullim",
  estimateNote: "Ky është një vlerësim për ndjesi më lokale (jo çmime zyrtare pike karburanti).",

  compareCountriesTitle: "Krahasoni vendet",
  compareCountriesIntro: "Zgjidhni vendet që dëshironi të krahasoni.",
  watchlist: "Të preferuarat",
  addToWatchlist: "Shto",
  remove: "Hiq",
  compare: "Krahaso",
  openCountry: "Hap",
  emptyWatchlist: "Shto shtete për krahasim të shpejtë.",

  rankings: "Renditje",
  cheapest: "Më të lirat",
  mostExpensive: "Më të shtrenjtat",
  fuelType: "Karburanti",
  rankingsYou: "Ju",
  rankingsExcludedNote: (markets: string) => `Jashtë renditjes: ${markets}. Vlera e fundit nuk u konfirmua si aktuale, prandaj nuk krahasohet me leximet e kësaj jave.`,
  rankingsTableNote:
    "Të gjitha shtetet europiane në bazën e të dhënave, të renditura nga më e lira te më e shtrenjta. Vlerat duhen lexuar si udhëzim tregu publik, jo si çmim i saktë për çdo pikë karburanti.",
  rankingsEuropeAverage: "Mesatarja e Europës",
  rankingsCountryCol: "Shteti",
  rankingsTrendCol: "30 ditë",
  rankingsWeekCol: "7d",
  rankingsPriceCol: "Çmimi",
  rankingsShowLess: "Shfaq më pak",
  rankingsShowAll: (n: number) => `Shfaq të gjitha ${n} shtetet`,
  rankingsGlobalTitle: "Përtej Europës",
  rankingsGlobalNote: "Vlerësime referencë për tregjet globale",

  trendTitle: "Ecuria e regjistruar e karburantit",
  trendCurrent: "Aktual",
  trendLow: "Më i ulëti (30 ditë)",
  trendHigh: "Më i larti (30 ditë)",
  trendFlatWeek: "Stabil këtë javë",
  trendWeekSuffix: "krahasuar me javën e kaluar",

  accordionMethodology: "Si mblidhen dhe interpretohen këto të dhëna",
  accordionGuide: "Udhëzuesi i plotë: çmimet e sotme, rrugët dhe pyetjet e shpeshta",

  tools: "Mjete të shpejta",
  tabFill: "Mbushje",
  tabBudget: "Buxhet",
  tabTrip: "Udhëtim",
  liters: "Litrat",
  cost: "Kosto",
  budget: "Buxhet",
  youGet: "Merr",
  distanceKm: "Distanca (km)",
  consumption: "Konsumi (L/100km)",
  litersNeeded: "Litrat e nevojshme",

  copy: "Kopjo",
  copied: "U kopjua",
  share: "Ndaj",
  shareTextTitle: "Përmbledhje çmimesh",
  currencyMode: "Monedha",
  currencyEUR: "EUR",
  currencyLocal: "Lokale",

  stationsNearbyTitle: "Pika karburanti pranë meje",
  stationsUseMyLocation: "Përdor vendndodhjen time",
  stationsGettingLocation: "Po merret vendndodhja…",
  stationsRadius: "Rrezja",
  stations2km: "2 km",
  stations5km: "5 km",
  stations10km: "10 km",
  stationsFound: (n: number) => `U gjetën ${n} stacione`,
  stationsOpen: "Hapur",
  stationsOpenNow: "Hapur tani",
  stationsClosed: "Mbyllur",
  stationsHoursUnknown: "Orari i panjohur",
  stationsRefresh: "Rifresko",
  stationsNone: "S’u gjetën pika karburanti afër.",
  stationsSearchUnavailable: "Kërkimi i pikave nuk disponohet. Rifresko për ta provuar sërish.",
  stationsShowing: (shown: number, total: number) => `Po shfaqen ${shown} nga ${total}`,
  stationsShowMore: "Shfaq më shumë",
  stationsShowAll: "Shfaq të gjitha",
  stationsCollapse: "Mbyll",
  stationsChoosePlace: "Zgjidh një vend",
  stationsClosePlacePicker: "Mbyll kërkimin e vendeve",
  stationsSearchPlace: "Kërko qytete dhe fshatra në Shqipëri",
  stationsSearchPlaceHint: "P.sh. Shkodër, Korçë ose një fshat",
  stationsPlacesLoading: "Po ngarkohen vendet…",
  stationsPlacesUnavailable: "Lista e vendeve nuk u ngarkua. Mund të përdorni vendndodhjen tuaj.",
  stationsPlacePrompt: "Shkruani të paktën dy shkronja për të kërkuar.",
  stationsPlaceResults: (n: number) => `${n} vende të gjetura`,
  stationsNoPlaces: "S’u gjet asnjë vend. Provoni një shkrim tjetër.",
  stationsPlacesSource: (date: string) => `Lista e vendeve u mor më ${formatDate(date, "sq", { month: "long" })} nga`,
  stationsNearPlace: (place: string) => `Pranë vendit ${place}`,
  stationsGpsMode: "Sipas vendndodhjes suaj",
  stationsManualMode: "Vend i zgjedhur",
  stationsPrevious: "Prapa",
  stationsNext: "Para",
  stationsPage: (page: number, total: number) => `Faqja ${page} nga ${total}`,
  stationsUnnamed: "Pikë karburanti pa emër",
  stationsDistance: (km: number) => km < 1 ? `${Math.round(km * 1000)} m` : `${formatNumber(km, "sq", { max: 1 })} km`,
  stationsMapLabel: "Harta e pikave të karburantit pranë",
  stationsMapZoomControls: "Kontrollet e zmadhimit të hartës",
  stationsZoomIn: "Zmadho hartën",
  stationsZoomOut: "Zvogëlo hartën",
  stationsLocationError: (code: "unsupported" | "insecure" | "denied" | "unavailable" | "timeout") => ({ unsupported: "Ky shfletues nuk e mbështet vendndodhjen. Zgjidhni një vend.", insecure: "Vendndodhja kërkon lidhje të sigurt. Zgjidhni një vend.", denied: "Leja e vendndodhjes u refuzua. Lejojeni te cilësimet e shfletuesit ose zgjidhni një vend.", unavailable: "Vendndodhja nuk gjendet. Kontrolloni cilësimet e pajisjes ose zgjidhni një vend.", timeout: "Marrja e vendndodhjes zgjati tepër. Provoni përsëri ose zgjidhni një vend." })[code],
  stationsProviderError: (code: "timeout" | "busy" | "provider" | "invalid" | "network") => ({ timeout: "Kërkimi i pikave zgjati tepër. Provoni përsëri ose ulni rrezen.", busy: "Shërbimi i pikave është i ngarkuar. Provoni pak më vonë.", provider: "Shërbimi i pikave nuk disponohet përkohësisht. Provoni përsëri.", invalid: "Shërbimi ktheu përgjigje të pavlefshme. Provoni përsëri.", network: "Lidhja me shërbimin dështoi. Kontrolloni internetin dhe provoni përsëri." })[code],
  stationsPreviouslyLoaded: "Po shfaqen rezultatet e mëparshme për të njëjtin vend dhe rreze. Rifreskimi dështoi; të dhënat mund të kenë ndryshuar.",
  stationsSnapshotDate: (date: string) => `Regjistri i pikave në Shqipëri i verifikuar së fundi: ${formatDate(date, "sq", { month: "long" })}`,
  stationsRetrievedNow: "Kërkimi u bë tani; të dhënat e pikave mund të jenë më të vjetra.",

  heroTitle: "Çmimet e karburantit në Shqipëri dhe Europë, të shpjeguara qartë",
  heroSubtitle:
    "Karburanti Sot i ndihmon drejtuesit të krahasojnë çmimet e karburantit, të vlerësojnë kostot e udhëtimit dhe të kuptojnë si ndryshojnë çmimet mes vendeve. Në vend që të shfaqë vetëm numra të papërpunuar, faqja shton kontekst për renditjet, diferencat e mundshme të kostos, efektet e kursit të këmbimit dhe rastet praktike të përdorimit.",
  heroLiveFallback: "Mjete live për çmime dhe krahasime mes vendeve",
  heroUpdatedAt: (s: string) => `Përditësuar ${s}`,
  heroShowcaseBadge: "T\u00eb dh\u00ebna me dat\u00eb burimi \u00b7 Mbulim n\u00eb Evrop\u00eb",
  heroShowcaseTitle: "\u00c7mimet e karburantit n\u00eb Evrop\u00eb, t\u00eb thjeshtuara bukur.",
  heroShowcaseSubtitle:
    "Krahaso shtetet, ndiq çmimet javore të BE-së dhe gjej pikat më të afërta.",
  heroShowcasePrimaryCta: "Shiko \u00e7mimet",
  heroShowcaseSecondaryCta: "Gjej pikat",
  heroShowcaseTrust1: "Çmime javore të BE-së",
  heroShowcaseTrust2: "Mbulim n\u00eb Evrop\u00eb",
  heroShowcaseTrust3: "Krahasim n\u00eb sekonda",
  heroShowcaseFloat1: (n: number) => `${n} shtete`,
  heroShowcaseFloat2: "Naft\u00eb \u00b7 Benzin\u00eb \u00b7 LPG",
  heroShowcaseMockupStatus: "P\u00ebrdit\u00ebsuar sot",
  heroShowcaseMockupPill: "Shqip\u00ebri \u00b7 Naft\u00eb",
  heroShowcaseMockupCardTitle: "Pulsi i karburantit sot",
  heroShowcaseMockupRow1: "#14 m\u00eb lir\u00eb n\u00eb Evrop\u00eb",
  heroShowcaseMockupRow2: "N\u00ebn mesataren evropiane",
  heroShowcaseMockupRow3: "P\u00ebrdit\u00ebsuar sot",
  heroShowcaseRank: (rank: number) => `#${rank} m\u00eb lir\u00eb n\u00eb Evrop\u00eb`,
  heroShowcaseBelowAverage: "N\u00ebn mesataren evropiane",
  heroShowcaseAboveAverage: "Mbi mesataren evropiane",
  homeCopyFailed: "Kopjimi nuk u krye. Provo përsëri.",
  homeLiveStatus: "Pamje e vlerave orientuese kombëtare",
  homeCockpitKicker: "SHQIPËRI / ÇMIMET E KARBURANTIT NË EVROPË",
  homeCockpitTitle: "Njihe koston e karburantit para se të nisë rruga.",
  homeCockpitSubtitle:
    "Kontrollo vlerat orientuese kombëtare me datë për benzinën, naftën dhe LPG-në, krahaso rrugën përpara dhe ktheje leximin më të fundit në një përllogaritje praktike udhëtimi.",
  homeCockpitPrimaryCta: "Llogarit një udhëtim",
  homeCockpitSecondaryCta: "Gjej karburant afër",
  homeAlbaniaPricesCta: "Çmimet në Shqipëri",
  homeTripCalculatorCta: "Llogaritësi i udhëtimit",
  homeEuropeRankingsCta: "Renditja në Evropë",
  homeQuickLinksLabel: "Mjetet e njohura të karburantit",
  homeTelemetryLabel: "Pamja e tregut",
  homeTelemetryMarkets: (n: number) => `${n} tregje evropiane`,
  homeTelemetryFuel: "Karburanti aktiv",
  homeTelemetrySource: "Burimi",
  homeTelemetryUpdated: "Çmimet më",
  homeGaugePriceLabel: "Çmimi i tregut të zgjedhur",
  homeGaugeUnavailable: "Çmimi nuk është i disponueshëm",
  homeGaugeRank: "Renditja në Evropë",
  homeGaugeRankValue: (rank: number, total: number) => `#${rank} nga ${total}`,
  homeGaugeAverage: "kundrejt mesatares evropiane",
  homeGaugeAverageValue: (value: string) => `${value} EUR/L`,
  homeGaugeWeek: "Lëvizja 7-ditore",
  homeGaugeWeekFlat: "Pa ndryshim domethënës",
  homeGaugeWeekValue: (value: string) => `${value} EUR/L`,
  homeGaugeA11y: (country: string, fuel: string, price: string, rank: string, average: string, week: string) =>
    `${country}, ${fuel}. Çmimi ${price}. Renditja në Evropë ${rank}. Diferenca nga mesatarja evropiane ${average}. Lëvizja shtatëditore ${week}.`,
  homeCommandKicker: "PULSI I KARBURANTIT",
  homeCommandTitle: "Një treg. Tre çmime karburanti.",
  homeCommandSubtitle: "Zgjidh një shtet, ndërro karburantin me një prekje dhe shiko vlerën orientuese, pozicionin në Evropë dhe lëvizjen 30-ditore si një lexim të vetëm.",
  homeRoutesKicker: "RRUGA E SHOFERIT",
  homeRoutesTitle: "Nga çmimi i tregut te ndalesa tjetër.",
  homeRoutesSubtitle: "Ndiq vendimin: krahaso kufijtë, shiko Evropën, kontrollo rrugën dhe pastaj gjej karburant.",
  homeRouteCompareTitle: "Krahaso kufijtë",
  homeRouteCompareText: "Vendosi shtetet e itinerarit krah për krah dhe zbulo diferencën reale të kostos.",
  homeRouteRankingsTitle: "Shiko Evropën",
  homeRouteRankingsText: "Shiko ku qëndron tregu yt—nga çmimi më i ulët te ai më i lartë.",
  homeRouteStationsTitle: "Gjej ndalesën tjetër",
  homeRouteStationsText: "Përdor vendndodhjen për të gjetur pikat e karburantit pranë kur rruga kërkon një vendim.",
  homeRouteCta: "Hap mjetin",
  homeCalculatorKicker: "KOMPJUTERI I RRUGËS",
  homeCalculatorTitle: "Ktheje çmimin e pompës në shifrën tënde.",
  homeCalculatorSubtitle: "Llogarit një furnizim, kthe një buxhet në litra ose vlerëso të gjithë udhëtimin me tregun e zgjedhur sipër.",
  homeStoryKicker: "ÇMIMET E KËSAJ JAVE",
  homeStoryTitle: "Çfarë tregojnë shifrat.",
  homeStorySubtitle: "Referenca më e fundit javore e BE-së, me çmimet minimale, maksimale dhe diferencat e tyre.",
  homeTransparencyKicker: "BURIMET",
  homeTransparencyTitle: "Nga vijnë çmimet.",
  homeTransparencySubtitle: "Burimi, data dhe metoda për çdo shifër në këtë faqe.",
  homeAdvertisement: "Reklamë",
  homeStaleNotice: (date: string, days: number) =>
    `Të dhënat e tregut u përditësuan për herë të fundit më ${date}, ${days} ditë më parë. Lexoji këto shifra si referencë deri në përditësimin tjetër.`,
  homeTrendUnavailableTitle: "Sinjali i trendit nuk është i disponueshëm",
  homeTrendUnavailableText: "Nuk ka mjaft lexime të fundit për të vizatuar një vijë të besueshme 30-ditore për këtë treg dhe karburant.",

  editorialTitle: "Çmimet e kësaj jave në BE",
  editorialEmpty:
    "Çmimet për këtë krahasim nuk disponohen tani. Zakonisht këtu shfaqen shtetet e BE-së me karburantin më të lirë dhe më të shtrenjtë të javës.",
  editorialLead:
    "Çmimet kombëtare më të ulëta dhe më të larta në buletinin e kësaj jave të BE-së, dhe diferenca mes tyre.",
  editorialCheapestPetrol: "Benzina më e lirë",
  editorialMostExpensivePetrol: "Benzina më e shtrenjtë",
  editorialPetrolSpread: "Diferenca e benzinës në vendet e listuara",
  editorialCheapestDiesel: "Nafta më e lirë",
  editorialMostExpensiveDiesel: "Nafta më e shtrenjtë",
  editorialDieselSpread: "Diferenca e naftës në vendet e listuara",
  notAvailable: "n/a",

  methodologyTitle: "Si mblidhen dhe interpretohen të dhënat",
  methodologyParagraph1:
    "Karburanti Sot shfaq informacion publik për çmimet e karburantit dhe e kthen atë në krahasime të thjeshta për drejtuesit dhe udhëtarët. Faqja synon të jetë praktike, por shpjegon edhe çfarë nënkuptojnë shifrat, si ndikojnë dallimet mes vendeve në planifikimin e udhëtimit dhe pse vlerësimet duhen parë si orientim dhe jo si garanci për një pikë ose rrugë të caktuar.",
  methodologyParagraph2:
    "Renditjet dhe krahasimet sipas vendeve ndërtohen nga dataset-et e karburantit të vëna në dispozicion të aplikacionit. Kur nevojiten konvertime valutore, faqja përdor një burim publik të kursit të këmbimit që vlerat të shfaqen më njëtrajtshëm mes rajoneve. Meqë tregu i karburantit ndryshon me kohën dhe burimet mund të përditësohen me ritme të ndryshme, shifrat duhen lexuar si vlerësimi më i mirë publik i momentit.",
  methodologyParagraph3:
    "Llogaritjet e udhëtimit janë vlerësime. Ato varen nga supozimet e itinerarit, lloji i karburantit i zgjedhur, të dhënat e çmimeve të shfaqura dhe çdo logjikë konvertimi valutor. Të dhënat për pikat afër mund të ndryshojnë gjithashtu për shkak të çmimeve lokale, taksave, promocioneve dhe kohës së raportimit.",
  methodologyFuelSource: "Burimi i karburantit",
  methodologyFxSource: "Burimi i kursit",
  methodologyUpdatePattern: "Modeli i përditësimit",
  methodologyFuelSourceDefault: "Burime publike të çmimeve të karburantit të përdorura nga aplikacioni",
  methodologyFxSourceDefault: "Burim publik i kursit të këmbimit i përdorur nga aplikacioni",
  methodologyUpdateFrequencyDefault: "Përditësimet varen nga burimet publike dhe cikli i rifreskimit të aplikacionit",

  faqTitle: "Pyetje të shpeshta",
  faqQ1: "Sa shpesh përditësohen çmimet e karburantit?",
  faqA1:
    "Frekuenca e përditësimit varet nga burimet publike të lidhura me faqen dhe cikli i rifreskimit të aplikacionit. Disa vlera mund të përditësohen më shpejt se të tjerat.",
  faqQ2: "A janë çmimet të sakta për çdo pikë karburanti?",
  faqA2:
    "Jo. Shifrat në nivel vendi ose rajoni duhen lexuar si vlerësime publike të tregut ose mesatare, përveç rasteve kur tregohet qartë një burim specifik për pikë.",
  faqQ3: "Pse çmimet e pikave afër mund të ndryshojnë nga mesatarja e vendit?",
  faqA3:
    "Taksat lokale, promocionet, konkurrenca, marka e pikës dhe koha e të dhënave mund të krijojnë diferenca mes çmimit të një pike dhe figurës më të gjerë të vendit.",
  faqQ4: "Si bëhet vlerësimi i kalkulatorit të udhëtimit?",
  faqA4:
    "Vlerësimi përdor distancën dhe supozimet e zgjedhura për karburantin, së bashku me çmimin e shfaqur dhe çdo konvertim valutor të nevojshëm.",
  faqQ5: "Cili kurs këmbimi përdoret?",
  faqA5:
    "Faqja përdor një burim publik të kursit të këmbimit kur krahasimi i çmimeve ose vlerësimi i udhëtimit kërkon konvertim mes monedhave.",
  faqQ6: "A e ruan faqja vendndodhjen time?",
  faqA6:
    "Përdorimi i vendndodhjes duhet të jetë opsional dhe vetëm kur nevojitet për funksionet e pikave afër. Nuk duhet të kërkohet për mjetet bazë të krahasimit mes vendeve.",

  watchlistGuidance:
    "Përdor listën e të preferuarave për të mbajtur një grup të vogël krahasimi me vendet që të interesojnë më shumë. Është e dobishme për krahasime të shpejta, por vlerat duhen parë si orientim i përgjithshëm i çmimit.",
  nearbyGuidance:
    "Vendndodhjet e pikave në Shqipëri vijnë nga një regjistër OpenStreetMap me datë. Kërkimi pranë kufirit mund të mos përfshijë pikat përtej tij. Mbulimi dhe oraret mund të jenë të paplota; këto nuk janë çmime aktuale në pompë.",
  nearbyGuidanceGlobal:
    "Jashtë Shqipërisë, pikat kërkohen përmes një shërbimi publik OpenStreetMap. Mbulimi dhe oraret mund të jenë të paplota; këto nuk janë çmime aktuale në pompë.",
  rankingsGuidance:
    "Renditjet tregojnë nivelet relative të çmimeve të karburantit mes vendeve për llojin e zgjedhur të karburantit. Janë të dobishme për të dalluar shpejt ndryshimet e tregut, por çmimet lokale të pikave mund të ndryshojnë.",

  sourceUpdatedLabel: "Përditësuar",
  sourceCardSubtitle: "Informacion mbi burimin dhe si duhen interpretuar këto shifra të karburantit.",
  sourceCardInterpretationNote:
    "Shifrat në këtë faqe duhen lexuar si krahasim praktik i të dhënave publike të karburantit, jo si garanci për çmimin e saktë në çdo pikë. Pikat lokale, taksat, koha e raportimit dhe efekti i kursit të këmbimit mund të ndryshojnë rezultatin final.",
  sourceCardMethodologyNote:
    "Metodologjia: faqja krahason çmimet e karburantit në nivel vendi dhe i paraqet në një formë më të thjeshtë për planifikim udhëtimi, krahasim dhe vlerësim të kostove. Këto shifra janë më të dobishme si orientim tregu.",
  sourceUrlLabel: "URL",

  // Navigation & Footer
  navHome: "Kryefaqja",
  navStations: "Pikat",
  navCompare: "Krahaso",
  navRankings: "Renditje",
  navAbout: "Rreth nesh",
  navContact: "Kontakt",
  navGuides: "Guida",
  navPrivacy: "Politika e Privatësisë",
  navTerms: "Kushtet e Përdorimit",
  navGames: "Lojëra",
  navFuelQuiz: "Quiz Karburanti",
  navDailyChallenge: "Sfida Ditore",
  navEditorialPolicy: "Politika Editoriale",
  navDisclaimer: "Mohim Përgjegjësie",
  footerTagline: "Të dhëna të pavarura për çmimet e karburantit për drejtuesit dhe udhëtarët në Europë.",
  footerCopyright: (year: number) => `© ${year} Karburanti Sot. Të gjitha të drejtat e rezervuara.`,

  // About page
  aboutTitle: "Rreth Karburanti Sot",
  aboutIntro:
    "Karburanti Sot është një shërbim i pavarur informacioni për çmimet e karburantit që mbledh, krahason dhe shpjegon të dhënat publike të çmimeve të karburantit në Shqipëri dhe rajonin më të gjerë europian. Projekti u nis për t'u dhënë drejtuesve, udhëtarëve dhe atyre që udhëtojnë ndërkufitarisht një mënyrë të thjeshtë për të krahasuar kostot e karburantit pa pasur nevojë të vizitojnë shumë burime të veçanta të palëve të treta dhe industrisë.",
  aboutMissionTitle: "Misioni ynë",
  aboutMissionP1:
    "Çmimet e karburantit ndryshojnë mes vendeve europiane dhe diferenca varet nga lloji i karburantit dhe data e burimit. Këto hendekë kanë rëndësi për buxhetet familjare dhe planet e udhëtimit. Burimet publike përdorin formate, ritme publikimi dhe metoda raportimi të ndryshme.",
  aboutMissionP2:
    "Karburanti Sot i sjell këto informacione në një vend: çmime orientuese në nivel shteti me datën e burimit, diferenca sipas karburantit, vlerësime të kursit të këmbimit dhe vendndodhje stacionesh të shënuara veçmas. Nuk raportojmë çmimin në pompë për çdo stacion.",
  aboutDataTitle: "Nga vijnë të dhënat",
  aboutDataP1:
    "Të dhënat e çmimeve të karburantit mblidhen nga burime publike të palëve të treta dhe mund të plotësohen me referenca zyrtare ose statistikore kur janë të disponueshme. Faqja i merr të dhënat në mënyrë programatike dhe i konverton në një format konsistent.",
  aboutDataP2:
    "Konvertimet e kursit të këmbimit përdorin një burim publik të dhënash FX në mënyrë që krahasimet mes vendeve me monedha të ndryshme të mbeten praktike. Të gjitha konvertimet janë të etiketuara qartë.",
  aboutDataP3:
    "Frekuenca e përditësimit varet nga publikimi i burimit. Ne kontrollojmë rregullisht për të dhëna të reja, por data e burimit në faqet e çmimeve tregon publikimin ose vëzhgimin, jo kohën kur sistemi e shkarkoi. Data e paverifikuar e një tregu shënohet qartë.",
  aboutEditorialTitle: "Qasja editoriale",
  aboutEditorialP1:
    "Çdo pikë e dhënave në faqe shoqërohet me kontekst editorial. Në vend që të shfaqë vetëm një tabelë me numra, faqja shpjegon çfarë nënkuptojnë numrat: cili vend ka benzinën më të lirë, sa i madh është hendeku i naftës dhe cilat faktorë — si taksat, subvencionet apo kushtet e tregut lokal — zakonisht i nxisin ato diferenca.",
  aboutEditorialP2:
    "Seksioni i metodologjisë në faqen kryesore shpjegon tubacionin e të dhënave në detaj, dhe FAQ mbulon pyetjet më të shpeshta rreth saktësisë, kohës së përditësimit dhe diferencës mes mesatareve kombëtare dhe çmimeve individuale të pikave.",
  aboutWhoTitle: "Kush e mirëmban këtë projekt",
  aboutWhoP1:
    "Karburanti Sot ndërtohet dhe mirëmbahet nga një ekip i vogël i pavarur me bazë në Tiranë, Shqipëri. Projekti nuk është i lidhur me asnjë kompani karburanti, agjenci qeveritare apo rrjet reklamash. Faqja financohet përmes reklamave, gjë që e lejon të mbetet falas për të gjithë përdoruesit.",
  aboutWhoP2:
    "Nëse keni komente, korrigjime të dhënash apo pyetje bashkëpunimi, mund të kontaktoni mirëmbajtësin përmes faqes së kontaktit.",

  // Contact page
  contactTitle: "Na Kontaktoni",
  contactIntro:
    "Nëse keni një pyetje rreth të dhënave, dëshironi të raportoni një pasaktësi, apo keni një sugjerim për përmirësimin e faqes, mirëpresim mesazhin tuaj. Zakonisht përgjigjemi brenda disa ditëve pune.",
  contactEmailTitle: "Email",
  contactEmailValue: "fenixkola@gmail.com",
  contactEmailNote:
    "Kjo është mënyra më e mirë për të na kontaktuar për korrigjime të dhënash, komente apo pyetje të përgjithshme. Ju lutemi përfshini sa më shumë detaje që të mund t'ju ndihmojmë shpejt.",
  contactTopicsTitle: "Temat e zakonshme me të cilat mund t'ju ndihmojmë",
  contactTopic1: "Raportimi i një çmimi që duket i pasaktë ose i vjetëruar për një vend të caktuar",
  contactTopic2: "Pyetje rreth burimeve të të dhënave ose metodologjisë",
  contactTopic3: "Sugjerimi i një vendi ose veçorie të re",
  contactTopic4: "Raportimi i një problemi teknik me faqen e internetit ose aplikacionin celular",
  contactTopic5: "Pyetje bashkëpunimi ose licencimi të dhënash",
  contactResponseTitle: "Çfarë të prisni",
  contactResponseP1:
    "Ne lexojmë çdo mesazh. Për korrigjime të dhënash, verifikojmë raportin kundrejt burimeve tona përpara se të bëjmë ndryshime. Për kërkesat e veçorive, i shtojmë në një listë publike dhe i prioritizojmë bazuar në kërkesën e përdoruesve.",
  contactResponseP2:
    "Nëse pyetja juaj është urgjente — për shembull, nëse shfaqim informacion qartazi të gabuar — ju lutemi përmendeni këtë në rreshtin e temës dhe ne do ta prioritizojmë.",

  // Privacy page
  privacyTitle: "Politika e Privatësisë",
  privacyUpdated: "Përditësuar së fundi: 15 shtator 2026",
  privacyIntro:
    "Kjo Politikë Privatësie përshkruan si Karburanti Sot (\"Shërbimi\") trajton informacionin kur përdorni faqen tonë të internetit dhe aplikacionet celulare. Jemi të përkushtuar ndaj transparencës rreth të dhënave që mbledhim dhe si përdoren.",
  privacyCollectTitle: "Çfarë të dhënash mbledhim",
  privacyCollectP1:
    "Nuk kërkojmë apo mbledhim informacion personal si emrin, adresën e emailit, numrin e telefonit apo vendndodhjen e saktë. Shërbimi funksionon pa kërkuar krijimin e një llogarie apo hyrjen.",
  privacyLocalTitle: "Të dhënat e ruajtura në pajisjen tuaj",
  privacyLocalP1:
    "Shërbimi ruan një numër të vogël preferencash lokalisht në pajisjen tuaj. Këto përfshijnë gjuhën e zgjedhur, vendin e preferuar, modalitetin e monedhës dhe preferencën e temës. Këto të dhëna nuk largohen kurrë nga pajisja juaj.",
  privacyFetchTitle: "Të dhënat që Shërbimi merr",
  privacyFetchP1:
    "Shërbimi merr të dhëna publike të çmimeve të karburantit dhe kurseve të këmbimit nga burime të largëta. Këto kërkesa rrjeti janë thirrje standarde HTTPS dhe nuk përmbajnë informacion personal.",
  privacyAdsTitle: "Reklamat",
  privacyAdsP1:
    "Faqja mund të shfaqë reklama përmes Adsterra në faqe të zgjedhura, por vetëm kur reklamat e faqes janë aktive dhe i ke lejuar qartë. Burimet e reklamimit të palëve të treta mund të përpunojnë informacion teknik të kërkesës dhe përdorimit, duke përfshirë:",
  privacyAdItem1: "Adresën IP (përdorur për komunikim rrjeti dhe targetim gjeografik të përafërt)",
  privacyAdItem2: "Informacion bazë të pajisjes si modeli, versioni i sistemit operativ dhe madhësia e ekranit",
  privacyAdItem3: "Të dhëna të performancës së reklamave dhe ndërveprimit (shfaqje, klikime)",
  privacyAdItem4: "Cookie-t ose identifikuesit e reklamave celulare, sipas cilësimeve të pajisjes dhe shfletuesit tuaj",
  privacyAdsP2:
    "Nuk bëhet asnjë kërkesë te Adsterra para se t’i lejosh reklamat. Mund të refuzosh pa kufizuar faqen dhe ta ndryshosh preferencën në çdo kohë nga Privatësia & cookies në fund të faqes. Adsterra dhe partnerët e shpërndarjes zbatojnë kushtet e veta kur ngarkohen burimet e tyre.",
  privacyAnalyticsTitle: "Analitika",
  privacyAnalyticsP1:
    "Cloudflare Web Analytics mat trafikun e përgjithshëm dhe performancën pa shtuar cookies analitike ose identifikues personalë në integrimin tonë. Ky shërbim është i ndarë nga preferenca opsionale e reklamave.",
  privacySharingTitle: "Ndarja e të dhënave",
  privacySharingP1:
    "Ne nuk shesim të dhëna personale. Ofruesit e reklamave të palëve të treta mund të përpunojnë të dhënat e përshkruara më sipër për qëllim shpërndarjeje dhe matjeje reklamash.",
  privacySecurityTitle: "Siguria",
  privacySecurityP1:
    "Shërbimi nuk përdor llogari apo fjalëkalime. Shkarkon vetëm të dhëna publike dhe ruan vetëm preferenca lokale. I gjithë komunikimi i rrjetit përdor enkriptim HTTPS.",
  privacyChildrenTitle: "Privatësia e fëmijëve",
  privacyChildrenP1:
    "Shërbimi është i destinuar për një audiencë të përgjithshme. Nuk mbledh me vetëdije informacion personal nga fëmijë nën moshën 13 vjeç.",
  privacyChangesTitle: "Ndryshimet e kësaj politike",
  privacyChangesP1:
    "Mund ta përditësojmë këtë Politikë Privatësie herë pas here. Data \"Përditësuar së fundi\" në krye të kësaj faqeje do të rishikohet. Ju inkurajojmë ta rishikoni këtë faqe periodikisht.",
  privacyContactTitle: "Kontakti",
  privacyContactP1:
    "Nëse keni pyetje rreth kësaj Politike Privatësie, na kontaktoni në fenixkola@gmail.com.",

  // Terms page
  termsTitle: "Kushtet e Përdorimit",
  termsUpdated: "Përditësuar së fundi: Mars 2026",
  termsIntro:
    "Duke aksesuar dhe përdorur Karburanti Sot (\"Shërbimin\"), pranoni të jeni i lidhur me këto Kushte Përdorimi. Nëse nuk pajtoheni me ndonjë pjesë të këtyre kushteve, ju lutemi mos e përdorni Shërbimin.",
  termsServiceTitle: "Përshkrimi i Shërbimit",
  termsServiceP1:
    "Karburanti Sot është një shërbim falas dhe publik i krahasimit të çmimeve të karburantit. Mbledh të dhëna publike nga burime të palëve të treta dhe industriale në Europë, i konverton në format konsistent dhe i paraqet me kontekst editorial.",
  termsAccuracyTitle: "Saktësia e të dhënave dhe kufizimet",
  termsAccuracyP1:
    "Çmimet e karburantit të shfaqura janë nga dataset-e publike. Ndërsa bëjmë përpjekje të arsyeshme për saktësi dhe përditësim, nuk mund të garantojmë që çdo çmim përputhet me çmimin e saktë të pompës në çdo pikë.",
  termsAccuracyP2:
    "Shifrat në nivel vendi përfaqësojnë vlera orientuese nga dataset-et e disponueshme, jo çmime individuale pike. Taksat lokale, promocionet dhe vonesat e raportimit mund të krijojnë diferenca.",
  termsAccuracyP3:
    "Konvertimet e kursit të këmbimit bazohen në të dhëna publike FX dhe duhen trajtuar si vlerësime. Shërbimi nuk është një mjet këshillimi financiar.",
  termsUseTitle: "Përdorimi i pranueshëm",
  termsUseP1:
    "Mund ta përdorni Shërbimin për qëllime personale jo-komerciale si planifikim udhëtimi, krahasim çmimesh dhe informacion të përgjithshëm. Nuk lejohet përdorimi i mjeteve të automatizuara për të shkarkuar të dhënat në masë pa leje me shkrim.",
  termsIpTitle: "Pronësia intelektuale",
  termsIpP1:
    "Përmbajtja editoriale, dizajni, kodi dhe elementet vizuale të Shërbimit janë pronë e Karburanti Sot. Të dhënat e çmimeve të karburantit vijnë nga burime publike dhe mbeten subjekt i kushteve të atyre burimeve.",
  termsLinksTitle: "Lidhjet dhe shërbimet e palëve të treta",
  termsLinksP1:
    "Shërbimi mund të përmbajë lidhje me faqe të palëve të treta. Nuk jemi përgjegjës për përmbajtjen, saktësinë ose praktikat e privatësisë së faqeve të jashtme.",
  termsAdsTitle: "Reklamat",
  termsAdsP1:
    "Shërbimi financohet përmes reklamave të palëve të treta. Reklamat janë qartë të ndara nga përmbajtja editoriale dhe nuk ndikojnë në të dhënat e çmimeve.",
  termsLiabilityTitle: "Kufizimi i përgjegjësisë",
  termsLiabilityP1:
    "Shërbimi ofrohet \"siç është\" pa garanci të asnjë lloji. Karburanti Sot nuk do të jetë përgjegjës për asnjë dëm të drejtpërdrejtë, të tërthorti, rastësor ose pasues që rrjedh nga përdorimi i Shërbimit.",
  termsChangesTitle: "Ndryshimet e këtyre kushteve",
  termsChangesP1:
    "Mund t'i përditësojmë këto Kushte Përdorimi herë pas here. Përdorimi i vazhdueshëm pas ndryshimeve përbën pranim të kushteve të rishikuara.",
  termsContactTitle: "Kontakti",
  termsContactP1:
    "Nëse keni pyetje rreth këtyre Kushteve të Përdorimit, na kontaktoni në fenixkola@gmail.com.",

  // Guide navigation
  navMethodology: "Metodologjia",
  navHowPricesWork: "Si Funksionojnë Çmimet",
  navEuropeComparison: "Krahasimi Europian",
  navRoadTripGuide: "Guida e Udhëtimit",
  footerGuidesHeading: "Guida",

  // Stations page editorial
  stationsEditorialTitle: "Pse çmimet e pikave afër ndryshojnë nga mesataret kombëtare",
  stationsEditorialP1:
    "Mesataret kombëtare të çmimeve janë të dobishme si referencë tregu, por çmimi që paguani në pompë varet nga faktorë lokal. Pikat e pavarura mund të çmojnë më agresivisht se zinxhirët e markuar, vendet në qendër të qytetit shpesh kanë çmime më të larta dhe pikat e autostradave janë zakonisht më të shtrenjtat.",
  stationsEditorialP2:
    "Taksat mund të ndryshojnë edhe brenda një shteti, dhe pikat furnizohen në ditë të ndryshme, ndaj dy pompa pranë njëra-tjetrës mund të kenë çmime të ndryshme.",
  stationsEditorialP3:
    "Përdor mjetin e pikave pranë bashkë me të dhënat kombëtare në faqen kryesore për dy sinjale të ndryshme planifikimi. Pamja e shtetit jep një referencë të përgjithshme çmimi; kjo faqe tregon vendndodhjet e pikave në hartë, largësinë e përafërt dhe oraret kur disponohen. Ajo nuk raporton çmimin aktual të pompës për secilën pikë.",
  stationsEditorialTipTitle: "Këshillë praktike",
  stationsEditorialTip:
    "Nëse udhëton pranë një kufiri, krahaso fillimisht mesataret më të fundit kombëtare dhe përdor më pas këtë gjetës për të identifikuar ndalesa praktike. Konfirmo në vend çmimin e shfaqur në pompë dhe orarin para se të ndryshosh rrugën.",

  // Compare page editorial
  compareEditorialTitle: "Si të përdorni krahasimet mes vendeve në mënyrë efektive",
  compareEditorialP1:
    "Krahasoni të njëjtin karburant dhe njësi mes vendeve. Këto janë çmime orientuese kombëtare në EUR/L, jo çmime pompe; kontrolloni datën e leximit të burimit.",
  compareEditorialP2:
    "Ruani në listë vendet që lidhen me udhëtimin tuaj. Ndryshimi i diferencës në leximet e mbledhura ndihmon buxhetin, por burimi mund ta ndryshojë krahasimin në publikimin tjetër.",
  compareEditorialP3:
    "Benzina, nafta dhe LPG mund të tregojnë drejtime të ndryshme. Mungesa e një çmimi e bën krahasimin të padisponueshëm; nuk provon se karburanti mungon në stacione.",
  compareEditorialTipTitle: "Këshillë ndërkufitare",
  compareEditorialTip:
    "Për një rrugë ndërkufitare, krahasoni leximet e datuara dhe më pas kontrolloni pompat e arritshme, devijimet, pagesat rrugore dhe konsumin e automjetit. Një çmim orientues më i ulët nuk provon se devijimi kursen para.",

  // Rankings page editorial
  rankingsEditorialTitle: "Si lexohet renditja",
  rankingsEditorialP1:
    "Tabela i rendit shtetet e BE-së nga çmimi kombëtar më i lirë te më i shtrenjti për karburantin që zgjodhe. Radha për benzinën shpesh ndryshon nga ajo për naftën.",
  rankingsEditorialP2:
    "Taksat janë zakonisht arsyeja më e madhe e diferencës. Akciza dhe TVSH-ja së bashku janë shpesh rreth gjysma e çmimit në pompë, dhe çdo shtet vendos normat e veta.",
  rankingsEditorialP3:
    "Disa qeveri kufizojnë çmimet ose ulin taksën e karburantit për një kohë. Kur një masë e tillë nis ose mbaron, shteti mund të lëvizë disa vende brenda një a dy javësh.",
  rankingsEditorialP4:
    "Vendi në renditje është relativ: një shtet mund të bjerë vetëm sepse të tjerët u bënë më të lirë. Shiko çmimin dhe ndryshimin, jo vetëm vendin.",

  // Methodology page
  methodologyPageTitle: "Metodologjia: Si Mbledh dhe Paraqet Karburanti Sot të Dhënat e Çmimeve",
  methodologyPageIntro:
    "Kur një shifër të ndihmon të vendosësh, duhet të dish nga vjen. Kjo faqe shpjegon si i mbledhim, i përpunojmë dhe i tregojmë të dhënat.",
  methodologySourcesTitle: "Burimet e të dhënave",
  methodologySourcesP1:
    "Çmimet kombëtare për shtetet e BE-së vijnë nga një burim i vetëm: Buletini Javor i Naftës i Komisionit Evropian. Shqipëria dhe Kosova nuk janë në të, ndaj për to tregojmë njoftime zyrtare ose të raportuara, secilin me datën dhe burimin e vet. Çmime pikash shfaqim vetëm për Francën, nga të dhënat e hapura të qeverisë franceze.",
  methodologySourcesP2:
    "Përdorim vetëm burime që e lejojnë ripërdorimin. Nëse një burim ndryshon formatin ose ndalon së publikuari, shifra e fundit e ruan datën dhe shënohet si e vjetër, në vend që të zëvendësohet me një vlerësim.",
  methodologyNamedSourceTitle: "Buletini javor i BE-së",
  methodologyNamedSourceP1: (source: string) =>
    `Çmimet orientuese kombëtare për 27 shtetet e BE-së vijnë nga ${source}: çmime konsumatori me taksa që çdo shtet anëtar raporton për të hënën e javës, të publikuara nga Komisioni në EUR për 1.000 litra dhe të shfaqura këtu në EUR për litër. Renditjet dhe mesataret janë shifra të BE-27 për të njëjtën javë, dhe grafikët përdorin serinë javore të vetë Komisionit. Faqja e burimit:`,
  methodologyNamedSourceP2:
    "Këto janë vlera orientuese kombëtare, jo çmime të një pompe. Tavanet e fundit të Shqipërisë dhe njoftimet e Kosovës shfaqen veçmas dhe nuk përzihen me to. Koha kur e morëm skedarin nuk është data e publikimit të çmimit, ndaj çdo faqe tregon datën që jep burimi.",
  methodologyNamedSourceP3:
    "Për Zvicrën, Mbretërinë e Bashkuar, Malin e Zi dhe Maqedoninë e Veriut nuk kemi burim që lejon ripërdorimin, ndaj faqet e tyre nuk tregojnë shifër në vend të një vlerësimi.",

  methodologyProcessTitle: "Përpunimi i të dhënave",
  methodologyProcessP1:
    "Buletini i jep çmimet në euro për 1.000 litra dhe ne i tregojmë për litër. Njoftimet e Shqipërisë janë në lekë dhe ato të Kosovës në euro; ruajmë shumën origjinale dhe e kthejmë vetëm kur kërkon një monedhë tjetër.",
  methodologyProcessP2:
    "Nuk i rregullojmë dhe nuk i vlerësojmë çmimet. Numrat janë vlerat që raporton burimi, të kthyera dhe të rrumbullakosura me tri shifra pas presjes.",
  methodologyFxTitle: "Konvertimet valutore",
  methodologyFxP1:
    "Shumat në lekë dhe në monedha të tjera kthehen me një kurs publik këmbimi. Është kursi mesatar i tregut, jo ai që të jep banka ose karta, ndaj merri shumat e kthyera si të përafërta.",
  methodologyFxP2:
    "Kursi rifreskohet çdo ditë. Nëse nuk ngarkohet, faqja përdor kursin e fundit të ruajtur ose tregon vetëm monedhën origjinale. Mos e përdor për transaksione financiare.",
  methodologyAccuracyTitle: "Saktësia dhe kufizimet",
  methodologyAccuracyP1:
    "Çmimet kombëtare janë vlera orientuese dhe nuk tregojnë çmimin e saktë të një pike. Konkurrenca, marka, ofertat dhe koha e furnizimit mund ta bëjnë çmimin pranë teje të ndryshëm.",
  methodologyAccuracyP2:
    "Mjeti i pikave pranë përdor vendndodhje në hartë dhe oraret kur ka. Çmime pikash shfaqen vetëm për Francën, nga të dhënat e hapura të qeverisë franceze, secili me kohën e vet të raportimit; gjetkë shfaqen vetëm vendndodhjet.",
  methodologyUpdateTitle: "Frekuenca e përditësimit",
  methodologyUpdateP1:
    "Referenca e BE-së është javore: çdo shifër mban të hënën që përshkruan, dhe një javë më e vjetër se dhjetë ditë shënohet e vonuar. Kontrollet tona bëhen çdo ditë (çmimet e pikave në Francë afërsisht çdo gjashtë orë), por një kontroll i ri nuk e bën aktual një lexim të vjetër.",
  methodologyEditorialTitle: "Udhëzuesit dhe komentet",
  methodologyEditorialP1:
    "Përmbledhja javore në faqen kryesore krijohet nga shifrat më sipër. Udhëzuesit shpjegojnë tema më të gjera: si formohen çmimet, si krahasohen shtetet drejt dhe si llogaritet karburanti për një udhëtim.",
  methodologyEditorialP2:
    "Udhëzuesit rishikohen nga ekipi ynë dhe përditësohen kur ndryshojnë të dhënat ose rregullat. Nuk janë këshilla financiare.",
  methodologyOpenTitle: "Qasja e hapur",
  methodologyOpenP1:
    "Të dhënat vijnë nga burime publike dhe nuk kufizohen pas një muri pagesash. Metodologjia synon transparencë.",

  // How Fuel Prices Work page
  howPricesTitle: "Si Funksionojnë Çmimet e Karburantit: Nga Nafta Bruto te Pompa",
  howPricesIntro:
    "Çmimet e karburantit ndjekin një zinxhir që nis me nxjerrjen e naftës bruto, kalon përmes rafinimit dhe shpërndarjes, dhe përfundon në pompë me taksa dhe marzhe.",
  howPricesCrudeTitle: "Nafta bruto: pika e nisjes",
  howPricesCrudeP1:
    "Çmimet globale të naftës bruto vendosin bazën. Nafta tregtohet si Brent (referenca europiane) dhe WTI (referenca amerikane).",
  howPricesCrudeP2:
    "Çmimin e lëvizin ngjarjet gjeopolitike, vendimet e OPEC+, kërkesa, kursi i dollarit dhe sasia e rezervave.",
  howPricesRefiningTitle: "Rafinimi: kthimi i naftës bruto në benzinë dhe naftë",
  howPricesRefiningP1:
    "Nafta bruto përpunohet në rafineri në produkte: benzinë, naftë, kerozinë, LPG etj. Marzhi i rafinimit luhatet sipas kapacitetit dhe kërkesës sezonale.",
  howPricesRefiningP2:
    "Europa importon produkte të rafinuara si edhe naftë bruto, kështu që kapaciteti rafinues global mund të ndikojë çmimet europiane.",
  howPricesDistributionTitle: "Shpërndarja dhe shumica",
  howPricesDistributionP1:
    "Karburanti i rafinuar transportohet nga rafineri në depot rajonale dhe pastaj në pika përmes tubacioneve, kamionëve ose hekurudhave.",
  howPricesDistributionP2:
    "Çmimet me shumicë pasqyrojnë çmimin e produktit të rafinuar plus kostot e shpërndarjes plus një marzh të vogël.",
  howPricesTaxTitle: "Taksat: variabli më i madh mes vendeve",
  howPricesTaxP1:
    "Në shumicën e vendeve evropiane taksat janë pjesë e madhe e çmimit në pompë, shpesh rreth gjysma. Dy pjesët kryesore janë akciza (një shumë fikse për litër) dhe TVSH-ja (një përqindje e çmimit përfundimtar). BE-ja vendos akcizën minimale, ndërsa shtetet mund të shkojnë më lart.",
  howPricesTaxP2:
    "Kjo është arsyeja pse i njëjti karburant mund të kushtojë shumë ndryshe në dy shtete fqinje. Pjesa më e madhe e diferencës zakonisht janë taksat, jo nafta bruto ose rafinimi. Renditja javore në këtë faqe tregon radhën aktuale.",
  howPricesTaxP3:
    "Disa vende aplikojnë edhe taksa të veçanta: taksa karboni, kontribute për rezerva strategjike, ose mbingarkesa mirëmbajtjeje rrugore.",
  howPricesRetailTitle: "Marzhet e shitjes me pakicë",
  howPricesRetailP1:
    "Marzhi i shitjes me pakicë zakonisht është i vogël — disa centë për litër — por ndryshon sipas konkurrencës, vendndodhjes dhe markës.",
  howPricesRetailP2:
    "Prandaj çmimi në pikën tënde mund të jetë ndryshe nga mesatarja kombëtare. Mesatarja i zbut dallimet lokale, ndërsa pika ka kostot dhe konkurrencën e vet.",
  howPricesSeasonalTitle: "Modelet sezonale dhe të kërkesës",
  howPricesSeasonalP1:
    "Kërkesa për benzinë rritet në verë (sezoni i udhëtimit). Kërkesa për naftë tenton të rritet në dimër në vendet ku nafta përdoret edhe për ngrohje.",
  howPricesSeasonalP2:
    "Fundjavet e pushimeve dhe ngjarjet e mëdha të udhëtimit mund të krijojnë rritje afatshkurtra të kërkesës.",
  howPricesSummaryTitle: "Duke i bashkuar të gjitha",
  howPricesSummaryP1:
    "Çmimi në pompë është afërsisht: nafta bruto + rafinimi + shpërndarja + akciza + TVSH-ja + marzhi i pikës. Mes shteteve, diferenca vjen zakonisht nga taksat. Mes pikave të një shteti, nga marzhet dhe konkurrenca.",

  // Europe Fuel Comparison page
  europeCompTitle: "Pse ndryshojnë çmimet e karburantit në Evropë",
  europeCompIntro:
    "I njëjti litër naftë kushton dukshëm më shumë në disa shtete evropiane se në të tjera. Ky udhëzues shpjegon nga vjen diferenca dhe si ta përdorësh kur planifikon një udhëtim.",
  europeCompWhyTitle: "Pse çmimet ndryshojnë kaq shumë",
  europeCompWhyP1:
    "Kostoja bazë e karburantit është e ngjashme, sepse të gjithë mbështeten te të njëjtat tregje botërore. Dallimet vijnë nga taksat, kostot e shpërndarjes dhe ndërhyrjet e qeverive.",
  europeCompWhyP2:
    "BE-ja vendos akcizën minimale për benzinën dhe naftën, dhe çdo shtet anëtar zgjedh normën e vet mbi të. Shtetet jashtë BE-së vendosin rregullat e tyre.",
  europeCompRegionsTitle: "Çfarë tregojnë shifrat javore",
  europeCompRegionsP1:
    "Shtetet fqinje shpesh janë larg njëri-tjetrit në renditje, ndaj gjeografia nuk e tregon mirë çmimin. Radha ndryshon nga java në javë dhe është e ndryshme për benzinën, naftën dhe LPG-në.",
  europeCompRegionsP2:
    "Për pamjen aktuale hap renditjen: ajo liston çdo shtet të BE-së me çmim për të njëjtën javë, nga më i liri.",
  europeCompRegionsP3:
    "Raporti i tregut tregon tri shtetet më të lira dhe tri më të shtrenjtat për benzinën dhe naftën, dhe si lëvizi mesatarja e BE-së.",
  europeCompRegionsP4:
    "Shqipëria, Kosova dhe shtetet e tjera të Ballkanit Perëndimor nuk janë në buletinin e BE-së. Për Shqipërinë dhe Kosovën tregojmë njoftime në faqet e tyre dhe nuk pretendojmë se rajoni është më i lirë ose më i shtrenjtë se BE-ja.",
  europeCompDieselVsPetrolTitle: "Nafta kundrejt benzinës",
  europeCompDieselVsPetrolP1:
    "Historikisht, shumë vende europiane e taksonin naftën më lehtë. Kjo prirje ka filluar të përmbyset për arsye mjedisore.",
  europeCompDieselVsPetrolP2:
    "Në disa shtete nafta kushton tani më shumë se benzina, gjë që habit shumë drejtues. Ndrysho karburantin te faqja e renditjes për të parë ku qëndron secili.",
  europeCompLpgTitle: "LPG: alternativa e harruar",
  europeCompLpgP1:
    "Autogazi (LPG) zakonisht kushton shumë më pak për litër, edhe pse makina djeg më shumë litra. Disa shtete kanë shumë pika me gaz e të tjera pothuajse asnjë. Buletini nuk jep çmim LPG për çdo shtet.",
  europeCompBorderTitle: "Çmimet pranë kufirit",
  europeCompBorderP1:
    "Kur dy shtete e taksojnë karburantin ndryshe, drejtuesit pranë kufirit shpesh mbushin në anën më të lirë. A ia vlen, varet nga devijimi, sasia dhe karburanti.",
  europeCompBorderP2:
    "Vendose shtetin tënd dhe fqinjët në listën e ndjekjes për të krahasuar çmimet me datë. Për një vendim të vërtetë duhen çmimet e pompave, karburanti që ke në serbator dhe kostoja e rrugës.",
  europeCompExchangeTitle: "Efektet e kursit të këmbimit për udhëtarët",
  europeCompExchangeP1:
    "Nëse shteti që viziton përdor monedhë tjetër, shuma varet edhe nga kursi i bankës ose i kartës. Faqja tregon çmimet në euro dhe, kur mundet, një shumë të përafërt në monedhën vendase.",
  europeCompSummaryTitle: "Si ta përdorni këtë informacion",
  europeCompSummaryP1:
    "Përdor çmimet e shteteve për një buxhet të përafërt, hartën e pikave për ndalesat dhe llogaritësin për distancën dhe konsumin tënd. Pastaj kontrollo çmimin në pompë.",

  // Road Trip Fuel Guide page
  roadTripTitle: "Guida e Kostos së Karburantit për Udhëtime: Si të Vlerësoni dhe Ulni Shpenzimet",
  roadTripIntro:
    "Po planifikoni një udhëtim me makinë? Karburanti është zakonisht një nga kostot variabël më të mëdha, dhe ia vlen ta vlerësoni paraprakisht.",
  roadTripCalcTitle: "Si funksionon kalkulatori i udhëtimit",
  roadTripCalcP1:
    "Kosto e vlerësuar: (distanca ÷ 100) × konsumi × çmimi për litër = kosto e vlerësuar.",
  roadTripCalcP2:
    "Llogaritësi e zbaton këtë formulë për çdo shtet ku kalon, duke nisur nga çmimi i fundit me datë. Për Shqipërinë mund të shkruash çmimin që sheh në pompë. Kthimi e dyfishon distancën.",
  roadTripConsumptionTitle: "Kuptimi i konsumit të karburantit",
  roadTripConsumptionP1:
    "Konsumi i makinës — në L/100km — është variabli më i rëndësishëm personal. Shifrat e prodhuesit janë optimiste. Konsumi real është 10–30% më i lartë.",
  roadTripConsumptionP2:
    "Konsumin e rrisin: shpejtësia e lartë, ndalesat e shpeshta, kondicioneri, rrugët malore, ngarkesa e rëndë dhe gomat me presion të ulët.",
  roadTripConsumptionP3:
    "Për një vlerësim realist, shto 15–20% mbi shifrën e prodhuesit. Një makinë me 6,0 L/100 km zakonisht harxhon 7,0–7,5 L/100 km.",
  roadTripCrossBorderTitle: "Strategjia e mbushjeve ndërkufitare",
  roadTripCrossBorderP1:
    "Krahasoni të njëjtin karburant në vendet e rrugës dhe kontrolloni pompat që mund të arrini. Referencat kombëtare nuk përcaktojnë vetë ndalesën më të lirë praktike.",
  roadTripCrossBorderP2:
    "Për shembull, një rrugë Gjermani–Austri–Slloveni–Itali kalon në disa tregje. Shtoni distancën e planifikuar për secilin vend në llogaritës dhe kontrolloni datat e burimeve.",
  roadTripCrossBorderP3:
    "Kini parasysh se disa vende kanë kufizime ligjore për sa karburant mund të transportoni në enë portative.",
  roadTripPaymentTitle: "Këshilla pagese dhe valute",
  roadTripPaymentP1:
    "Shumica e pikave në Evropë pranojnë karta. Në shtetet pa euro, si Shqipëria, Serbia ose Maqedonia e Veriut, duhet monedha vendase ose një kartë që funksionon mirë jashtë. Disa pika të vogla pranojnë vetëm para në dorë.",
  roadTripPaymentP2:
    "Kur paguani me kartë në vend jo-euro, zgjidhni të paguani në monedhën lokale. Kursi i bankës suaj është pothuajse gjithmonë më i mirë.",
  roadTripSavingsTitle: "Këshilla praktike për ulje kostosh",
  roadTripSavingsP1:
    "Nga me shpejtësi të moderuar. Rezistenca e ajrit rritet shpejt, ndaj ulja nga 130 në 110 km/h mund ta zvogëlojë dukshëm konsumin.",
  roadTripSavingsP2:
    "Mbani shpejtësi të qëndrueshme. Përdorni kruiz kontrollin kur mundeni.",
  roadTripSavingsP3:
    "Kontrolloni presionin e gomave para udhëtimit.",
  roadTripSavingsP4:
    "Hiq peshën dhe rezistencën e panevojshme: kutinë mbi çati, mbajtëset e biçikletave, sendet e rënda.",
  roadTripSavingsP5:
    "Planifiko ku do të mbushësh. Krahaso shtetet në rrugën tënde para nisjes dhe mbushe serbatorin para se të hysh në një shtet më të shtrenjtë.",
  roadTripExampleTitle: "Shembull: vlerësimi i udhëtimit në Ballkan",
  roadTripExampleP1:
    "Për një shembull të thjeshtë prej 300 km me konsum të supozuar 7.5 L/100 km, makina do të përdorte 22.5 litra. Vendosni distancën reale për çdo pjesë të rrugës suaj.",
  roadTripExampleP2:
    "Me çmim krejt hipotetik €2.000/L, 22.5 litra do të kushtonin €45.00. Kjo është aritmetikë, jo çmim i Shqipërisë apo Greqisë. Përdorni leximet e datuara në llogaritës dhe verifikoni çmimin në pompë.",
  roadTripExampleP3:
    "Në një udhëtim më të gjatë, kostoja varet nga distanca në secilin vend, konsumi, data e burimit dhe pompat e përdorura. Llogaritësi i ndan pjesët e udhëtimit që t'i ndryshoni supozimet.",
  roadTripSummaryTitle: "Përmbledhje",
  roadTripSummaryP1:
    "Vlerësimi i kostos së karburantit nuk është i komplikuar, por ndërgjegjësimi për dallimet ndërkufitare mund të kursejë para kuptimplota.",

  // 404 page
  notFoundTitle: "Faqja nuk u gjet",
  notFoundSubtitle: "404 — Kjo faqe nuk ekziston",
  notFoundMessage:
    "Faqja që kërkon nuk është këtu. Mund të jetë zhvendosur, ose lidhja mund të jetë e gabuar. Kthehu te faqja kryesore për të vazhduar.",
  notFoundTrip: "Llogaritësi i udhëtimit",
  notFoundRankings: "Renditja e çmimeve në BE",
  notFoundContact: "Kontakt",
  notFoundButtonHome: "Kthehu te faqja kryesore",
} as const;
