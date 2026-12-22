import { AL_BOARD_CLOSURE, closedAlbaniaNotice } from "../../../../shared/albaniaBoard";
import type { Lang } from "../../models/i18n";
import type { RegionalFuel, RegionalMarket, RegionalNotice } from "../../../../ingest/v2/regional";
import { regionalAmount, regionalAuthority, regionalDateRange, regionalDiscoveryLead, regionalLabel, regionalNames, regionalNoticeExpired, regionalNotices } from "../../config/regionalNotices";

function Notice({ row, lang, compact }: { row: RegionalNotice; lang: Lang; compact: boolean }) {
  const sq = lang === "sq";
  const prices = Object.entries(row.prices) as [RegionalFuel, string][];
  return <>
    <h2>{regionalLabel(row, lang)} · <time dateTime={row.date}>{regionalDateRange(row, lang)}</time></h2>
    <dl className="regionalNoticePrices">{prices.map(([fuel, amount]) => <div key={fuel}>
      <dt>{regionalNames[fuel][sq ? 1 : 0]}</dt>
      <dd><strong>{regionalAmount(amount, row.currency, lang)}/L</strong>
        {!compact && <small>{sq ? "50 L me këtë çmim" : "50 L at this price"} · {regionalAmount(amount, row.currency, lang, 50)}</small>}
      </dd>
    </div>)}</dl>
    {row.tier === "reported-pump" ? <p>{sq
      ? "Shifrat janë nga dy raportime të pavarura të medias. Çmimet ndryshojnë sipas pikës, kontrolloni çmimin në pompë."
      : "Figures are from two independent press reports. Prices vary by station, so check the pump price."}</p>
    : <p>{row.tier === "reported-ceiling"
      ? (sq ? "Shifrat janë nga raportimet. Teksti zyrtar nuk u verifikua në mënyrë të pavarur." : "Figures are from corroborated reporting. The official text was not independently verified.")
      : (sq ? "Shifrat janë nga njoftimi i autoritetit për këtë datë." : "Figures are from the authority’s notice for this date.")}
      {" "}{!regionalNoticeExpired(row) && <>{row.daily
        ? (row.through ? (sq ? "Vetëm për periudhën e shënuar." : "For the stated date range only.") : (sq ? "Vetëm për datën e shënuar." : "For the stated date only."))
        : (sq ? "Vlefshmëria aktuale nuk është konfirmuar." : "Current legal validity is unconfirmed.")}{" "}</>}{sq ? "Çmimet në pompë mund të ndryshojnë." : "Pump prices may differ."}</p>}
    <p>{row.time && <>{sq ? "Ora e njoftuar e zbatimit" : "Stated start time"} {row.time} ({sq ? "ora lokale" : "local time"}). </>}
      {sq ? "Burimet" : "Sources"} · {row.sources.map((source, i) => <span key={source.url}>{i > 0 && " · "}<a href={source.url}>{source.publisher}</a></span>)}</p>
    {row.document && <p><a href={row.document.url}>{sq ? "Shihni njoftimin origjinal" : "View the original notice"}</a></p>}
  </>;
}

export function RegionalHistoryTable({ rows, lang }: { rows: RegionalNotice[]; lang: Lang }) {
  const sq = lang === "sq";
  const fuels = [...new Set(rows.flatMap(row => Object.keys(row.prices) as RegionalFuel[]))];
  return <div className="regionalHistoryWrap"><table className="regionalHistoryTable">
    <thead><tr><th scope="col">{sq ? "Data" : "Date"}</th>{fuels.map(fuel => <th scope="col" key={fuel}>{regionalNames[fuel][sq ? 1 : 0].split(" (")[0]}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={row.date + row.tier}>
      <th scope="row"><time dateTime={row.date}>{regionalDateRange(row, lang)}</time></th>
      {fuels.map(fuel => { const amount = row.prices[fuel]; return <td key={fuel}>{amount === undefined ? "—" : regionalAmount(amount, row.currency, lang)}</td>; })}
    </tr>)}</tbody>
  </table></div>;
}

export default function RegionalBrief({ market, lang, compact = false }: { market: RegionalMarket; lang: Lang; compact?: boolean }) {
  const sq = lang === "sq";
  const [latest, ...history] = regionalNotices(market);
  const authority = regionalAuthority[market];
  const newer = regionalDiscoveryLead(market, latest);
  return <section className="officialModule regionalNotice" data-regional-market={market} data-regional-date={latest?.date ?? ""} data-regional-prices={latest ? Object.keys(latest.prices).length : 0} data-regional-pending={newer?.date ?? ""} aria-label={sq ? "Njoftime për çmimet" : "Fuel price notices"}>
    {latest ? <Notice row={latest} lang={lang} compact={compact} /> : <h2>{sq ? "Nuk ka njoftim çmimi të verifikuar" : "No verified price notice available"}</h2>}
    {market === "AL" && latest && (latest.tier === "reported-pump" || closedAlbaniaNotice(latest.date, new Date().toISOString().slice(0,10))) && <p><a href={AL_BOARD_CLOSURE.source}>{sq ? "Vendimi për mbylljen e Bordit (18 dhjetor 2026)" : "Official price board closure decision (18 December 2026)"}</a></p>}
    {newer && <p><a href={newer.url}>{sq ? "Njoftim në verifikim" : "Notice awaiting review"} · {regionalDateRange(newer, lang)}</a></p>}
    {latest && regionalNoticeExpired(latest) && <p>{latest.tier === "reported-pump"
      ? (sq ? "Ky raportim është më i vjetër se dy javë. Shifrat paraqiten vetëm për referencë." : "This report is more than two weeks old. The figures are shown for reference only.")
      : (sq ? "Njoftimi ka skaduar. Shifrat paraqiten vetëm për referencë historike." : "This notice has expired. The figures are shown for historical reference.")}</p>}
    {!compact && history.length > 0 && <details><summary>{sq ? "Njoftime të mëparshme" : "Earlier announcements"}</summary>
      <RegionalHistoryTable rows={history.slice(0, 6)} lang={lang} />
    </details>}
    <p><a href={authority.url}>{sq ? "Kontrolloni autoritetin" : "Check the authority"} · {authority.name}</a>
      {" · "}<a href="/trip-cost-calculator">{sq ? "Llogaritni udhëtimin me çmimin tuaj" : "Plan a trip with your own price"}</a></p>
  </section>;
}
