import { useEffect, useState } from "react";
import type { Lang } from "../../models/i18n";
import { regionalNames } from "../../config/regionalNotices";
import { formatCurrency, formatDate } from "../../utils/localeFormat";
import { matchWatch, readWatch, watchKey } from "../../utils/growth";

export default function PriceWatch({ lang }: { lang: Lang }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let generation = 0;
    async function check() {
      const id = ++generation;
      const rule = readWatch();
      if (!rule) { setMessage(""); return; }
      try {
        const response = await fetch("/data/notice-prices.json", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const rows = await response.json();
        if (!Array.isArray(rows) || controller.signal.aborted || id !== generation) return;
        const hit = matchWatch(rule, rows);
        if (!hit) { setMessage(""); return; }
        if (localStorage.getItem(watchKey + ".seen") === hit.key) return;
        const text = [rule.market, regionalNames[rule.fuel][lang === "sq" ? 1 : 0],
          formatCurrency(Number(hit.amount), hit.currency, lang) + "/L", formatDate(hit.date, lang), lang === "sq" ? "Njoftim çmimi me datë" : "Dated price notice"].join(" · ");
        setMessage(text);
        localStorage.setItem(watchKey + ".seen", hit.key);
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification("Karburanti Sot", { body: text, tag: "ks-fuel" }); } catch { /* In-page notice remains available. */ }
        }
      } catch { /* A failed fetch cannot trigger an alert. */ }
    }
    const reset = () => { setMessage(""); void check(); };
    const resume = () => { if (document.visibilityState === "visible") void check(); };
    const sync = (e: StorageEvent) => { if (e.key === watchKey) reset(); };
    void check();
    const timer = window.setInterval(check, 15 * 60_000);
    window.addEventListener("ks-watch", reset);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort(); clearInterval(timer);
      window.removeEventListener("ks-watch", reset);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [lang]);
  return message ? <aside className="travelNotice ksWatch" role="status">{message} <button className="btn btn-ghost" onClick={() => setMessage("")}>{lang === "sq" ? "Mbyll" : "Dismiss"}</button></aside> : null;
}
