import { load } from "cheerio";
import { coveredArea, stationGrades, validMoney, type Grade, type PricedStation, type Reading } from "../../shared/stationPrices";
import { unzipEntries } from "./euOilBulletin";

const file = "PrixCarburants_instantane.xml";
const parisClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

// Reject both nonexistent spring times and ambiguous autumn times.
export function frenchTimestamp(local: string) {
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(local)) return null;
  const nominal = Date.parse(local.replace(" ", "T") + "Z");
  if (!Number.isFinite(nominal)) return null;
  const matches = [1, 2].map(hours => new Date(nominal - hours * 3600000))
    .filter(date => parisClock.format(date) === local);
  return matches.length === 1 ? matches[0].toISOString() : null;
}

export function parseFranceXml(xml: string, now = Date.now()) {
  const $ = load(xml, { xml: true });
  const stations: PricedStation[] = [];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  let rejected = 0;
  $("pdv_liste > pdv").each((_, el) => {
    const node = $(el);
    const rawId = node.attr("id") ?? "";
    const rawLat = node.attr("latitude") ?? "";
    const rawLon = node.attr("longitude") ?? "";
    const lat = Number(rawLat) / 100000;
    const lon = Number(rawLon) / 100000;
    if (!/^\d{1,12}$/.test(rawId) || !/^-?\d+(?:\.\d+)?$/.test(rawLat) || !/^-?\d+(?:\.\d+)?$/.test(rawLon) || !coveredArea({ lat, lon })) return;
    const id = `fr-prix-carburants:${rawId}`;
    if (seen.has(id)) { duplicates.add(id); return; }
    seen.add(id);
    const prices = new Map<Grade, Reading>();
    const conflicted = new Set<Grade>();
    const unavailable = new Set(node.children("rupture, fermeture").toArray().map(e => $(e).attr("nom")));
    if (node.children("fermeture").length) return;
    node.children("prix").each((_, p) => {
      const price = $(p);
      const grade = price.attr("nom") as Grade;
      if (!stationGrades.includes(grade) || unavailable.has(grade)) return;
      const eur = price.attr("valeur");
      const observedAt = frenchTimestamp(price.attr("maj") ?? "");
      if (!validMoney(eur) || !observedAt || Date.parse(observedAt) > now) { rejected++; return; }
      if (prices.has(grade)) { conflicted.add(grade); rejected++; return; }
      prices.set(grade, { grade, eur, observedAt });
    });
    const address = node.children("adresse").first().text().trim();
    const city = node.children("ville").first().text().trim();
    if (!address || !city || address.length > 250 || city.length > 150) return;
    stations.push({ id, address, city, lat, lon, prices: [...prices.values()].filter(p => !conflicted.has(p.grade)).sort((a,b) => a.grade.localeCompare(b.grade)) });
  });
  return { stations: stations.filter(s => !duplicates.has(s.id)).sort((a,b) => a.id.localeCompare(b.id)), rejected, duplicates: duplicates.size };
}

export function parseFranceZip(buffer: Buffer, now = Date.now()) {
  return parseFranceXml(unzipEntries(buffer, [file], 20_000_000, "latin1")[file], now);
}
