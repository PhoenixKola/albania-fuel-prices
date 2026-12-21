import { countryName } from "../utils/countryName";

export type Lang = "en" | "sq";

/** Stored choice first; with none, Albanian-language phones start in Albanian. */
export function resolveLang(stored: string | null | undefined): Lang {
  if (stored === "sq" || stored === "en") return stored;
  try {
    return /^sq\b/i.test(Intl.DateTimeFormat().resolvedOptions().locale) ? "sq" : "en";
  } catch {
    return "en";
  }
}

export type TDict = {
  couldntLoad: string;
  tryAgain: string;
  refresh: string;
  changeCountry: string;
  searchPlaceholder: string;
  close: string;
  selected: string;

  gasoline95: string;
  diesel: string;
  lpg: string;

  source: string;
  open: string;


  stationsTitle: string;
  rankingsTitle: string;

  compareTitle: string;
  remove: string;

  quickSwitch: string;

  currency: string;
  currencyLocal: string;


  lastUpdated: string;
  showingCached: string;

  stationsNearbyTitle: string;
  stationsNearbyGettingLocation: string;
  stationsNearbyOpenNow: string;
  stationsNearbyHoursUnknown: string;
  stationsTryWiderRadius: string;
  quickSwitchEmpty: string;
  unlockTitle: (m: number) => string;
  unlockStations: string;
  unlockCompare: string;
  unlockRankings: string;
  watchVideo: string;
  continueWithout: string;
  rateTitle: string;
  rateBody: string;
  rateNow: string;
  rateLater: string;
  feedback: string;

  homeTitle: string;
  settingsTitle: string;
  appearance: string;
  themeLight: string;
  themeDark: string;


  scopeEurope: string;
  rankingsFavoritesTitle: string;
  addFavoritesToUseFavoritesRanking: string;
  locked: string;

  aboutSection: string;
  privacyPolicy: string;
  privacyPolicySubtitle: string;
  termsOfUse: string;
  termsOfUseSubtitle: string;
  shareApp: string;
  shareAppSubtitle: string;
  shareAppMessage: string;
  language: string;
  rateApp: string;
  rateAppSubtitle: string;
  feedbackSubtitle: string;
  toastThemeLight: string;
  toastThemeDark: string;
  toastLanguageChanged: string;
  toastCurrencyEUR: string;
  toastCurrencyLocal: string;
  toastRefreshing: string;
  toastOpeningFeedback: string;
  toastOpeningStore: string;
  toastRewardsUnlocked: string;
  toastRewardsLater: string;
  version: string;
  favorites: string;

  // Compare sets, alerts and quick-switch labels
  setNamePlaceholder: string;
  save: string;
  noSavedSets: string;
  spread: string;
  current: string;
  searchAllCountries: string;
  priceAlert: string;
  saveAlert: string;
  fxUnavailable: string;
  searchStations: string;
  stationSearchPlaceholder: string;
  filters: string;
  favoriteOnly: string;
  directions: string;
  withinRadius: (radius: number) => string;
  noStationMatches: string;
  clearFilters: string;
  selectedCountries: string;
  trendComparison: string;
  trendMovedUp: (country: string) => string;
  trendMovedDown: (country: string) => string;
  trendHeldSteady: string;
  saveTwoCountries: string;
  compareLimitHint: (n: number) => string;
  manageFavorites: string;
  preferences: string;
  dataHealth: string;
  liveData: string;
  cachedData: string;
  chooseLanguage: string;
  chooseCurrency: string;
  lastSync: string;
  openSource: string;
  appSupport: string;
  openSettings: string;
  locationPermissionDenied: string;
  locationPermissionDeniedHint: string;
  locationUnavailable: string;
  locationUnavailableHint: string;
  locationServicesOffTitle: string;
  locationServicesOffHint: string;
  browseCityTitle: string;
  browseCityHint: string;
  searchTownPlaceholder: string;
  noTownsFound: string;
  findNearMe: string;
  reloadStations: string;
  phoneLocation: string;
  closePlaces: string;
  locationSettings: string;
  chooseTown: string;
  placeSource: (source: string) => string;
  stationsAroundCity: (city: string) => string;
  cityCenterDistanceNote: string;
  recentPositionNote: string;
  stationsLookupHint: string;
  stationsGlobalLookupHint: string;
  stationsGlobalSourceNote: string;
  stationsLoadError: string;
  linkUnavailable: string;
  locationUsingPrevious: string;
  regionExpired: string;
  regionNotice: string;
  regionReported: string;
  regionPetrol: string;
  regionGas: string;
  regionTripIntro: string;
  adPrivacyChoices: string;
  adPrivacyDetail: string;
  adOptionsUnavailable: string;
  independentApp: string;
  alertForegroundOnly: string;
  alertSaveFailed: string;
  dataUnavailable: string;
  // Home trip estimate (Living Road)
  tripPlan: string;
  tripPlanA11y: string;
  tripKicker: string;
  tripTitle: string;
  tripIntro: string;
  tripDistance: string;
  tripConsumption: string;
  tripPresets: string;
  tripPresetA11y: (km: number) => string;
  tripLitres: string;
  tripCost: string;
  tripBasis: string;
  tripLastKnown: string;
  tripInvalid: string;
  tripNoPrice: (fuel: string, country: string) => string;
  tripNoData: string;
  tripSchematic: string;
  tripWeb: string;
  tripWebA11y: string;
  tripSceneA11y: (km: string) => string;
  // Home fuel deck
  journeyLiveRoute: string;
  monthsShort: string[];
  ordinalCheapest: (rank: number, total: number) => string;
  changeCountryA11y: (country: string) => string;
  saveMarketA11y: (country: string) => string;
  unsaveMarketA11y: (country: string) => string;
  pricesOf: (date: string) => string;
  freshSynced: string;
  freshChecking: string;
  freshStale: string;
  sourceDateUnverified: string;
  offlineCopy: (saved: string) => string;
  refreshFailed: string;
  loadingPrices: string;
  notReported: string;
  perLitre: string;
  aboveEuropeBy: (amount: string) => string;
  belowEuropeBy: (amount: string) => string;
  atEuropeAverage: string;
  outsideEuropeRank: string;
  weekChange: (amount: string) => string;
  weekFlat: string;
  localRateUnavailable: string;
  alertAction: string;
  alertBelowShort: (amount: string) => string;
  alertAboveShort: (amount: string) => string;
  alertBelow: string;
  alertAbove: string;
  alertRuleBelow: string;
  alertRuleAbove: string;
  alertTargetLabel: string;
  alertNow: (amount: string) => string;
  alertInvalid: string;
  alertPermissionDenied: string;
  shareAction: string;
  compareAction: string;
  compareMarketA11y: (country: string) => string;
  savedMarkets: string;
  savedMarketsEmpty: string;
  addMarket: string;
  marketPulse: string;
  movement: (days: number) => string;
  movementRange: (low: string, high: string) => string;
  movementMissing: string;
  positionInEurope: string;
  europeAverageIs: (amount: string) => string;
  cheapestShort: string;
  dearestShort: string;
  lastSyncAt: (when: string) => string;
  sourceIs: (source: string) => string;
  unlockExtras: string;
  extrasTitle: string;
  extrasDetail: string;
  extrasActive: (minutes: number) => string;
  // Stations
  nearestStation: string;
  closestMatch: string;
  unnamedStation: string;
  straightLine: string;
  hoursOpen24: string;
  hoursClosedNow: string;
  hoursClosesAt: (time: string) => string;
  hoursOpensAt: (time: string) => string;
  hoursListedNote: string;
  stationsWithin: (count: number, km: number) => string;
  stationsMatches: (count: number) => string;
  otherStations: string;
  stationsUpdatedAt: (time: string) => string;
  stationsSavedList: (time: string) => string;
  stationsLookingWithin: (km: number) => string;
  locationPrimerTitle: string;
  locationPrimerBody: string;
  stationsLoadFailedTitle: string;
  noStationsWithin: (km: number) => string;
  searchWithinKm: (km: number) => string;
  filtersA11y: (active: number) => string;
  filterShow: string;
  openNowFilterDetail: string;
  favoriteFilterDetail: string;
  searchRadius: string;
  radiusLockedDetail: string;
  done: string;
  directionsTo: (name: string) => string;
  saveStationA11y: (name: string) => string;
  unsaveStationA11y: (name: string) => string;
  removeFilterA11y: (name: string) => string;
  byListedHours: string;
  savedStation: string;
  // Compare
  compareKicker: (fuel: string, count: number) => string;
  cheapestIn: (country: string) => string;
  costsMore: (country: string, amount: string) => string;
  samePriceEverywhere: string;
  tankEstimate: (amount: string) => string;
  addOneMore: string;
  addOneMoreNotices: string;
  compareEmptyTitle: string;
  compareEmptyBody: (max: number) => string;
  quickPicks: string;
  moreThanCheapest: (amount: string) => string;
  europeRank: (rank: number, total: number) => string;
  noWeekData: string;
  fuelNotReported: (fuel: string) => string;
  removeMarketA11y: (country: string) => string;
  removedMarket: (country: string) => string;
  undo: string;
  marketsCount: (count: number, max: number) => string;
  unlockMoreMarkets: string;
  unlockMoreDetail: string;
  allSlotsUsed: (max: number) => string;
  hiddenMarkets: (count: number) => string;
  removeHidden: string;
  added: string;
  noCountryResults: string;
  savedComparisons: string;
  saveThisComparison: string;
  setNameReplaces: string;
  openSetA11y: (name: string) => string;
  deleteSetA11y: (name: string) => string;
  setTrimmed: (count: number) => string;
  setSaved: (name: string) => string;
  setUnavailable: string;
  trendNoData: string;
  trendChangeOver: (amount: string, days: number) => string;
  secondaryPriceA11y: (amount: string) => string;
  selectFuel: string;
  // Rankings
  yourMarket: string;
  rankOfEurope: (total: number) => string;
  rankOfFavorites: (total: number) => string;
  notRanked: (fuel: string) => string;
  notInFavorites: string;
  addToFavorites: string;
  removeFromFavorites: string;
  vsCheapest: (amount: string, country: string) => string;
  cheapestInScope: string;
  jumpToPosition: string;
  scopeLabel: string;
  orderCheapestFirst: string;
  orderExpensiveFirst: string;
  orderSwitchHint: string;
  orderLockedHint: string;
  ladderEurope: string;
  ladderFavorites: string;
  marketsInScope: (count: number) => string;
  rankRowA11y: (rank: number, total: number, country: string, price: string) => string;
  setAsMyMarket: string;
  addToCompare: string;
  inCompare: string;
  marketSet: (country: string) => string;
  addedToCompare: (country: string) => string;
  favoritesRankNote: string;
  notRankedUnverified: string;
  officialCeilingTitle: string;
  officialRuleTitle: string;
  officialInForce: (checked: string) => string;
  officialUnconfirmed: (kind: "ceiling" | "rule") => string;
  officialExpired: string;
  officialDiesel: string;
  officialPetrol: string;
  officialAll: (n: number) => string;
  officialEurPerLitre: (amount: string) => string;
  officialMeaning: string;
  officialDecision: (nr: string, date: string, from: string) => string;
  officialHistoricalNote: string;
  officialFill: (parts: string) => string;
  officialCeilingSource: string;
  officialRule: (date: string, retail: string, wholesale: string | null) => string;
  officialRuleMeaning: string;
  officialTemporary: string;
  officialRuleSource: string;
  // System messages
  alertSavedTitle: string;
  alertFiredTitle: string;
  alertFiredBody: (fuel: string, country: string, direction: "below" | "above", amount: string) => string;
  noEmailTitle: string;
  noEmailBody: (email: string) => string;
  storeUnavailableTitle: string;
  storeUnavailableBody: string;
  feedbackSubject: string;
  feedbackBody: string;
  countryName: (country: string) => string;
  trendMonth: string;
  trendAll: string;
  compareNoticesOnly: string;
  compareNoticesBody: string;
  laneNoticeNote: string;
  rankNoticeNote: string;
  excludedUnverified: (markets: string) => string;
  excludedNotices: (markets: string) => string;
  favoritesNeedComparable: string;
  alertRegionalNote: string;
  stationsSourceNote: (date: string | null) => string;
  alertChannelName: string;
  alertChannelDescription: string;
  tabHomeShort: string;
};

