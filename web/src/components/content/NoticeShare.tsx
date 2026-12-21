import { useState } from "react";
import type { RegionalNotice, RegionalFuel } from "../../../../ingest/v2/regional";
import type { Lang } from "../../models/i18n";
import { regionalDateRange, regionalLabel, regionalNames } from "../../config/regionalNotices";
import { countAction } from "../../services/events";
import SharePriceButton from "./SharePriceButton";

export default function NoticeShare({ row, lang }: { row: RegionalNotice; lang: Lang }) {
  const [failed, setFailed] = useState(false);
  const sq = lang === "sq";
  const name = row.market === "AL" ? (sq ? "Shqipëri" : "Albania") : (sq ? "Kosovë" : "Kosovo");
  const date = regionalDateRange(row, lang);
  const path = row.market === "AL" ? (sq ? "/sq/cmimet-e-karburanteve-ne-shqiperi" : "/fuel-prices/albania") : (sq ? "/sq/cmimet-e-karburanteve-kosove" : "/fuel-prices/kosovo");
  const lines = Object.entries(row.prices).map(([key, price]) => [regionalNames[key as RegionalFuel][sq ? 1 : 0], price + " " + row.currency + "/L"]);
  const note = row.daily ? (sq ? "Vetëm për datat e shënuara" : "Only for the stated dates") : (sq ? "Vlefshmëria aktuale e pakonfirmuar" : "Current validity unconfirmed");
  const text = [name + " · " + date, regionalLabel(row, lang), ...lines.map(l => l.join(" · ")), note, "https://karburantisot.com" + path].join("\n");
  function download() {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080; canvas.height = 655 + lines.length * 124;
      const ctx = canvas.getContext("2d")!;
      const gradient = ctx.createLinearGradient(0, 0, 1080, canvas.height);
      gradient.addColorStop(0, "#133d32"); gradient.addColorStop(1, "#051612");
      ctx.fillStyle = gradient; ctx.fillRect(0,0,canvas.width,canvas.height);
      function line(value: string, y: number, size: number, color = "#ecfff5", right = false, width = 940) {
        ctx.fillStyle = color; ctx.font = "bold " + size + "px system-ui"; ctx.textAlign = right ? "right" : "left";
        ctx.fillText(value, right ? 1010 : 70, y, width);
      }
      const mint = "#72f5bd";
      line("KARBURANTI SOT    /    " + row.market, 95, 33, mint);
      line(name, 225, 110);
      line(date + (row.time ? " · " + row.time : ""), 300, 43);
      line(regionalLabel(row, lang), 365, 35, mint);
      lines.forEach(([label,price],i) => {
        ctx.fillStyle = "#34564a"; ctx.fillRect(70,410+i*124,940,2);
        line(label,490+i*124,39,"#ecfff5",false,520);
        line(price,490+i*124,55,mint,true,390);
      });
      line(note,canvas.height-155,32);
      line(row.sources.map(s => s.publisher).join(" · "),canvas.height-100,31);
      line("karburantisot.com",canvas.height-45,31,mint);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png"); link.download = "karburanti-" + row.market + "-" + row.date + ".png";
      link.click(); countAction("share");
    } catch { setFailed(true); }
  }
  return <div className="ksShare">
    <a className="editorialAction" target="_blank" rel="noopener noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(text)}>WhatsApp ↗︎</a>
    <button type="button" className="editorialAction" onClick={download}>{sq ? "Shkarko kartën PNG" : "Download price card"}</button>
    <SharePriceButton lang={lang} text={text} />
    {failed && <p role="status">{sq ? "Kopjo tekstin për ta ndarë." : "Copy the text to share instead."}</p>}
  </div>;
}
