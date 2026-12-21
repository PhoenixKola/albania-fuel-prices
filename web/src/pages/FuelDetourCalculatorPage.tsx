import { useCalculationEvent, countAction } from "../services/events";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import TripSelect from "../components/content/TripSelect";
import { fuelDetourCopy } from "../config/fuelDetourCopy";
import { calculateFuelDetour, detourMarkets as markets, detourPrice, detourSearch, parseDetourSearch, validDetourInput, type DetourInput } from "../models/fuelDetour";
import type { LatestEurope, FuelType } from "../models/fuel";
import { regionalAmount } from "../config/regionalNotices";
import { formatCurrency, formatDate, formatNumber } from "../utils/localeFormat";
import { litrePrice } from "../utils/money";
import type { Lang } from "../models/i18n";

type Props = { allPerEur: number | null; lang: Lang; data: LatestEurope | null };

const fuels: FuelType[] = ["diesel", "gasoline95", "lpg"];

export default function FuelDetourCalculatorPage({ lang, data, allPerEur }: Props) {
  const { search } = useLocation();
  return <Calculator key={search} allPerEur={allPerEur} lang={lang} data={data} search={search} />;
}

function Calculator({ lang, data, search, allPerEur }: Props & { search: string }) {
  const initial = parseDetourSearch(search);
  const [input, setInput] = useState<DetourInput>(initial.input);
  const [share, setShare] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const c = fuelDetourCopy[lang];
  const valid = validDetourInput(input);
  const now = new Date();
  const result = calculateFuelDetour(input, data, now, allPerEur);
  const money = (value: number) => formatCurrency(value, "EUR", lang);
  const decimal = (value: number) => formatNumber(value, lang);
  const day = (value: string | null) => value ? formatDate(value, lang) : null;
  const edited = useCalculationEvent("detour", !!result);
  const update = (part: Partial<DetourInput>) => { edited(); setInput((current) => ({ ...current, ...part })); setShare(null); };
  const priceField = (side: "home" | "alternate") => {
    const country = input[side];
    const key = side === "home" ? "homePrice" : "alternatePrice";
    const auto = detourPrice(country, input.fuel, undefined, data, now, allPerEur);
    const typed = input[key];
    const value = typed ?? (auto ? formatNumber(auto.eur, lang, { min: 3, max: 3 }) : "");
    const price = detourPrice(country, input.fuel, typed, data, now, allPerEur);
    return <div className="detourPrice">
      <label>{c[country]} · {c.override}
        <input inputMode="decimal" placeholder={lang === "sq" ? "0,00" : "0.00"} value={value}
          aria-invalid={!!value && !price} aria-describedby={key}
          onChange={event => update({ [key]: event.target.value })} />
      </label>
      <small id={key}>{!price ? c.need : price.manual ? c.manual : <>
        {price.regional ? <Link to={country === "Albania" ? "/fuel-prices/albania" : "/fuel-prices/kosovo"}>
          {regionalAmount(String(price.regional.amount), price.regional.notice.currency, lang)}/L · {price.regional.lastKnown ? c.lastKnown : c.basis}</Link> : c.average}
        {" · "}{price.date ? formatDate(price.date, lang) : "—"}
      </>}</small>
    </div>;
  };
  return <main className="detourPage">
    <header className="detourHero">
      <p className="travelEyebrow">{c.eyebrow}</p>
      <h1>{c.title}</h1>
      <p>{c.lede}</p>
      <div className="detourRoute" aria-hidden="true"><span>{c[input.home]}</span><i /><span>{c[input.alternate]}</span></div>
    </header>
    <noscript><p className="travelNotice">{lang === "sq" ? "Aktivizoni JavaScript për ta ndryshuar shembullin. Më poshtë shfaqet llogaritja fillestare me çmimet e datuara të burimit." : "Enable JavaScript to change the example. The default calculation below uses dated source prices."}</p></noscript>
    {initial.invalid && <p className="travelNotice" role="status">{c.invalidLink}</p>}
    <div className="detourWorkspace">
      <form className="tripForm detourForm" onSubmit={(event) => event.preventDefault()}>
        <h2>{c.calculate}</h2>
        <div className="detourFields">
          <TripSelect label={c.home} value={input.home} options={markets.map((market) => ({ value: market, label: c[market] }))} onChange={(value) => {
            const home = value as DetourInput["home"];
            if (home !== input.home) update({ home, homePrice: undefined, ...(input.alternate === home ? { alternate: input.home, alternatePrice: undefined } : {}) });
          }} />
          <TripSelect label={c.alternate} value={input.alternate} options={markets.filter((market) => market !== input.home).map((market) => ({ value: market, label: c[market] }))} onChange={(value) => {
            const alternate = value as DetourInput["alternate"];
            if (alternate !== input.alternate) update({ alternate, alternatePrice: undefined });
          }} />
          <TripSelect label={c.fuel} value={input.fuel} options={fuels.map((fuel) => ({ value: fuel, label: c[fuel] }))} onChange={(value) => { if (value !== input.fuel) update({ fuel: value as FuelType, homePrice: undefined, alternatePrice: undefined }); }} />
          <label>{c.litres}<input type="number" min="0.01" max="200" step="any" inputMode="decimal" value={input.litres} aria-invalid={!Number.isFinite(input.litres) || input.litres <= 0 || input.litres > 200} onChange={(event) => update({ litres: event.target.value === "" ? NaN : Number(event.target.value) })} /></label>
          {priceField("home")}
          {priceField("alternate")}
          <label>{c.extraKm}<input type="number" min="0" max="1000" step="any" inputMode="decimal" value={input.extraKm} aria-invalid={!Number.isFinite(input.extraKm) || input.extraKm < 0 || input.extraKm > 1000} onChange={(event) => update({ extraKm: event.target.value === "" ? NaN : Number(event.target.value) })} /></label>
          <label>{c.consumption}<input type="number" min="0.01" max="50" step="any" inputMode="decimal" value={input.consumption} aria-invalid={!Number.isFinite(input.consumption) || input.consumption <= 0 || input.consumption > 50} onChange={(event) => update({ consumption: event.target.value === "" ? NaN : Number(event.target.value) })} /></label>
        </div>
        {!valid && <p className="travelNotice" role="status">{c.invalid}</p>}
      </form>
      <section className="detourResult" aria-label={c.calculate} aria-live="polite">
        <span className="travelEyebrow">{c.net}</span>
        {result ? <>
          <strong className="detourTotal">{money(result.netDifference)}</strong>
          <p className="detourOutcome">{result.netDifference > 0.005 ? c.positive : result.netDifference < -0.005 ? c.negative : c.equal}</p>
          <dl className="detourBreakdown">
            <div><dt>{c.gross}</dt><dd>{money(result.grossDifference)}</dd></div>
            <div><dt>{c.extraLitres}</dt><dd>{decimal(result.extraLitres)} L</dd></div>
            <div><dt>{c.extraCost}</dt><dd>−{money(result.extraFuelCost)}</dd></div>
          </dl>
          {allPerEur && allPerEur > 0 ? <p className="detourDate">≈ {decimal(result.netDifference * allPerEur)} ALL · 1 EUR ≈ {decimal(allPerEur)} ALL</p> : null}
          <p className="detourDate">{c.date} · {day(result.comparison.sourceDateA) ?? (input.homePrice ? c.manual : "—")} / {day(result.comparison.sourceDateB) ?? (input.alternatePrice ? c.manual : "—")}</p>
          <p className="detourDate">{c[input.home]}: {litrePrice(result.comparison.priceA, lang)}/L · {c[input.alternate]}: {litrePrice(result.comparison.priceB, lang)}/L</p>
          {result.comparison.stale && <p className="travelNotice">{c.stale}</p>}
          {result.comparison.provisional && <p className="travelNotice">{c.unverified}</p>}
        </> : <p className="travelNotice" role="status">{!valid ? c.invalid : c.unavailable}</p>}
        <button className="btn btn-primary" type="button" disabled={!valid} onClick={async () => {
          const url = `${window.location.origin}/fuel-detour-calculator${detourSearch(input)}`;
          setShare(url);
          try { await navigator.clipboard.writeText(url); countAction("share"); setCopied(true); } catch { setCopied(false); }
        }}>{c.share}</button>
        {share && <div className="tripShare"><p role="status">{copied ? c.copied : c.shareFallback}</p><label>{c.shareLink}<input readOnly value={share} onFocus={(event) => event.target.select()} /></label></div>}
      </section>
    </div>
    <section className="detourExplainer"><h2>{c.methodTitle}</h2><p>{c.method}</p><h2>{c.limitsTitle}</h2><p>{c.limits}</p><p>{c.source}: {data?.source_url ? <a href={data.source_url} target="_blank" rel="noopener noreferrer">{data.source}</a> : <Link to="/methodology">{c.methodology}</Link>}</p></section>
    <nav className="detourRelated" aria-label={lang === "sq" ? "Mjete të lidhura" : "Related tools"}><Link to="/compare">{c.compare} →</Link><Link to="/trip-cost-calculator">{c.trip} →</Link><Link to="/methodology">{c.methodology} →</Link></nav>
  </main>;
}
