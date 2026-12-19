import { closedAlbaniaNotice } from "../../../shared/albaniaBoard";
import type { RegionalNotice, RegionalFuel } from "../../../ingest/v2/regional";

export function monthlyBudget(km: number, consumption: number, price: number) {
  if (![km, consumption, price].every(n => Number.isFinite(n) && n > 0) || km > 100000 || consumption > 100 || price > 10000) return null;
  const litres = km * consumption / 100;
  return { litres, cost: litres * price };
}

export type Watch = { market: "AL" | "XK"; fuel: RegionalFuel; below: number };
export function validWatch(rule: Watch | null): rule is Watch {
  return !!rule && ["AL","XK"].includes(rule.market) && ["diesel","gasoline","gasoline95","lpg","gas"].includes(rule.fuel)
    && Number.isFinite(rule.below) && rule.below > 0 && rule.below <= (rule.market === "AL" ? 1000 : 10);
}

export function matchWatch(rule: Watch, rows: RegionalNotice[], now = new Date()) {
  if (!validWatch(rule)) return null;
  const zone = "Europe/Tirane";
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
  const time = new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(now);
  const row = rows.filter(r => r.market === rule.market && (r.date < day || (r.date === day && (!r.time || r.time <= time))))
    .sort((a,b) => b.date.localeCompare(a.date) || a.tier.localeCompare(b.tier) || (b.time ?? "").localeCompare(a.time ?? ""))[0];
  if (!row || row.currency !== (rule.market === "AL" ? "ALL" : "EUR") || row.scope !== "retail" || row.unit !== "L") return null;
  if (row.market === "AL" && closedAlbaniaNotice(row.date, day)) return null;
  if (row.daily ? (row.through ?? row.date) < day : Date.parse(day) - Date.parse(row.date) > 3 * 86400000) return null;
  const amount = Number(row.prices[rule.fuel]);
  if (!(amount > 0 && amount < rule.below)) return null;
  return { amount, date: row.date, currency: row.currency, key: [row.market, rule.fuel, row.date, row.time, amount].join("/") };
}

export const watchKey = "ks.price.watch.v1";
export function readWatch(): Watch | null {
  try {
    const rule = JSON.parse(localStorage.getItem(watchKey) || "null");
    return validWatch(rule) ? rule : null;
  } catch { return null; }
}
