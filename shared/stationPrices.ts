export const stationSource = "https://www.prix-carburants.gouv.fr/rubrique/opendata/";
export const stationLicence = "https://github.com/etalab/licence-ouverte/blob/master/open-licence.md";
export const stationGrades = ["Gazole", "SP95", "E10", "SP98", "E85", "GPLc"] as const;
export type Grade = typeof stationGrades[number];
export type Center = { lat: number; lon: number };
export type Reading = { grade: Grade; eur: string; observedAt: string };
export type PricedStation = Center & { id: string; address: string; city: string; prices: Reading[] };
export type Manifest = { schema: "karburanti.station-retail.v1"; country: "FR"; currency: "EUR"; unit: "litre"; version: string; checkedAt: string; cells: string[] };
export const frenchPlaces = [
  { name: "Paris", lat: 48.8566, lon: 2.3522 }, { name: "Lyon", lat: 45.7578, lon: 4.832 }, { name: "Marseille", lat: 43.2965, lon: 5.3698 },
  { name: "Lille", lat: 50.6292, lon: 3.0573 }, { name: "Strasbourg", lat: 48.5734, lon: 7.7521 }, { name: "Nice", lat: 43.7102, lon: 7.262 },
  { name: "Bordeaux", lat: 44.8378, lon: -0.5792 }, { name: "Toulouse", lat: 43.6047, lon: 1.4442 },
];
const DAY = 86400000;
export const coveredArea = ({ lat, lon }: Center) => lat >= 41 && lat < 52 && lon >= -6 && lon < 10;
export const cellKey = ({ lat, lon }: Center) => `${Math.floor(lat * 4)}_${Math.floor(lon * 4)}`;
export const validMoney = (value: unknown): value is string => typeof value === "string" && /^\d{1,2}(\.\d{1,3})?$/.test(value) && +value >= .1 && +value <= 5;
const instant = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().replace(".000Z", "Z") === value.replace(".000Z", "Z");
export const eligible = (reading: Reading, now = Date.now()) => {
  const age = now - Date.parse(reading.observedAt);
  return age >= 0 && age <= 3 * DAY;
};
export function cellsFor(center: Center, radiusM: number) {
  if (!coveredArea(center) || !Number.isFinite(radiusM) || radiusM <= 0 || radiusM > 50000) return [];
  const dy = radiusM / 110000;
  const dx = dy / Math.cos((Math.abs(center.lat) + dy) * Math.PI / 180);
  const keys = [];
  for (let y = Math.floor((center.lat - dy) * 4); y <= Math.floor((center.lat + dy) * 4); y++)
    for (let x = Math.floor((center.lon - dx) * 4); x <= Math.floor((center.lon + dx) * 4); x++) keys.push(`${y}_${x}`);
  return keys;
}
export function distanceKm(a: Center, b: Center) {
  const rad = Math.PI / 180;
  const h = Math.sin((a.lat - b.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lon - b.lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function stationManifestIsValid(value: unknown): value is Manifest {
  const m = value as Manifest | null;
  return !!m && m.schema === "karburanti.station-retail.v1" && m.country === "FR" && m.currency === "EUR" && m.unit === "litre" &&
    /^[a-f0-9]{64}$/.test(m.version) && instant(m.checkedAt) && Array.isArray(m.cells) && m.cells.length > 0 && m.cells.length < 3000 &&
    new Set(m.cells).size === m.cells.length && m.cells.every(key => typeof key === "string" && /^\d{3}_-?\d{1,2}$/.test(key));
}
export function stationTileIsValid(value: unknown, key: string): value is PricedStation[] {
  return Array.isArray(value) && value.length <= 1500 && value.every((s: PricedStation) =>
    s && /^fr-prix-carburants:\d{1,12}$/.test(s.id) && typeof s.address === "string" && typeof s.city === "string" &&
    typeof s.lat === "number" && typeof s.lon === "number" && coveredArea(s) && cellKey(s) === key &&
    Array.isArray(s.prices) && s.prices.length <= stationGrades.length &&
    new Set(s.prices.map(p => p?.grade)).size === s.prices.length &&
    s.prices.every(p => p && stationGrades.includes(p.grade) && validMoney(p.eur) && instant(p.observedAt)));
}
export type StationSearch = { status: "unavailable" | "outside" } | {
  status: "ok"; checkedAt: string; stations: (PricedStation & { km: number })[]; cached: boolean;
};
export function stationQuery(base: string, fetcher = fetch, clock = Date.now) {
  const tiles = new Map<string, PricedStation[]>();
  const results = new Map<string, Extract<StationSearch, { status: "ok" }>>();
  let pointer: { manifest: Manifest; cells: Set<string>; expires: number } | undefined;
  async function json(url: string, signal: AbortSignal) {
    const response = await fetcher(url, { signal });
    if (!response.ok) throw new Error(String(response.status));
    if (Number(response.headers.get("content-length")) > 800000) throw new Error("oversized station asset");
    const body = await response.text();
    if (body.length > 800000) throw new Error("oversized station asset");
    return JSON.parse(body) as unknown;
  }
  return async (center: Center, radius: number, signal?: AbortSignal): Promise<StationSearch> => {
    const cells = cellsFor(center, radius);
    if (!cells.length) return { status: "outside" };
    const searchKey = `${center.lat},${center.lon},${radius}`;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    const timer = setTimeout(abort, 8000);
    try {
      const now = clock();
      let current = pointer && pointer.expires > now ? pointer : undefined;
      if (!current) {
        const value = await json(`${base}/latest.json`, controller.signal);
        if (!stationManifestIsValid(value) || Date.parse(value.checkedAt) > now || now - Date.parse(value.checkedAt) > 7 * DAY) throw new Error("invalid manifest");
        current = { manifest: value, cells: new Set(value.cells), expires: now + 15 * 60000 };
        pointer = current;
      }
      const { version, checkedAt } = current.manifest;
      const keys = cells.filter(key => current.cells.has(key));
      const found: PricedStation[][] = [];
      for (let i = 0; i < keys.length; i += 4) {
        found.push(...await Promise.all(keys.slice(i, i + 4).map(async key => {
          const path = `${version}/${key}.json`;
          const existing = tiles.get(path);
          if (existing) return existing;
          const value = await json(`${base}/${path}`, controller.signal);
          if (!stationTileIsValid(value, key)) throw new Error("invalid tile");
          if (tiles.size >= 48) tiles.delete(tiles.keys().next().value!);
          tiles.set(path, value);
          return value;
        })));
      }
      const stations = [...new Map(found.flat().map(s => [s.id, s])).values()]
        .map(s => ({ ...s, km: distanceKm(center, s) })).filter(s => s.km * 1000 <= radius)
        .sort((a, b) => a.km - b.km || a.id.localeCompare(b.id));
      const result = { status: "ok" as const, checkedAt, stations, cached: false };
      if (results.size >= 8) results.delete(results.keys().next().value!);
      results.set(searchKey, result);
      return result;
    } catch {
      controller.abort();
      const previous = results.get(searchKey);
      return !signal?.aborted && previous && clock() - Date.parse(previous.checkedAt) <= 7 * DAY
        ? { ...previous, cached: true } : { status: "unavailable" };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  };
}

export function trueSavings(baseline: number, candidate: number, litres: number, km: number, consumption: number, travel: number) {
  if (![baseline, candidate, litres, km, consumption, travel].every(Number.isFinite) ||
      [baseline, candidate, travel].some(p => p < .1 || p > 5) || litres <= 0 || litres > 500 ||
      km < 0 || km > 1000 || consumption <= 0 || consumption > 100) return null;
  const gross = (Math.round(baseline * 1000) - Math.round(candidate * 1000)) * litres / 1000;
  const perKm = consumption / 100 * travel;
  const extraFuelCost = km * perKm;
  return { net: gross - extraFuelCost, extraFuelCost, breakEvenKm: gross > 0 ? gross / perKm : null };
}
export function decimalInput(value: string) {
  return /^\d+(?:[.,]\d+)?$/.test(value.trim()) ? Number(value.trim().replace(",", ".")) : NaN;
}
export function pricedRows(result: StationSearch | null, grade: Grade, sort: "distance" | "price", now = Date.now()) {
  if (result?.status !== "ok") return [];
  const rows = result.stations.map(station => {
    const reading = station.prices.find(p => p.grade === grade);
    return { ...station, reading, comparable: !result.cached && !!reading && eligible(reading, now) };
  });
  if (sort === "price") rows.sort((a,b) => Number(b.comparable) - Number(a.comparable) ||
    (a.comparable && b.comparable ? +a.reading!.eur - +b.reading!.eur : 0) || a.km - b.km || a.id.localeCompare(b.id));
  return rows;
}

export const pilotCopy = {
  en: {
    title: "Station prices in France", locationOnly: "This search uses the station map. Station prices are available in the France pilot where the feed has coverage.",
    intro: "Compare reported pump prices in metropolitan France. Coverage can vary. Distances are straight-line, and service type and opening status are unverified.",
    gps: "Use search location", place: "French city or search location", grade: "Fuel grade", sort: "Sort results",
    nearest: "Nearest first", cheapest: "Lowest recent price first", older: "Older reading", missing: "Price unavailable",
    unavailable: "Station prices are unavailable. You can still use the station map.", cached: "Saved results. Price sorting and savings estimates are paused.",
    empty: "No pilot stations in this search radius.", loading: "Loading station prices…", more: "Show more",
    source: "French Ministry of the Economy · Licence Ouverte 2.0", checked: "Feed checked", observed: "Reported", retry: "Retry price search",
    savings: "True Savings", baseline: "Baseline: nearest station with a recent price for this grade",
    candidate: "Compare with", litres: "Planned litres", distance: "Total extra driving (km)", consumption: "Consumption (L/100 km)",
    travel: "Fuel used for driving (EUR/L)", net: "Estimated net saving", breakEven: "Break-even extra distance",
    limits: "Enter total extra driving, including the return leg if needed. Time and tolls are excluded. Confirm the pump price before driving.",
    invalid: "Enter valid amounts to estimate the saving.", noGap: "No positive break-even distance", favorite: "Save station", unfavorite: "Remove saved station",
  },
  sq: {
    title: "Çmimet në stacionet e Francës", locationOnly: "Ky kërkim përdor hartën e stacioneve. Çmimet në stacione ofrohen në pilotin francez, aty ku ka mbulim.",
    intro: "Krahasoni çmimet e raportuara në pompa në Francën metropolitane. Mbulimi mund të ndryshojë. Distancat janë në vijë të drejtë. Lloji i shërbimit dhe gjendja e hapjes nuk janë verifikuar.",
    gps: "Përdor vendndodhjen e kërkimit", place: "Qytet francez ose vendndodhja e kërkimit", grade: "Lloji i karburantit", sort: "Rendit rezultatet",
    nearest: "Më të afërtat së pari", cheapest: "Çmimet e fundit nga më i ulëti", older: "Vlerë më e vjetër", missing: "Çmimi nuk disponohet",
    unavailable: "Çmimet në stacione nuk disponohen. Mund të përdorni ende hartën.", cached: "Rezultate të ruajtura. Renditja sipas çmimit dhe llogaritja e kursimit janë pezull.",
    empty: "Nuk ka stacione të pilotit brenda kësaj rrezeje.", loading: "Po ngarkohen çmimet në stacione…", more: "Shfaq më shumë",
    source: "Ministria e Ekonomisë e Francës · Licence Ouverte 2.0", checked: "Burimi u kontrollua", observed: "Raportuar", retry: "Provo përsëri kërkimin",
    savings: "Kursimi neto", baseline: "Baza: stacioni më i afërt me çmim të fundit për këtë karburant",
    candidate: "Krahaso me", litres: "Litrat e planifikuar", distance: "Rruga shtesë gjithsej (km)", consumption: "Konsumi (L/100 km)",
    travel: "Karburanti për rrugën (EUR/L)", net: "Kursimi neto i vlerësuar", breakEven: "Distanca shtesë pa humbje",
    limits: "Vendosni rrugën shtesë gjithsej, edhe kthimin nëse nevojitet. Koha dhe tarifat rrugore nuk përfshihen. Kontrolloni çmimin në pompë para nisjes.",
    invalid: "Vendosni vlera të vlefshme për të llogaritur kursimin.", noGap: "Nuk ka distancë pozitive pa humbje", favorite: "Ruaj stacionin", unfavorite: "Hiq stacionin e ruajtur",
  },
};
export const stationDisplayNumber = (n: number, digits: number, lang: "en" | "sq") =>
  lang === "sq" ? n.toFixed(digits).replace(".", ",") : n.toFixed(digits);
