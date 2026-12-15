import { regionalLocalClock } from "../../../shared/mobileFuelNotice";
import type { CountryPrices } from "../types/fuel";

export const isRegionalFuel = (row?: CountryPrices | null) => row?.country === "Albania" || row?.country === "Kosovo";

export function regionalExpired(row?: CountryPrices | null, now = new Date()) {
  const through = row?.regional_notice?.through ?? (row?.country === "Kosovo" ? row.source_as_of : undefined);
  return !!through && through < regionalLocalClock(now).day;
}

export function regionalAlertEligible(row: CountryPrices, now: Date) {
  if (!isRegionalFuel(row)) return true;
  const { day, time } = regionalLocalClock(now);
  const reading = row.regional_notice;
  return !!row.source_as_of && !!reading && row.source_as_of <= day && day <= (reading.through ?? row.source_as_of) &&
    (row.source_as_of < day || !reading.localStart || reading.localStart <= time);
}
