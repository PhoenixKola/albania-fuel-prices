import { distributionOrigin, euro, fuelNames, marketNames, regionalFuelReport, reportDate } from "../src/config/regionalFuel";

const [format = "text", lang = "en", ...extra] = process.argv.slice(2);
if (extra.length || (format !== "text" && format !== "json") || (lang !== "en" && lang !== "sq")) {
  console.error("Usage: npm run report:regional -- [text|json] [en|sq]");
  process.exit(1);
}
const report = regionalFuelReport();
if (format === "json") {
  console.log(JSON.stringify(report, null, 2));
} else {
  const sq = lang === "sq";
  console.log(sq ? "Karburanti Sot · Adriatiku dhe Joni" : "Karburanti Sot · Adriatic and Ionian fuel briefing");
  console.log(report.asOf
    ? `${sq ? "Vëzhgimi i datës" : "Observation dated"} ${reportDate(report.asOf, lang)} · ${report.coverage} ${sq ? "vende të BE-së në buletin" : "EU countries in the bulletin"}`
    : (sq ? "Nuk ka buletin të verifikuar." : "No verified bulletin is available."));
  for (const row of report.rows) {
    const price = row.eurMilliPerL == null ? "—" : `${euro(row.eurMilliPerL / 1000, lang, 3)}/L`;
    const cost = row.tankEuroCents == null ? "—" : `${euro(row.tankEuroCents / 100, lang, 2)}/50 L`;
    const delta = row.weekDeltaMilli == null ? "—" : `${euro(row.weekDeltaMilli / 1000, lang, 3, true)}/L`;
    console.log(`${marketNames[row.market][lang]} · ${fuelNames[row.fuel][lang]} · ${price} · ${cost}${report.previous ? ` · ${delta}` : ""}`);
  }
  for (const spread of report.tankSpreads) {
    console.log(`${fuelNames[spread.fuel][lang]} · ${sq ? "Diferenca e buxhetit për 50 L në" : "50 L spread across"} ${spread.markets} ${sq ? "vende" : "markets"} · ${euro(spread.euroCents / 100, lang, 2)}`);
  }
  console.log(report.previous
    ? `${sq ? "Ndryshimi që nga" : "Change from"} ${reportDate(report.previous, lang)}`
    : (sq ? "Nuk ka të dhëna të krahasueshme nga java e mëparshme." : "No comparable observation from the previous week."));
  if (report.delayed) console.log(sq ? "Vetëm të dhëna historike. Nuk është verifikuar një datë më e re." : "Historical snapshot. A newer date has not been verified.");
  console.log(sq
    ? "Referencë kombëtare me taksa. Konvertuar në EUR/L me tri shifra dhjetore. Buxheti për 50 L nuk përfshin devijime apo tarifa."
    : "National reference including taxes. Converted to EUR/L, rounded to three decimals. The 50 L budget excludes detours and tolls.");
  console.log(`European Commission · Weekly Oil Bulletin: ${report.source}\nCC BY 4.0: ${report.license}\n${distributionOrigin}/market-report#eu-weekly`);
}
