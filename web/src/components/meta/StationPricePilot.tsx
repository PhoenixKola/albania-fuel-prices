import SharePriceButton from "../content/SharePriceButton";
import { savingsShare } from "../../../../shared/priceShare";
import { useEffect, useState } from "react";
import { coveredArea, decimalInput, frenchPlaces, pilotCopy, pricedRows, stationGrades, stationLicence, stationSource, trueSavings, type Center, type Grade, type StationSearch } from "../../../../shared/stationPrices";
import { francePilotCopy } from "../../config/franceTool";
import { franceSnapshotAgeOk, franceStationSearch } from "../../services/franceStationQuery";

const inputs = [["litres", "50"], ["distance", ""], ["consumption", "7"], ["travel", ""]] as const;

export default function StationPricePilot({ center, radius, lang }: { center: Center | null; radius: number; lang: "en" | "sq" | "fr" }) {
  const copy = lang === "fr" ? francePilotCopy : pilotCopy[lang];
  const [place, setPlace] = useState("");
  const [grade, setGrade] = useState<Grade>("Gazole");
  const [sort, setSort] = useState<"distance" | "price">("distance");
  const [limit, setLimit] = useState(8);
  const [retry, setRetry] = useState(0);
  const [candidate, setCandidate] = useState("");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(inputs));
  const active = frenchPlaces.find(p => p.name === place) ?? center;
  const lat = active?.lat;
  const lon = active?.lon;
  const key = `${lat}/${lon}/${radius}/${retry}`;
  const [loaded, setLoaded] = useState<{ key: string; result: StationSearch } | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 60_000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, []);
  useEffect(() => {
    if (lat == null || lon == null || !coveredArea({ lat, lon })) return;
    const controller = new AbortController();
    void franceStationSearch({ lat, lon }, radius, controller.signal).then(result => {
      if (!controller.signal.aborted) setLoaded({ key, result });
    });
    return () => controller.abort();
  }, [lat, lon, radius, key]);
  const retrieved = loaded?.key === key ? loaded.result : null;
  const result: StationSearch | null = retrieved?.status === "ok" && !franceSnapshotAgeOk(retrieved.checkedAt, Math.max(now, Date.now())) ? { status: "unavailable" } : retrieved;
  const rows = pricedRows(result, grade, sort, now);
  const comparable = pricedRows(result, grade, "distance", now).filter(row => row.comparable);
  const baseline = comparable[0];
  const selected = comparable.slice(1).find(row => row.id === candidate);
  const estimate = baseline && selected ? trueSavings(+baseline.reading!.eur, +selected.reading!.eur,
    decimalInput(values.litres), decimalInput(values.distance), decimalInput(values.consumption), decimalInput(values.travel)) : null;
  const num = (n: number, digits = 2) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : lang === "sq" ? "sq-AL" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const stamp = (iso: string) => lang === "fr" ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(iso)) + " (Paris)" : iso.slice(0, 16).replace("T", " ") + " UTC";

  return <section className="contentSection stationPilot" aria-labelledby="station-pilot-title">
    <h2 id="station-pilot-title" className="contentHeading">{copy.title}</h2>
    <p>{copy.intro}</p><p><a href={stationSource}>{copy.source}</a> · <a href={stationLicence}>{lang === "sq" ? "Licenca" : "Licence"}</a></p>
    <div className="stationPilotFields">
      <label>{copy.place}<select value={place} onChange={e => { setPlace(e.target.value); setLimit(8); }}>
        <option value="">{copy.gps}</option>{frenchPlaces.map(p => <option key={p.name}>{p.name}</option>)}
      </select></label>
      <label>{copy.grade}<select value={grade} onChange={e => { setGrade(e.target.value as Grade); setCandidate(""); setLimit(8); }}>
        {stationGrades.map(g => <option key={g}>{g}</option>)}
      </select></label>
      <label>{copy.sort}<select value={sort} onChange={e => { setSort(e.target.value as typeof sort); setLimit(8); }}>
        <option value="distance">{copy.nearest}</option><option value="price">{copy.cheapest}</option>
      </select></label>
    </div>
    <div role="status">
      {!active ? <p>{lang === "fr" ? "Choisissez une ville pour commencer. La géolocalisation n’est pas nécessaire." : lang === "sq" ? "Zgjidhni një qytet francez më sipër për të parë çmimet; nuk nevojitet vendndodhja juaj." : "Choose a French city above to see prices; your location is not needed."}</p> : !coveredArea(active) ? <p>{copy.locationOnly}</p> : !result ? <p>{copy.loading}</p> : null}
      {result?.status === "unavailable" && <p>{copy.unavailable} <button type="button" className="btn btn-ghost" onClick={() => setRetry(n => n + 1)}>{copy.retry}</button></p>}
      {result?.status === "ok" && <p>{copy.checked} {stamp(result.checkedAt)} · {rows.length} · {num(radius / 1000, 0)} km
        {result.cached ? ` · ${copy.cached}` : ""}{rows.length === 0 ? ` · ${copy.empty}` : ""}</p>}
    </div>
    {rows.length > 0 && <ul className="stationPilotList">{rows.slice(0, limit).map(row => <li key={row.id}>
      <div><strong>{row.address}</strong><div>{row.city} · {num(row.km, 1)} km</div></div>
      <div>{row.reading ? <><strong>{num(+row.reading.eur, 3)} EUR/L</strong><div>{copy.observed} {stamp(row.reading.observedAt)}{!row.comparable ? ` · ${copy.older}` : ""}</div></> : copy.missing}</div>
    </li>)}</ul>}
    {limit < rows.length && <button type="button" className="btn btn-ghost" onClick={() => setLimit(n => n + 8)}>{copy.more}</button>}
    {comparable.length > 1 && <div className="stationPilotSavings">
      <h3>{copy.savings}</h3><p>{copy.baseline} · {baseline.address}, {baseline.city} · {num(+baseline.reading!.eur, 3)} EUR/L</p>
      <label>{copy.candidate}<select value={selected?.id ?? ""} onChange={e => setCandidate(e.target.value)}>
        <option value="">—</option>
        {comparable.slice(1).map(row => <option key={row.id} value={row.id}>{row.address}, {row.city} · {num(+row.reading!.eur, 3)} EUR/L</option>)}
      </select></label>
      {selected && <><div className="stationPilotFields">{inputs.map(([name]) =>
        <label key={name}>{copy[name]}<input inputMode="decimal" value={values[name]} onChange={e => setValues(v => ({ ...v, [name]: e.target.value }))} /></label>)}</div>
        <p role="status">{estimate ? `${copy.net}: ${num(estimate.net)} EUR · ${estimate.breakEvenKm == null ? copy.noGap : `${copy.breakEven}: ${num(estimate.breakEvenKm, 1)} km`}` : copy.invalid}</p></>}
      {lang !== "fr" && estimate && selected && baseline ? <SharePriceButton lang={lang} text={savingsShare({
        grade, baselineEur: baseline.reading!.eur, candidateEur: selected.reading!.eur,
        baselineDate: baseline.reading!.observedAt, candidateDate: selected.reading!.observedAt,
        litres: decimalInput(values.litres), km: decimalInput(values.distance), consumption: decimalInput(values.consumption),
        travel: decimalInput(values.travel), net: estimate.net,
      }, lang)} /> : null}
      <p>{copy.limits}</p>
    </div>}
  </section>;
}
