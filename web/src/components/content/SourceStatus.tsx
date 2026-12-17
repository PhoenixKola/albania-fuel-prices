import { regionalDate, regionalDateRange, regionalDiscoveryLead, regionalLabel, regionalNoticeExpired, regionalNotices } from "../../config/regionalNotices";
import { WEB_REFERENCE } from "../../config/webReference";
import type { Lang } from "../../models/i18n";
import status from "../../../../data/v2/status.json";

export default function SourceStatus({ lang }: { lang: Lang }) {
  const sq = lang === "sq";
  const eu = status.streams["eu-weekly"];
  return <section className="contentSection" id="data-status">
    <h2 className="contentHeading">{sq ? "Gjendja e burimeve" : "Fuel data status"}</h2>
    <p className="contentBody">{sq ? "Datat tregojnë periudhën e çmimeve, jo kohën e rifreskimit të faqes." : "These dates describe the prices, independently of when the website was refreshed."}</p>
    <ul className="contentList">
      <li><a href="/market-report">{sq ? "Buletini i BE-së" : "EU bulletin"}</a> · {regionalDate(WEB_REFERENCE.as_of, lang)}
        {eu.status !== "ok" && (sq ? " · Përditësimi nuk u verifikua." : " · Latest update could not be verified.")}
      </li>
      {(["AL", "XK"] as const).map(market => {
        const row = regionalNotices(market)[0];
        const lead = regionalDiscoveryLead(market, row);
        return <li key={market}>
          <a href={market === "AL" ? "/fuel-prices/albania" : "/fuel-prices/kosovo"}>
            {market === "AL" ? (sq ? "Shqipëri" : "Albania") : (sq ? "Kosovë" : "Kosovo")}
          </a> · {row ? `${regionalLabel(row, lang)} · ${regionalDateRange(row, lang)}` : (sq ? "Pa të dhëna" : "No verified notice")}
          {row && regionalNoticeExpired(row) && (sq ? " · Ka skaduar" : " · Expired")}
          {lead && <> · <a href={lead.url}>{sq ? "Në shqyrtim" : "Awaiting review"} · {regionalDate(lead.date, lang)}</a></>}
        </li>;
      })}
    </ul>
  </section>;
}
