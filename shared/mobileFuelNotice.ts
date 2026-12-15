export type MobileFuelNotice = {
  tier: "authority-announcement" | "reported-ceiling";
  through?: string;
  localStart?: string;
  currency: "ALL" | "EUR";
  prices: Partial<Record<"diesel" | "gasoline" | "gasoline95" | "gas" | "lpg", number>>;
};

export function regionalLocalClock(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Tirane", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: string) => parts.find(part => part.type === type)?.value;
  return { day: `${value("year")}-${value("month")}-${value("day")}`, time: `${value("hour")}:${value("minute")}` };
}
