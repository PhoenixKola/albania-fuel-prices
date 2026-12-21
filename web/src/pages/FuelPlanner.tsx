import { useEffect, useState } from "react";
import { regionalNames, calculatorNotice, regionalNoticeExpired, regionalNotices, regionalDateRange, regionalScope, regionalLabel } from "../config/regionalNotices";
import { formatNumber } from "../utils/localeFormat";
import type { Lang } from "../models/i18n";
import type { Watch } from "../utils/growth";
import { validWatch, monthlyBudget, readWatch, watchKey } from "../utils/growth";
import { countAction, useCalculationEvent } from "../services/events";
import NoticeShare from "../components/content/NoticeShare";
import TripSelect from "../components/content/TripSelect";
import { growthPages, PLANNER, SQ_PLANNER } from "../config/growth";

export default function FuelPlanner({ lang }: {lang: Lang}) {
  const sq = lang === "sq";
  const page = growthPages.find(page => page.path === (sq ? SQ_PLANNER : PLANNER))!;
  const [market,setMarket] = useState<Watch["market"]>("AL");
  const [fuel,setFuel] = useState<Watch["fuel"]>("diesel");
  const [km,setKm] = useState("1000");
  const [consumption,setConsumption] = useState("7");
  const [price,setPrice] = useState<string | null>(null);
  const [below,setBelow] = useState("");
  const [saved,setSaved] = useState<Watch | null>(null);
  const [status,setStatus] = useState("");
  useEffect(() => {
    const load = () => setSaved(readWatch());
    const timer = setTimeout(load,0);
    window.addEventListener("storage", load);
    return () => { clearTimeout(timer); window.removeEventListener("storage", load); };
  }, []);
  const row = regionalNotices(market)[0];
  const usable = calculatorNotice(market);
  const alertsClosed = market === "AL" && !!row && regionalNoticeExpired(row);
  const currency = market === "AL" ? "ALL" : "EUR";
  const reference = usable?.notice.prices[fuel];
  const num = (v: string) => /^\d+(?:[.,]\d+)?$/.test(v) ? Number(v.replace(",", ".")) : NaN;
  const result = monthlyBudget(num(km),num(consumption),num(price ?? reference ?? ""));
  const edited = useCalculationEvent("budget", !!result);
  const fmt = (v: number) => formatNumber(v, lang);
  const rule = { market, fuel, below: num(below) };
  const options = [...new Set(["diesel", ...Object.keys(row?.prices ?? {})])] as Watch["fuel"][];
  function changeWatch(next: Watch | null) {
    try {
      if (next) localStorage.setItem(watchKey,JSON.stringify(next));
      else localStorage.removeItem(watchKey);
      localStorage.removeItem(watchKey + ".seen");
      setSaved(next);
      setStatus(next ? (sq ? "Kufiri u ruajt në këtë shfletues." : "Threshold saved in this browser.") : (sq ? "Njoftimi u hoq." : "Alert removed."));
      window.dispatchEvent(new Event("ks-watch"));
      if (next) countAction("alert");
    } catch { setStatus(sq ? "Ruajtja është bllokuar." : "Browser storage is blocked."); }
  }
  function field(label: string, value: string, set: (v:string)=>void, placeholder = "") {
    return <label>{label}<input inputMode="decimal" value={value} placeholder={placeholder} onChange={e => { if (set !== setBelow) edited(); set(e.target.value); }} /></label>;
  }
  return <main className="ksGuide">
    <header><span className="travelEyebrow">{lang === "sq" ? "Buxheti mujor" : "Monthly budget"}</span><h1>{page.title}</h1><p>{page.description}</p></header>
    <div className="ksGrid">
      <section className="tripForm">
        <h2>{sq ? "Muaji yt në rrugë" : "Your month on the road"}</h2>
        <TripSelect label={sq ? "Vendi" : "Market"} value={market} options={[{value:"AL",label:sq?"Shqipëri":"Albania"},{value:"XK",label:sq?"Kosovë":"Kosovo"}]}
          onChange={v => { edited(); setMarket(v as Watch["market"]);setFuel("diesel");setPrice(null);setBelow("");setStatus(""); }} />
        <TripSelect label={sq ? "Karburanti" : "Fuel"} value={fuel} options={options.map(value => ({value,label:regionalNames[value][sq?1:0]}))}
          onChange={v => { edited(); setFuel(v as Watch["fuel"]);setPrice(null);setBelow("");setStatus(""); }} />
        {field(sq?"Kilometra në muaj":"Kilometres per month",km,setKm)}
        {field(sq?"Konsumi (L/100 km)":"Consumption (L/100 km)",consumption,setConsumption)}
        {field((sq?"Çmimi në pompë":"Pump price") + " ("+(sq && market === "AL" ? "lekë" : currency)+"/L)",price ?? reference ?? "",setPrice)}
        <small>{!reference ? (sq?"Shkruaj çmimin që sheh në pompë.":"Enter the price you see at the pump.") : usable?.lastKnown
          ? (sq?`Çmimi i fundit i njohur, ${regionalDateRange(usable.notice,lang)}. Ndryshoje me çmimin që sheh në pompë.`:`Last known price, ${regionalDateRange(usable.notice,lang)}. Change it to the price you see at the pump.`)
          : (sq?`Njoftim i datuar, ${row ? regionalDateRange(row,lang) : ""}. Ndryshoje nëse pompa ka çmim tjetër.`:`Dated notice, ${row ? regionalDateRange(row,lang) : ""}. Change it if your pump shows another price.`)}</small>
      </section>
      <div className="ksStack">
        <section className="ksBoard" aria-live="polite">
          <span className="travelEyebrow">{sq?"Buxheti mujor":"Monthly estimate"}</span>
          {result ? <><strong>{fmt(result.cost)} {currency}</strong><p>{fmt(result.litres)} L · {fmt(result.cost*12)} {currency} {sq?"në vit":"per year"}</p></> :
            <p>{sq?"Shkruaj kilometra, konsum dhe çmim të vlefshëm.":"Enter valid distance, consumption and price."}</p>}
          {price !== null && price !== reference ? <small>{sq?"Sipas çmimit tënd":"Based on your price"}</small> : reference && row && <small>{regionalLabel(row,lang)} · {regionalDateRange(row,lang)} · {regionalScope(row,lang)}</small>}
        </section>
        <section className="tripForm">
          <h2>{sq?"Njoftim për çmimin tavan":"Ceiling price alert"}</h2>
          {alertsClosed ? <p>{sq?"Njoftimet për Shqipërinë janë mbyllur, sepse Bordi i Transparencës u mbyll më 18 dhjetor 2026 dhe nuk publikon më çmime tavan. Zgjidh Kosovën për njoftime.":"Alerts for Albania have ended: the price board closed on 18 December 2026 and no longer publishes ceilings. Choose Kosovo to set an alert."}</p> : <>
          <p>{sq?"Kontrolli bëhet kur hap ose rikthen faqen dhe çdo 15 minuta sa është hapur. Një kufi për këtë shfletues.":"Checked when you open or return to the site and every 15 minutes while open. One threshold per browser."}</p>
          {field((sq?"Më njofto nën":"Notify me below")+" ("+currency+"/L)",below,setBelow,reference)}
          {below && !validWatch(rule) && <small>{sq?"Vendos një vlerë pozitive deri në":"Enter a positive price up to"} {market==="AL"?1000:10} {currency}/L</small>}
          <button type="button" className="editorialAction editorialActionPrimary" disabled={!validWatch(rule)} onClick={()=>changeWatch(rule)}>{saved ? (sq?"Zëvendëso kufirin":"Replace alert") : (sq?"Ruaj kufirin":"Save alert")}</button>
          </>}
          {saved && <><small>{saved.market} · {regionalNames[saved.fuel][sq?1:0]} &lt; {saved.below} {saved.market==="AL"?"ALL":"EUR"}/L</small>
            <button className="editorialAction" onClick={()=>changeWatch(null)}>{sq?"Hiq njoftimin":"Remove alert"}</button>
            <button className="editorialAction" onClick={async()=>{
              try { if ("Notification" in window && await Notification.requestPermission()==="granted") {setStatus(sq?"Njoftimet u lejuan.":"Browser notifications allowed.");return;} } catch { /* use site notice */ }
              setStatus(sq?"Njoftimet do të shfaqen vetëm në faqe.":"Alerts will appear on the site only.");
            }}>{sq?"Lejo njoftimet në shfletues":"Allow browser notifications"}</button></>}
          <small role="status">{status}</small>
        </section>
      </div>
    </div>
    {row && <section><h2>{sq?"Ndaj njoftimin e datuar":"Share the dated notice"}</h2>
      <p>{regionalDateRange(row,lang)} · {row.sources.map(source=><a key={source.url} href={source.url}>{source.publisher} ↗︎ </a>)}</p>
      <NoticeShare row={row} lang={lang} /></section>}
    <p><a href="/market-report#embed">{sq?"Vendos buletinin e BE-së në faqen tënde":"Embed EU prices on your website"} →</a></p>
  </main>;
}