export const i18n: Record<Lang, TDict> = {
  en: {
    couldntLoad: "Couldn’t load data",
    tryAgain: "Try again",
    refresh: "Refresh",
    changeCountry: "Search",
    searchPlaceholder: "Search country…",
    close: "Close",
    selected: "Selected",

    gasoline95: "Gasoline 95",
    diesel: "Diesel",
    lpg: "LPG",

    source: "Source",
    open: "Open",


    stationsTitle: "Stations",
    rankingsTitle: "Rankings",

    compareTitle: "Compare",
    remove: "Remove",

    quickSwitch: "Quick switch",

    currency: "Currency",
    currencyLocal: "Local",


    lastUpdated: "Last updated",
    showingCached: "Showing cached data",

    stationsNearbyTitle: "Stations nearby",
    stationsNearbyGettingLocation: "Getting location…",
    stationsNearbyOpenNow: "Open now",
    stationsNearbyHoursUnknown: "Hours not listed",
    stationsTryWiderRadius: "Try a wider radius or refresh the station list.",
    quickSwitchEmpty: "Add favorites to switch countries in one tap.",
    unlockTitle: (m: number) => `Unlock bonus for ${m} min`,
    unlockStations: "Stations radius: unlock 30km + 50km",
    unlockCompare: "Compare: unlock up to 5 countries",
    unlockRankings: "Rankings: show most expensive too",
    watchVideo: "Watch video",
    continueWithout: "No thanks",
    rateTitle: "Enjoying the app?",
    rateBody: "A quick rating helps a lot and supports future updates.",
    rateNow: "Rate now",
    rateLater: "Not now",
    feedback: "Feedback",

    homeTitle: "Home",
    settingsTitle: "Settings",
    appearance: "Appearance",
    themeLight: "Light",
    themeDark: "Dark",


    scopeEurope: "Europe",
    rankingsFavoritesTitle: "Favorites ranking",
    addFavoritesToUseFavoritesRanking: "Add at least 2 favorites to use Favorites ranking.",
    locked: "Locked",

    aboutSection: "About",
    privacyPolicy: "Privacy Policy",
    privacyPolicySubtitle: "How your data is handled",
    termsOfUse: "Terms of Use",
    termsOfUseSubtitle: "Rules for using the app",
    shareApp: "Share App",
    shareAppSubtitle: "Tell your friends about Karburanti Sot",
    shareAppMessage: "Compare fuel prices across Albania and Europe with Karburanti Sot:",
    language: "Language",
    rateApp: "Rate App",
    rateAppSubtitle: "Rate us on Google Play",
    feedbackSubtitle: "Send us your thoughts",
    toastThemeLight: "Switched to light theme",
    toastThemeDark: "Switched to dark theme",
    toastLanguageChanged: "Language updated",
    toastCurrencyEUR: "Currency set to EUR",
    toastCurrencyLocal: "Currency set to local",
    toastRefreshing: "Refreshing data...",
    toastOpeningFeedback: "Opening feedback",
    toastOpeningStore: "Opening store",
    toastRewardsUnlocked: "Extra features unlocked",
    toastRewardsLater: "Maybe later",
    version: "Version",
    favorites: "Favorites",
    setNamePlaceholder: "Name",
    save: "Save",
    noSavedSets: "No saved sets yet.",
    spread: "Spread",
    current: "Current",
    searchAllCountries: "Search all countries",
    priceAlert: "Price alert",
    saveAlert: "Save alert",
    fxUnavailable: "FX unavailable",
    searchStations: "Search stations",
    stationSearchPlaceholder: "Search name or brand",
    filters: "Filters",
    favoriteOnly: "Favorites",
    directions: "Directions",
    withinRadius: (radius: number) => `Within ${radius} km`,
    noStationMatches: "No stations match these filters.",
    clearFilters: "Clear filters",
    selectedCountries: "Selected countries",
    trendComparison: "Price movement",
    trendMovedUp: (country: string) => `${country} rose the most in this period.`,
    trendMovedDown: (country: string) => `${country} fell the most in this period.`,
    trendHeldSteady: "Prices were broadly stable in this period.",
    saveTwoCountries: "Select at least two countries to save this set.",
    compareLimitHint: (n: number) => `Compare up to ${n} countries in this session.`,
    manageFavorites: "Manage favorites",
    preferences: "Preferences",
    dataHealth: "Data health",
    liveData: "Live data",
    cachedData: "Cached data",
    chooseLanguage: "Choose language",
    chooseCurrency: "Choose currency",
    lastSync: "Last sync",
    openSource: "Open source",
    appSupport: "Support & sharing",
    openSettings: "Open settings",
    locationPermissionDenied: "Location access is off",
    locationPermissionDeniedHint: "Enable location in device settings to find stations near you.",
    locationUnavailable: "We couldn’t find your position",
    locationUnavailableHint: "Move closer to a window or step outside for a better signal.",
    locationServicesOffTitle: "Device location is off",
    locationServicesOffHint: "Turn on Location, then return here. We’ll find nearby stations automatically.",
    browseCityTitle: "Where in Albania?",
    browseCityHint: "Tap a town or type its name. Distances start at the town centre.",
    searchTownPlaceholder: "Town or village name",
    noTownsFound: "No matching place in the offline Albania list.",
    findNearMe: "Find stations near me",
    reloadStations: "Reload stations",
    phoneLocation: "My location",
    closePlaces: "Close town search",
    locationSettings: "Open location settings",
    chooseTown: "Search by town in Albania",
    placeSource: (source: string) => `Place names: ${source}`,
    stationsAroundCity: (city: string) => `Stations around ${city}`,
    cityCenterDistanceNote: "Distances are from this approximate place centre, not your phone.",
    recentPositionNote: "Distances are from your last known location.",
    stationsLookupHint: "Looking for fuel stations in this area…",
    stationsGlobalLookupHint: "Searching mapped fuel stations worldwide. This may take longer outside Albania.",
    stationsGlobalSourceNote: "Outside Albania, station data comes from a public OpenStreetMap lookup and may be unavailable or incomplete. Distances are straight-line; these are not live pump prices. © OpenStreetMap contributors (ODbL).",
    stationsLoadError: "Check your internet connection, then reload the station list.",
    linkUnavailable: "This link is unavailable right now.",
    locationUsingPrevious: "Couldn’t get a new location. Still showing the previous search area.",
    regionExpired: "Notice expired · historical prices",
    regionNotice: "Dated official fuel notice",
    regionReported: "Reported retail ceilings",
    regionPetrol: "Petrol (grade unspecified)",
    regionGas: "Gas (type unspecified)",
    regionTripIntro: "Estimate your fuel budget from a dated regional price. Pump prices can differ.",
    adPrivacyChoices: "Advertising privacy choices",
    adPrivacyDetail: "Review or change your advertising consent",
    adOptionsUnavailable: "Advertising options are unavailable right now.",
    independentApp: "Karburanti Sot is an independent app and does not represent a government authority.",
    alertForegroundOnly: "Alert saved. Background checks are unavailable on this device right now.",
    alertSaveFailed: "Your alert change couldn’t be saved. Check your saved alerts and try again.",
    dataUnavailable: "Data unavailable",
    tripPlan: "Plan this trip",
    tripPlanA11y: "Plan a trip: go to the fuel cost estimate",
    tripKicker: "Trip estimate",
    tripTitle: "Fuel for the drive ahead",
    tripIntro: "Set the distance and your car's consumption. It uses the selected national reference price, not what one pump will charge.",
    tripDistance: "Distance",
    tripConsumption: "Consumption",
    tripPresets: "Common distances",
    tripPresetA11y: (km: number) => `Set distance to ${km} km`,
    tripLitres: "Fuel needed",
    tripCost: "Estimated fuel cost",
    tripBasis: "Price used",
    tripLastKnown: "Last known price, notice ended",
    tripInvalid: "Enter a distance up to 10,000 km and a consumption up to 100 L/100 km, both above zero.",
    tripNoPrice: (fuel: string, country: string) => `No ${fuel} reference price is reported for ${country}. Choose another fuel or market to see a cost.`,
    tripNoData: "Reference prices are not available right now, so no cost is shown.",
    tripSchematic: "Road positions are schematic, not a map.",
    tripWeb: "Multi-stop and return trips on karburantisot.com",
    tripWebA11y: "Open the full trip calculator on karburantisot.com with this trip",
    tripSceneA11y: (km: string) => `Illustrated road. The car has driven a schematic ${km}.`,
    journeyLiveRoute: "Fuel route",
    monthsShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    ordinalCheapest: (rank: number, total: number) => {
      const mod100 = rank % 100;
      const suffixes: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
      const suffix = mod100 >= 11 && mod100 <= 13 ? "th" : suffixes[rank % 10] ?? "th";
      return `${rank}${suffix} cheapest of ${total}`;
    },
    changeCountryA11y: (country: string) => `${country}, change country`,
    saveMarketA11y: (country: string) => `Save ${country} to your markets`,
    unsaveMarketA11y: (country: string) => `Remove ${country} from your markets`,
    pricesOf: (date: string) => `Prices of ${date}`,
    freshSynced: "synced",
    freshChecking: "checking for updates",
    freshStale: "no newer publication",
    sourceDateUnverified: "Source date unverified",
    offlineCopy: (saved: string) => `Offline copy · saved ${saved}`,
    refreshFailed: "Couldn’t refresh",
    loadingPrices: "Loading prices…",
    notReported: "Not reported",
    perLitre: "per litre",
    aboveEuropeBy: (amount: string) => `${amount} above Europe average`,
    belowEuropeBy: (amount: string) => `${amount} below Europe average`,
    atEuropeAverage: "At the Europe average",
    outsideEuropeRank: "Not part of the European ranking",
    weekChange: (amount: string) => `${amount} this week`,
    weekFlat: "Unchanged this week",
    localRateUnavailable: "Local rate unavailable · showing EUR",
    alertAction: "Alert",
    alertBelowShort: (amount: string) => `Below ${amount}`,
    alertAboveShort: (amount: string) => `Above ${amount}`,
    alertBelow: "Below",
    alertAbove: "Above",
    alertRuleBelow: "Notify me when the price drops below",
    alertRuleAbove: "Notify me when the price rises above",
    alertTargetLabel: "Target price, EUR per litre",
    alertNow: (amount: string) => `Now ${amount}`,
    alertInvalid: "Enter a price above zero.",
    alertPermissionDenied: "Notifications are off. Enable them in your phone settings to use price alerts.",
    shareAction: "Share",
    compareAction: "Compare",
    compareMarketA11y: (country: string) => `Compare ${country} with other markets`,
    savedMarkets: "Saved markets",
    savedMarketsEmpty: "Save the markets you drive through",
    addMarket: "Add market",
    marketPulse: "Market pulse",
    movement: (days: number) => `Movement · last ${days >= 14 ? `${Math.round(days / 7)} weeks` : `${days} days`}`,
    movementRange: (low: string, high: string) => `Range ${low} – ${high}`,
    movementMissing: "Price history isn’t available for this market yet.",
    positionInEurope: "Position in Europe",
    europeAverageIs: (amount: string) => `Europe average ${amount}`,
    cheapestShort: "Cheapest",
    dearestShort: "Dearest",
    lastSyncAt: (when: string) => `Last sync ${when}`,
    sourceIs: (source: string) => `Source: ${source}`,
    unlockExtras: "Unlock extras",
    extrasTitle: "Extras",
    extrasDetail: "Watch a short ad to unlock bonus features for 30 minutes",
    extrasActive: (minutes: number) => `Unlocked · ${minutes} min left`,
    nearestStation: "Nearest station",
    closestMatch: "Closest match",
    unnamedStation: "Fuel station",
    straightLine: "straight-line distance",
    hoursOpen24: "Open 24 hours",
    hoursClosedNow: "Closed now",
    hoursClosesAt: (time: string) => `closes ${time}`,
    hoursOpensAt: (time: string) => `opens ${time}`,
    hoursListedNote: "Based on listed opening hours",
    stationsWithin: (count: number, km: number) => `${count} ${count === 1 ? "station" : "stations"} within ${km} km`,
    stationsMatches: (count: number) => `${count} ${count === 1 ? "match" : "matches"}`,
    otherStations: "More nearby",
    stationsUpdatedAt: (time: string) => `Updated ${time}`,
    stationsSavedList: (time: string) => `Saved list from ${time}`,
    stationsLookingWithin: (km: number) => `Looking for stations within ${km} km…`,
    locationPrimerTitle: "Find fuel near you",
    locationPrimerBody: "Use your phone’s location anywhere in the world, or search in Albania without sharing your location.",
    stationsLoadFailedTitle: "Stations didn’t load",
    noStationsWithin: (km: number) => `No stations within ${km} km`,
    searchWithinKm: (km: number) => `Search within ${km} km`,
    filtersA11y: (active: number) => (active ? `Filters, ${active} active` : "Filters"),
    filterShow: "Show",
    openNowFilterDetail: "Hides stations without listed hours",
    favoriteFilterDetail: "Only stations you starred",
    searchRadius: "Search radius",
    radiusLockedDetail: "Unlock for 30 min with a short video",
    done: "Done",
    directionsTo: (name: string) => `Directions to ${name}`,
    saveStationA11y: (name: string) => `Save ${name} to favorites`,
    unsaveStationA11y: (name: string) => `Remove ${name} from favorites`,
    removeFilterA11y: (name: string) => `Remove filter: ${name}`,
    byListedHours: "according to listed hours",
    savedStation: "Saved",
    compareKicker: (fuel: string, count: number) => `${fuel} · ${count} ${count === 1 ? "market" : "markets"}`,
    cheapestIn: (country: string) => `${country} is cheapest`,
    costsMore: (country: string, amount: string) => `${country} costs ${amount} more per litre`,
    samePriceEverywhere: "Same price in every selected market",
    tankEstimate: (amount: string) => `≈ ${amount} more for a 50 L tank (estimate)`,
    addOneMore: "Add one more market to see the price gap.",
    addOneMoreNotices: "Add another EU market to see the price gap. Albania and Kosovo notices are listed separately.",
    compareEmptyTitle: "Compare fuel prices",
    compareEmptyBody: (max: number) => `Pick up to ${max} markets to see which is cheaper, by how much, and how prices are moving.`,
    quickPicks: "Quick picks",
    moreThanCheapest: (amount: string) => `${amount} more than the cheapest`,
    europeRank: (rank: number, total: number) => `#${rank} of ${total} in Europe`,
    noWeekData: "No weekly data",
    fuelNotReported: (fuel: string) => `${fuel} not reported`,
    removeMarketA11y: (country: string) => `Remove ${country} from comparison`,
    removedMarket: (country: string) => `${country} removed`,
    undo: "Undo",
    marketsCount: (count: number, max: number) => `${count} of ${max} markets`,
    unlockMoreMarkets: "Compare up to 5 markets",
    unlockMoreDetail: "Watch a short video to add 2 more slots for 30 min.",
    allSlotsUsed: (max: number) => `All ${max} slots in use`,
    hiddenMarkets: (count: number) =>
      `${count} saved ${count === 1 ? "market is" : "markets are"} hidden until extras are unlocked again.`,
    removeHidden: "Remove hidden",
    added: "Added",
    noCountryResults: "No countries match your search.",
    savedComparisons: "Saved comparisons",
    saveThisComparison: "Save this comparison",
    setNameReplaces: "A saved comparison with this name will be replaced.",
    openSetA11y: (name: string) => `Open ${name}`,
    deleteSetA11y: (name: string) => `Delete ${name}`,
    setTrimmed: (count: number) => `Opened the first ${count} markets`,
    setSaved: (name: string) => `Saved “${name}”`,
    setUnavailable: "None of these markets are in the current data.",
    trendNoData: "Not enough price history to compare movement yet.",
    trendChangeOver: (amount: string, days: number) => `${amount} over ${days >= 14 ? `${Math.round(days / 7)} weeks` : `${days} days`}`,
    secondaryPriceA11y: (amount: string) => `also ${amount}`,
    selectFuel: "Fuel type",
    yourMarket: "Your market",
    rankOfEurope: (total: number) => `of ${total} in Europe`,
    rankOfFavorites: (total: number) => `of ${total} favorites`,
    notRanked: (fuel: string) => `No ${fuel} price is reported here, so it has no rank.`,
    notInFavorites: "Not in your favorites, so it isn’t ranked here.",
    addToFavorites: "Add to favorites",
    removeFromFavorites: "Remove from favorites",
    vsCheapest: (amount: string, country: string) => `${amount} more than ${country}, the cheapest`,
    cheapestInScope: "Cheapest in this ranking",
    jumpToPosition: "Jump to my position",
    scopeLabel: "Ranking scope",
    orderCheapestFirst: "Cheapest first",
    orderExpensiveFirst: "Most expensive first",
    orderSwitchHint: "Reverses the order of the ladder",
    orderLockedHint: "Most expensive first unlocks for 30 min with a short video.",
    ladderEurope: "Europe ladder",
    ladderFavorites: "Favorites ladder",
    marketsInScope: (count: number) => `${count} ${count === 1 ? "market" : "markets"}`,
    rankRowA11y: (rank: number, total: number, country: string, price: string) => `Rank ${rank} of ${total}, ${country}, ${price} per litre`,
    setAsMyMarket: "Set as my market",
    addToCompare: "Add to compare",
    inCompare: "Already in compare",
    marketSet: (country: string) => `${country} is now your market`,
    addedToCompare: (country: string) => `${country} added to compare`,
    favoritesRankNote: "Ranked only among your favorites, not all of Europe.",
    officialCeilingTitle: "Official price ceiling",
    officialRuleTitle: "Official margin rule",
    officialInForce: (checked: string) => `In force · checked ${checked}`,
    officialUnconfirmed: (kind: "ceiling" | "rule") => kind === "rule" ? "Last published rule · validity not confirmed" : "Last published decision · validity not confirmed",
    officialExpired: "Expired",
    officialDiesel: "Diesel",
    officialPetrol: "Petrol",
    officialAll: (n: number) => `${n.toLocaleString("en-US")} ALL`,
    officialEurPerLitre: (amount: string) => `€${Number(amount).toFixed(2)}/L`,
    officialMeaning: "Maximum allowed retail price, not a guaranteed station price.",
    officialDecision: (nr: string, date: string, from: string) => `Transparency Board decision no. ${nr} of ${date}, effective ${from}.`,
    officialHistoricalNote: "We found no newer decision but could not confirm this one is still in force, so it is shown as a dated record.",
    officialFill: (parts: string) => `A 50 L fill at the ceiling costs at most ${parts}.`,
    officialCeilingSource: "Albanian Customs notice",
    officialRule: (date: string, retail: string, wholesale: string | null) => `Since ${date}, MINTI limits margins on transport fuels: retail prices may be at most ${retail} above the average supply price${wholesale ? `, wholesale at most ${wholesale}` : ""}.`,
    officialRuleMeaning: "That supply price is not published, so this rule is not a pump price and we do not turn it into one.",
    officialTemporary: "Announced as a temporary measure.",
    officialRuleSource: "MINTI announcement",
    notRankedUnverified: "Not ranked: the latest value could not be confirmed as current, so it is not compared with this week's readings.",
    alertSavedTitle: "Price alert saved",
    alertFiredTitle: "Fuel price alert",
    alertFiredBody: (fuel: string, country: string, direction: "below" | "above", amount: string) =>
      `${fuel} in ${country} is now ${direction === "below" ? "at or below" : "at or above"} ${amount}/L.`,
    noEmailTitle: "No email app found",
    noEmailBody: (email: string) => `Please send your feedback to ${email}.`,
    storeUnavailableTitle: "Couldn’t open the store",
    storeUnavailableBody: "Open Google Play and search for Karburanti Sot.",
    feedbackSubject: "Feedback for Karburanti Sot",
    feedbackBody: "Hi! I have feedback:\n\n",
    countryName: (country: string) => country,
    trendMonth: "Last month",
    trendAll: "All recorded",
    compareNoticesOnly: "Only dated notices selected",
    compareNoticesBody: "Albania and Kosovo publish dated price notices, not weekly averages, so they are listed below without a verdict. Add an EU market to compare.",
    laneNoticeNote: "Shown separately from EU weekly averages",
    rankNoticeNote: "Dated national notice, so it is shown separately and not ranked against EU weekly averages.",
    excludedUnverified: (markets: string) => `Not ranked: ${markets} (latest value not confirmed as current)`,
    excludedNotices: (markets: string) => `Shown separately: ${markets} (dated national notices, not weekly averages)`,
    favoritesNeedComparable: "Albania and Kosovo are shown separately, so add at least 2 favorites with EU weekly prices to use this ranking.",
    alertRegionalNote: "Albania and Kosovo alerts use dated price notices, so they are checked only while a notice is in effect.",
    stationsSourceNote: (date: string | null) =>
      `Albania OpenStreetMap station snapshot${date ? `: ${date}` : ""}. Coverage and listed hours may be incomplete. Distances are straight-line, not driving routes or live pump prices. © OpenStreetMap contributors (ODbL).`,
    alertChannelName: "Fuel price alerts",
    alertChannelDescription: "Price alerts for the markets you follow",
    tabHomeShort: "Home",
  },
  sq: {
    couldntLoad: "S’u arrit të ngarkohen të dhënat",
    tryAgain: "Provo përsëri",
    refresh: "Rifresko",
    changeCountry: "Kërko",
    searchPlaceholder: "Kërko shtet…",
    close: "Mbyll",
    selected: "Zgjedhur",

    gasoline95: "Benzinë 95",
    diesel: "Naftë",
    lpg: "LPG",

    source: "Burimi",
    open: "Hap",


    stationsTitle: "Pikat",
    rankingsTitle: "Renditja",

    compareTitle: "Krahaso",
    remove: "Hiqe",

    quickSwitch: "Ndërrim i shpejtë",

    currency: "Monedha",
    currencyLocal: "Vendase",


    lastUpdated: "Përditësuar",
    showingCached: "Po shfaqen të dhënat e ruajtura",

    stationsNearbyTitle: "Pikat e karburantit afër",
    stationsNearbyGettingLocation: "Po merret vendndodhja…",
    stationsNearbyOpenNow: "Hapur tani",
    stationsNearbyHoursUnknown: "Orari s’është i shënuar",
    stationsTryWiderRadius: "Provo një rreze më të gjerë ose rifresko listën.",
    quickSwitchEmpty: "Shto të preferuarat që t’i ndërroni shtetet me një prekje.",
    unlockTitle: (m: number) => `Zhblloko bonus për ${m} min`,
    unlockStations: "Rrezja e pikave: zhblloko 30km + 50km",
    unlockCompare: "Krahasimi: zhblloko deri në 5 shtete",
    unlockRankings: "Renditja: shfaq edhe më të shtrenjtat",
    watchVideo: "Shiko video",
    continueWithout: "Jo faleminderit",
    rateTitle: "Po të pëlqen aplikacioni?",
    rateBody: "Një vlerësim i shpejtë na ndihmon shumë dhe mbështet përditësimet.",
    rateNow: "Vlerëso tani",
    rateLater: "Jo tani",
    feedback: "Sugjerim",

    homeTitle: "Kryefaqja",
    settingsTitle: "Cilësimet",
    appearance: "Pamja",
    themeLight: "E çelët",
    themeDark: "E errët",


    scopeEurope: "Evropa",
    rankingsFavoritesTitle: "Renditja e të preferuarave",
    addFavoritesToUseFavoritesRanking: "Shto të paktën 2 të preferuara për këtë renditje.",
    locked: "E kyçur",

    aboutSection: "Rreth aplikacionit",
    privacyPolicy: "Politika e Privatësisë",
    privacyPolicySubtitle: "Si trajtohen të dhënat e tua",
    termsOfUse: "Kushtet e Përdorimit",
    termsOfUseSubtitle: "Rregullat e përdorimit të aplikacionit",
    shareApp: "Ndaje aplikacionin",
    shareAppSubtitle: "Tregoju miqve për Karburanti Sot",
    shareAppMessage: "Krahaso çmimet e karburanteve në Shqipëri dhe Evropë me Karburanti Sot:",
    language: "Gjuha",
    rateApp: "Vlerëso aplikacionin",
    rateAppSubtitle: "Vlerëso në Google Play",
    feedbackSubtitle: "Na dërgo mendimet e tua",
    toastThemeLight: "Kalove në temën e çelët",
    toastThemeDark: "Kalove në temën e errët",
    toastLanguageChanged: "Gjuha u përditësua",
    toastCurrencyEUR: "Monedha u vendos në EUR",
    toastCurrencyLocal: "Monedha u vendos në vendase",
    toastRefreshing: "Po rifreskohen të dhënat...",
    toastOpeningFeedback: "Po hapet feedback",
    toastOpeningStore: "Po hapet dyqani",
    toastRewardsUnlocked: "Veçoritë extra u zhbllokuan",
    toastRewardsLater: "Ndoshta më vonë",
    version: "Versioni",
    favorites: "Të preferuarat",
    setNamePlaceholder: "Emri",
    save: "Ruaj",
    noSavedSets: "Ende nuk ka grupe të ruajtura.",
    spread: "Diferenca",
    current: "Aktual",
    searchAllCountries: "Kërko të gjitha shtetet",
    priceAlert: "Alarm çmimi",
    saveAlert: "Ruaj alarmin",
    fxUnavailable: "Kursi s'disponohet",
    searchStations: "Kërko pika",
    stationSearchPlaceholder: "Kërko emër ose markë",
    filters: "Filtrat",
    favoriteOnly: "Të preferuarat",
    directions: "Udhëzimet",
    withinRadius: (radius: number) => `Brenda ${radius} km`,
    noStationMatches: "Asnjë pikë nuk përputhet me filtrat.",
    clearFilters: "Pastro filtrat",
    selectedCountries: "Shtetet e zgjedhura",
    trendComparison: "Lëvizja e çmimeve",
    trendMovedUp: (country: string) => `${country} u rrit më shumë në këtë periudhë.`,
    trendMovedDown: (country: string) => `${country} u ul më shumë në këtë periudhë.`,
    trendHeldSteady: "Çmimet mbetën përgjithësisht të qëndrueshme.",
    saveTwoCountries: "Zgjidh të paktën dy shtete për ta ruajtur grupin.",
    compareLimitHint: (n: number) => `Krahaso deri në ${n} shtete në këtë sesion.`,
    manageFavorites: "Menaxho të preferuarat",
    preferences: "Preferencat",
    dataHealth: "Gjendja e të dhënave",
    liveData: "Të dhëna live",
    cachedData: "Të dhëna nga memoria",
    chooseLanguage: "Zgjidh gjuhën",
    chooseCurrency: "Zgjidh monedhën",
    lastSync: "Sinkronizimi i fundit",
    openSource: "Hap burimin",
    appSupport: "Mbështetje & ndarje",
    openSettings: "Hap cilësimet",
    locationPermissionDenied: "Qasja në vendndodhje është çaktivizuar",
    locationPermissionDeniedHint: "Aktivizo vendndodhjen te cilësimet e pajisjes për të gjetur pikat pranë teje.",
    locationUnavailable: "Nuk e gjetëm vendndodhjen tënde",
    locationUnavailableHint: "Afrohu te një dritare ose dil jashtë për sinjal më të mirë.",
    locationServicesOffTitle: "Vendndodhja e pajisjes është fikur",
    locationServicesOffHint: "Aktivizo vendndodhjen dhe kthehu këtu. Pikat pranë teje do të shfaqen automatikisht.",
    browseCityTitle: "Ku në Shqipëri?",
    browseCityHint: "Prek një qytet ose shkruaj emrin. Largësitë maten nga qendra.",
    searchTownPlaceholder: "Emri i qytetit ose fshatit",
    noTownsFound: "Nuk u gjet vendbanim në listën vendore të Shqipërisë.",
    findNearMe: "Gjej pika pranë meje",
    reloadStations: "Ringarko pikat",
    phoneLocation: "Vendndodhja ime",
    closePlaces: "Mbyll kërkimin",
    locationSettings: "Hap cilësimet e vendndodhjes",
    chooseTown: "Kërko sipas qytetit në Shqipëri",
    placeSource: (source: string) => `Emrat e vendeve: ${source}`,
    stationsAroundCity: (city: string) => `Pikat rreth ${city}`,
    cityCenterDistanceNote: "Distancat janë nga qendra e përafërt e këtij vendbanimi, jo nga telefoni yt.",
    recentPositionNote: "Largësitë maten nga vendndodhja e fundit e njohur.",
    stationsLookupHint: "Po kërkojmë pika karburanti në këtë zonë…",
    stationsGlobalLookupHint: "Po kërkohen pika karburanti në hartën botërore. Jashtë Shqipërisë mund të zgjasë më shumë.",
    stationsGlobalSourceNote: "Jashtë Shqipërisë, të dhënat vijnë nga një kërkim publik OpenStreetMap dhe mund të mungojnë ose të jenë të paplota. Distancat janë në vijë ajrore; këto nuk janë çmime aktuale. © kontribuesit e OpenStreetMap (ODbL).",
    stationsLoadError: "Kontrollo lidhjen me internetin dhe ringarko listën e pikave.",
    linkUnavailable: "Kjo lidhje nuk është e disponueshme tani.",
    locationUsingPrevious: "Vendndodhja nuk u përditësua. Po shfaqet ende zona e kërkimit të mëparshëm.",
    regionExpired: "Njoftimi ka skaduar · çmime historike",
    regionNotice: "Njoftim zyrtar i datuar për karburantet",
    regionReported: "Çmime tavan të raportuara për pakicën",
    regionPetrol: "Benzinë (pa oktan të përcaktuar)",
    regionGas: "Gaz (pa lloj të përcaktuar)",
    regionTripIntro: "Vlerëso koston e udhëtimit me një çmim rajonal të datuar. Çmimet në pompë mund të ndryshojnë.",
    adPrivacyChoices: "Zgjedhjet e privatësisë për reklamat",
    adPrivacyDetail: "Shiko ose ndrysho pëlqimin për reklamat",
    adOptionsUnavailable: "Zgjedhjet për reklamat nuk janë të disponueshme tani.",
    independentApp: "Karburanti Sot është një aplikacion i pavarur dhe nuk përfaqëson asnjë autoritet shtetëror.",
    alertForegroundOnly: "Alarmi u ruajt. Kontrollet në sfond nuk janë të disponueshme në këtë pajisje tani.",
    alertSaveFailed: "Ndryshimi i alarmit nuk u ruajt. Kontrollo alarmet e ruajtura dhe provo sërish.",
    dataUnavailable: "Të dhënat nuk disponohen",
    tripPlan: "Planifiko udhëtimin",
    tripPlanA11y: "Planifiko një udhëtim: shko te vlerësimi i kostos së karburantit",
    tripKicker: "Vlerësim udhëtimi",
    tripTitle: "Karburanti për rrugën përpara",
    tripIntro: "Vendos distancën dhe konsumin e makinës. Përdoret çmimi orientues kombëtar i zgjedhur, jo ai që do të marrë një pompë e caktuar.",
    tripDistance: "Distanca",
    tripConsumption: "Konsumi",
    tripPresets: "Distanca të zakonshme",
    tripPresetA11y: (km: number) => `Vendos distancën ${km} km`,
    tripLitres: "Karburanti i nevojshëm",
    tripCost: "Kostoja e vlerësuar",
    tripBasis: "Çmimi i përdorur",
    tripLastKnown: "Çmimi i fundit i njohur, njoftimi ka mbaruar",
    tripInvalid: "Vendos një distancë deri në 10 000 km dhe një konsum deri në 100 L/100 km, të dyja mbi zero.",
    tripNoPrice: (fuel: string, country: string) => `Nuk raportohet çmim orientues për ${fuel} në ${country}. Zgjidh një karburant ose shtet tjetër për të parë koston.`,
    tripNoData: "Çmimet orientuese nuk janë të disponueshme tani, prandaj nuk shfaqet kosto.",
    tripSchematic: "Pozicionet në rrugë janë skematike, jo hartë.",
    tripWeb: "Udhëtime me disa ndalesa dhe vajtje-ardhje në karburantisot.com",
    tripWebA11y: "Hap llogaritësin e plotë të udhëtimit në karburantisot.com me këtë udhëtim",
    tripSceneA11y: (km: string) => `Rrugë e ilustruar. Makina ka përshkuar skematikisht ${km}.`,
    journeyLiveRoute: "Rruga e karburantit",
    monthsShort: ["jan", "shk", "mar", "pri", "maj", "qer", "korr", "gush", "sht", "tet", "nën", "dhj"],
    ordinalCheapest: (rank: number, total: number) => `Vendi ${rank} nga ${total} për çmim më të lirë`,
    changeCountryA11y: (country: string) => `${country}, ndrysho shtetin`,
    saveMarketA11y: (country: string) => `Ruaj ${country} te shtetet e tua`,
    unsaveMarketA11y: (country: string) => `Hiq ${country} nga shtetet e tua`,
    pricesOf: (date: string) => `Çmimet e ${date}`,
    freshSynced: "sinkronizuar",
    freshChecking: "po kontrollohet",
    freshStale: "pa publikim më të ri",
    sourceDateUnverified: "Data e burimit e paverifikuar",
    offlineCopy: (saved: string) => `Kopje offline · ruajtur ${saved}`,
    refreshFailed: "Rifreskimi dështoi",
    loadingPrices: "Po ngarkohen çmimet…",
    notReported: "Nuk raportohet",
    perLitre: "për litër",
    aboveEuropeBy: (amount: string) => `${amount} mbi mesataren evropiane`,
    belowEuropeBy: (amount: string) => `${amount} nën mesataren evropiane`,
    atEuropeAverage: "Në mesataren evropiane",
    outsideEuropeRank: "Jashtë renditjes evropiane",
    weekChange: (amount: string) => `${amount} këtë javë`,
    weekFlat: "E pandryshuar këtë javë",
    localRateUnavailable: "Kursi lokal mungon · në EUR",
    alertAction: "Alarm",
    alertBelowShort: (amount: string) => `Nën ${amount}`,
    alertAboveShort: (amount: string) => `Mbi ${amount}`,
    alertBelow: "Nën",
    alertAbove: "Mbi",
    alertRuleBelow: "Më njofto kur çmimi bie nën",
    alertRuleAbove: "Më njofto kur çmimi rritet mbi",
    alertTargetLabel: "Çmimi i synuar, EUR për litër",
    alertNow: (amount: string) => `Tani ${amount}`,
    alertInvalid: "Shkruaj një çmim mbi zero.",
    alertPermissionDenied: "Njoftimet janë çaktivizuar. Aktivizoji te cilësimet e telefonit për alarmet e çmimeve.",
    shareAction: "Shpërndaj",
    compareAction: "Krahaso",
    compareMarketA11y: (country: string) => `Krahaso ${country} me shtete të tjera`,
    savedMarkets: "Shtetet e ruajtura",
    savedMarketsEmpty: "Ruaj shtetet ku udhëton",
    addMarket: "Shto shtet",
    marketPulse: "Pulsi i çmimeve",
    movement: (days: number) => (days >= 14 ? `Lëvizja · ${Math.round(days / 7)} javët e fundit` : `Lëvizja · ${days} ditët e fundit`),
    movementRange: (low: string, high: string) => `Intervali ${low} – ${high}`,
    movementMissing: "Historiku i çmimeve nuk disponohet ende për këtë shtet.",
    positionInEurope: "Pozicioni në Evropë",
    europeAverageIs: (amount: string) => `Mesatarja evropiane ${amount}`,
    cheapestShort: "Më i liri",
    dearestShort: "Më i shtrenjti",
    lastSyncAt: (when: string) => `Sinkronizimi i fundit ${when}`,
    sourceIs: (source: string) => `Burimi: ${source}`,
    unlockExtras: "Zhblloko shtesat",
    extrasTitle: "Shtesat",
    extrasDetail: "Shiko një reklamë të shkurtër për të zhbllokuar veçori shtesë për 30 minuta",
    extrasActive: (minutes: number) => `Zhbllokuar · ${minutes} min mbetur`,
    nearestStation: "Pika më e afërt",
    closestMatch: "Përputhja më e afërt",
    unnamedStation: "Pikë karburanti",
    straightLine: "distancë në vijë ajrore",
    hoursOpen24: "Hapur 24 orë",
    hoursClosedNow: "Mbyllur tani",
    hoursClosesAt: (time: string) => `mbyllet në ${time}`,
    hoursOpensAt: (time: string) => `hapet në ${time}`,
    hoursListedNote: "Sipas orarit të shënuar",
    stationsWithin: (count: number, km: number) => `${count} ${count === 1 ? "pikë" : "pika"} brenda ${km} km`,
    stationsMatches: (count: number) => `${count} ${count === 1 ? "rezultat" : "rezultate"}`,
    otherStations: "Të tjera afër",
    stationsUpdatedAt: (time: string) => `Përditësuar ${time}`,
    stationsSavedList: (time: string) => `Lista e ruajtur nga ${time}`,
    stationsLookingWithin: (km: number) => `Po kërkojmë pika brenda ${km} km…`,
    locationPrimerTitle: "Gjej karburant pranë teje",
    locationPrimerBody: "Përdor vendndodhjen e telefonit kudo në botë ose kërko në Shqipëri pa e ndarë vendndodhjen.",
    stationsLoadFailedTitle: "Pikat nuk u ngarkuan",
    noStationsWithin: (km: number) => `Asnjë pikë brenda ${km} km`,
    searchWithinKm: (km: number) => `Kërko brenda ${km} km`,
    filtersA11y: (active: number) => (active ? `Filtrat, ${active} aktivë` : "Filtrat"),
    filterShow: "Shfaq",
    openNowFilterDetail: "Fsheh pikat pa orar të shënuar",
    favoriteFilterDetail: "Vetëm pikat me yll",
    searchRadius: "Rrezja e kërkimit",
    radiusLockedDetail: "Zhblloko për 30 min me një video të shkurtër",
    done: "U krye",
    directionsTo: (name: string) => `Udhëzime për te ${name}`,
    saveStationA11y: (name: string) => `Ruaj ${name} te të preferuarat`,
    unsaveStationA11y: (name: string) => `Hiq ${name} nga të preferuarat`,
    removeFilterA11y: (name: string) => `Hiq filtrin: ${name}`,
    byListedHours: "sipas orarit të shënuar",
    savedStation: "E ruajtur",
    compareKicker: (fuel: string, count: number) => `${fuel} · ${count} ${count === 1 ? "shtet" : "shtete"}`,
    cheapestIn: (country: string) => `${country} ka çmimin më të ulët`,
    costsMore: (country: string, amount: string) => `${country} kushton ${amount} më shumë për litër`,
    samePriceEverywhere: "I njëjti çmim në të gjitha shtetet e zgjedhura",
    tankEstimate: (amount: string) => `≈ ${amount} më shumë për një depozitë 50 L (vlerësim)`,
    addOneMore: "Shto edhe një shtet për të parë diferencën e çmimit.",
    addOneMoreNotices: "Shto një shtet tjetër të BE-së për të parë diferencën e çmimit. Njoftimet e Shqipërisë dhe Kosovës renditen veçmas.",
    compareEmptyTitle: "Krahaso çmimet e karburantit",
    compareEmptyBody: (max: number) => `Zgjidh deri në ${max} shtete për të parë cili është më i lirë, sa më i lirë dhe si lëvizin çmimet.`,
    quickPicks: "Zgjedhje të shpejta",
    moreThanCheapest: (amount: string) => `${amount} më shumë se më i liri`,
    europeRank: (rank: number, total: number) => `#${rank} nga ${total} në Evropë`,
    noWeekData: "Pa të dhëna javore",
    fuelNotReported: (fuel: string) => `${fuel} nuk raportohet`,
    removeMarketA11y: (country: string) => `Hiq ${country} nga krahasimi`,
    removedMarket: (country: string) => `${country} u hoq`,
    undo: "Zhbëj",
    marketsCount: (count: number, max: number) => `${count} nga ${max} shtete`,
    unlockMoreMarkets: "Krahaso deri në 5 shtete",
    unlockMoreDetail: "Shiko një video të shkurtër për 2 vende më shumë për 30 min.",
    allSlotsUsed: (max: number) => `Të ${max} vendet janë në përdorim`,
    hiddenMarkets: (count: number) =>
      count === 1
        ? "1 shtet i ruajtur është i fshehur derisa të zhbllokohen sërish shtesat."
        : `${count} shtete të ruajtura janë të fshehura derisa të zhbllokohen sërish shtesat.`,
    removeHidden: "Hiq të fshehurat",
    added: "Shtuar",
    noCountryResults: "Asnjë shtet nuk përputhet me kërkimin.",
    savedComparisons: "Krahasimet e ruajtura",
    saveThisComparison: "Ruaj këtë krahasim",
    setNameReplaces: "Krahasimi i ruajtur me këtë emër do të zëvendësohet.",
    openSetA11y: (name: string) => `Hap ${name}`,
    deleteSetA11y: (name: string) => `Fshi ${name}`,
    setTrimmed: (count: number) => `U hapën ${count} shtetet e para`,
    setSaved: (name: string) => `U ruajt “${name}”`,
    setUnavailable: "Asnjë nga këto shtete nuk është në të dhënat aktuale.",
    trendNoData: "Ende s’ka histori të mjaftueshme çmimesh për të krahasuar lëvizjen.",
    trendChangeOver: (amount: string, days: number) => `${amount} në ${days >= 14 ? `${Math.round(days / 7)} javë` : `${days} ditë`}`,
    secondaryPriceA11y: (amount: string) => `gjithashtu ${amount}`,
    selectFuel: "Lloji i karburantit",
    yourMarket: "Shteti yt",
    rankOfEurope: (total: number) => `nga ${total} në Evropë`,
    rankOfFavorites: (total: number) => `nga ${total} të preferuarat`,
    notRanked: (fuel: string) => `Këtu nuk raportohet çmim për ${fuel}, ndaj s’ka renditje.`,
    notInFavorites: "Nuk është te të preferuarat, ndaj nuk renditet këtu.",
    addToFavorites: "Shto te të preferuarat",
    removeFromFavorites: "Hiq nga të preferuarat",
    vsCheapest: (amount: string, country: string) => `${amount} më shumë se ${country}, më i liri`,
    cheapestInScope: "Më i liri në këtë renditje",
    jumpToPosition: "Shko te pozicioni im",
    scopeLabel: "Fusha e renditjes",
    orderCheapestFirst: "Më të lirat së pari",
    orderExpensiveFirst: "Më të shtrenjtat së pari",
    orderSwitchHint: "Kthen renditjen e shkallës",
    orderLockedHint: "“Më të shtrenjtat së pari” zhbllokohet për 30 min me një video të shkurtër.",
    ladderEurope: "Shkalla e Evropës",
    ladderFavorites: "Shkalla e të preferuarave",
    marketsInScope: (count: number) => `${count} ${count === 1 ? "shtet" : "shtete"}`,
    rankRowA11y: (rank: number, total: number, country: string, price: string) => `Vendi ${rank} nga ${total}, ${country}, ${price} për litër`,
    setAsMyMarket: "Vendose si shtetin tim",
    addToCompare: "Shto te krahasimi",
    inCompare: "Është tashmë në krahasim",
    marketSet: (country: string) => `${country} është tani shteti yt`,
    addedToCompare: (country: string) => `${country} u shtua te krahasimi`,
    favoritesRankNote: "Renditur vetëm mes të preferuarave, jo në gjithë Evropën.",
    officialCeilingTitle: "Çmimi tavan zyrtar",
    officialRuleTitle: "Rregulli zyrtar i marzhit",
    officialInForce: (checked: string) => `Në fuqi · kontrolluar më ${checked}`,
    officialUnconfirmed: (kind: "ceiling" | "rule") => kind === "rule" ? "Rregulli i fundit i publikuar · vlefshmëria e pakonfirmuar" : "Vendimi i fundit i publikuar · vlefshmëria e pakonfirmuar",
    officialExpired: "I skaduar",
    officialDiesel: "Nafta",
    officialPetrol: "Benzina",
    officialAll: (n: number) => `${n.toLocaleString("en-US").replace(/,/g, "\u00a0")} lekë`,
    officialEurPerLitre: (amount: string) => `${Number(amount).toFixed(2).replace(".", ",")} €/L`,
    officialMeaning: "Çmimi maksimal i lejuar me pakicë, jo çmim i garantuar në stacion.",
    officialDecision: (nr: string, date: string, from: string) => `Vendimi nr. ${nr} i Bordit të Transparencës, datë ${date}, në fuqi nga ${from}.`,
    officialHistoricalNote: "Nuk gjetëm vendim më të ri, por nuk mund të konfirmojmë që ky është ende në fuqi, prandaj paraqitet si regjistrim i datuar.",
    officialFill: (parts: string) => `Një furnizim prej 50 L me çmimin tavan kushton jo më shumë se ${parts}.`,
    officialCeilingSource: "Njoftimi i Doganave",
    officialRule: (date: string, retail: string, wholesale: string | null) => `Që nga ${date}, MINTI kufizon marzhin për karburantet e transportit: çmimi me pakicë mund të jetë deri në ${retail} mbi çmimin mesatar të furnizimit${wholesale ? `, me shumicë deri në ${wholesale}` : ""}.`,
    officialRuleMeaning: "Ky çmim furnizimi nuk publikohet, prandaj rregulli nuk është çmim në pompë dhe nuk e kthejmë në një të tillë.",
    officialTemporary: "Shpallur si masë e përkohshme.",
    officialRuleSource: "Njoftimi i MINTI",
    notRankedUnverified: "Jashtë renditjes: vlera e fundit nuk u konfirmua si aktuale, prandaj nuk krahasohet me leximet e kësaj jave.",
    alertSavedTitle: "Alarmi i çmimit u ruajt",
    alertFiredTitle: "Alarm për çmimin e karburantit",
    alertFiredBody: (fuel: string, country: string, direction: "below" | "above", amount: string) =>
      `${fuel} në ${country} tani është ${direction === "below" ? "në ose nën" : "në ose mbi"} ${amount}/L.`,
    noEmailTitle: "Nuk u gjet aplikacion email-i",
    noEmailBody: (email: string) => `Të lutem dërgoje komentin te ${email}.`,
    storeUnavailableTitle: "Dyqani nuk u hap",
    storeUnavailableBody: "Hap Google Play dhe kërko Karburanti Sot.",
    feedbackSubject: "Koment për Karburanti Sot",
    feedbackBody: "Përshëndetje! Kam një koment:\n\n",
    countryName: (country: string) => countryName(country, "sq"),
    trendMonth: "Muaji i fundit",
    trendAll: "Gjithë periudha",
    compareNoticesOnly: "Janë zgjedhur vetëm njoftime të datuara",
    compareNoticesBody: "Shqipëria dhe Kosova publikojnë njoftime çmimesh të datuara, jo mesatare javore, prandaj renditen më poshtë pa krahasim. Shto një shtet të BE-së për ta krahasuar.",
    laneNoticeNote: "Shfaqet veçmas nga mesataret javore të BE-së",
    rankNoticeNote: "Njoftim kombëtar i datuar, prandaj shfaqet veçmas dhe nuk renditet me mesataret javore të BE-së.",
    excludedUnverified: (markets: string) => `Jashtë renditjes: ${markets} (vlera e fundit nuk u konfirmua si aktuale)`,
    excludedNotices: (markets: string) => `Shfaqen veçmas: ${markets} (njoftime kombëtare të datuara, jo mesatare javore)`,
    favoritesNeedComparable: "Shqipëria dhe Kosova shfaqen veçmas, prandaj shto të paktën 2 të preferuara me çmime javore të BE-së për këtë renditje.",
    alertRegionalNote: "Alarmet për Shqipërinë dhe Kosovën përdorin njoftime çmimesh të datuara, prandaj kontrollohen vetëm kur një njoftim është në fuqi.",
    stationsSourceNote: (date: string | null) =>
      `Regjistri i pikave OpenStreetMap për Shqipërinë${date ? `: ${date}` : ""}. Mbulimi dhe oraret mund të jenë të paplota. Distancat janë në vijë ajrore, jo itinerare ose çmime aktuale në pompë. © kontribuesit e OpenStreetMap (ODbL).`,
    alertChannelName: "Alarmet e çmimeve të karburantit",
    alertChannelDescription: "Alarmet e çmimeve për shtetet që ndjek",
    tabHomeShort: "Kreu",
  },
};
