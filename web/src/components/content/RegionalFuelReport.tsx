import { countAction } from "../../services/events";
import { useState } from "react";
import { holidayBulletinNote } from "../../models/webReference";
import TripSelect from "./TripSelect";
import type { Lang } from "../../models/i18n";
import { bulletinLicense, bulletinSource, embedPath, embedSnippet, euro, fuelNames, fuels, locales, marketNames, markets, regionalFuelReport, reportDate, themes } from "../../config/regionalFuel";

const copy = {
  en: {
    title: "Adriatic and Ionian fuel briefing", lede: "Budget for 50 litres in Greece, Croatia or Italy using the same European Commission bulletin week.",
    date: "Bulletin observation", delayed: "No newer bulletin is available yet. These figures describe the dated week only.",
    empty: "No verified bulletin is available.", sample: (coverage: number, rows: number) => `${rows} fuel readings shown from a bulletin covering ${coverage} EU countries.`,
    noChange: "An observation from the previous week is unavailable. Weekly changes will appear when two consecutive weeks are available.",
    change: "Change from", market: "Market", fuel: "Fuel", price: "Price / L", volume: "Budget / 50 L", delta: "Change / L", missing: "Unavailable",
    spread: (count: number) => `50 L budget difference across ${count} markets`,
    note: "National reference prices include taxes. We convert EUR per 1,000 L to EUR/L and round to three decimals. The 50-litre amount excludes detours and tolls. Albania and Kosovo are outside this EU series. Local pump prices vary.",
    provider: "European Commission · Weekly Oil Bulletin", license: "CC BY 4.0", trip: "Calculate a trip", stations: "Find stations",
    embed: "Embed a fuel reference", embedHelp: "Choose a market, fuel, language and theme. Paste the snippet into an HTML block. If the frame is blocked, readers can use the report link below it.",
    lang: "Language", theme: "Theme", snippet: "HTML snippet", copy: "Copy HTML", copied: "Copied.", copyFailed: "Select the HTML and copy it manually.", preview: "Open widget preview",
    staticHelp: "This sample embeds Greek diesel. Open the interactive report to choose other settings.",
    themes: { auto: "Automatic", light: "Light", dark: "Dark" },
  },
  sq: {
    title: "Raporti i karburanteve për Adriatikun dhe Jonin", lede: "Planifikoni buxhetin për 50 litra në Greqi, Kroaci ose Itali me të dhëna nga e njëjta javë e buletinit të Komisionit Evropian.",
    date: "Data e vëzhgimit në buletin", delayed: "Ende nuk ka një buletin më të ri. Shifrat i përkasin vetëm javës së shënuar.",
    empty: "Nuk ka buletin të verifikuar.", sample: (coverage: number, rows: number) => `Paraqiten ${rows} vlera karburanti nga një buletin që mbulon ${coverage} vende të BE-së.`,
    noChange: "Nuk ka të dhëna nga java e mëparshme. Ndryshimet javore do të shfaqen kur të ketë të dhëna për dy javë radhazi.",
    change: "Ndryshimi që nga", market: "Vendi", fuel: "Karburanti", price: "Çmimi / L", volume: "Buxheti / 50 L", delta: "Ndryshimi / L", missing: "Nuk disponohet",
    spread: (count: number) => `Diferenca e buxhetit për 50 L në ${count} vende`,
    note: "Çmimet kombëtare të referencës përfshijnë taksat. I kthejmë nga EUR për 1 000 L në EUR/L dhe i rrumbullakojmë me tri shifra dhjetore. Buxheti për 50 litra nuk përfshin devijimet ose tarifat rrugore. Shqipëria dhe Kosova nuk përfshihen në këtë seri të BE-së. Çmimet në pompë ndryshojnë.",
    provider: "Komisioni Evropian · Buletini javor i naftës", license: "CC BY 4.0", trip: "Llogaritni koston e udhëtimit", stations: "Gjeni stacione",
    embed: "Vendosni një çmim referencë në faqen tuaj", embedHelp: "Zgjidhni vendin, karburantin, gjuhën dhe temën. Ngjitni kodin në një bllok HTML. Nëse korniza bllokohet, lexuesit mund të përdorin lidhjen poshtë saj.",
    lang: "Gjuha", theme: "Tema", snippet: "Kodi HTML", copy: "Kopjoni HTML", copied: "Kodi u kopjua.", copyFailed: "Zgjidhni dhe kopjoni kodin HTML manualisht.", preview: "Hapni pamjen paraprake",
    staticHelp: "Ky shembull paraqet naftën në Greqi. Hapni raportin interaktiv për të zgjedhur opsione të tjera.",
    themes: { auto: "Automatike", light: "E çelët", dark: "E errët" },
  },
};

function EmbedOptions({ lang, interactive }: { lang: Lang; interactive: boolean }) {
  const c = copy[lang];
  const [market, setMarket] = useState<typeof markets[number]>("GR");
  const [fuel, setFuel] = useState<typeof fuels[number]>("diesel");
  const [locale, setLocale] = useState<Lang>(lang);
  const [theme, setTheme] = useState<typeof themes[number]>("auto");
  const [status, setStatus] = useState<"copied" | "copyFailed" | null>(null);
  const choice = { market, fuel, lang: locale, theme };
  const snippet = embedSnippet(choice);
  async function copyHtml() {
    try {
      await navigator.clipboard.writeText(snippet);
      countAction("widget");
      setStatus("copied");
    } catch {
      setStatus("copyFailed");
    }
  }
  const [open, setOpen] = useState(() => interactive && typeof window !== "undefined" && window.location.hash === "#embed");
  return <details id="embed" open={open} onToggle={event => setOpen(event.currentTarget.open)} className="regionalFuelEmbed" onChange={() => setStatus(null)}>
    <summary>{c.embed}</summary>
    <p>{interactive ? c.embedHelp : c.staticHelp}</p>
    {interactive && <div className="regionalFuelFields">
      <TripSelect label={c.market} value={market} onChange={v => setMarket(markets.find(m => m === v) ?? "GR")} options={markets.map(v => ({ value: v, label: marketNames[v][lang] }))} />
      <TripSelect label={c.fuel} value={fuel} onChange={v => setFuel(fuels.find(f => f === v) ?? "diesel")} options={fuels.map(v => ({ value: v, label: fuelNames[v][lang] }))} />
      <TripSelect label={c.lang} value={locale} onChange={v => setLocale(locales.find(l => l === v) ?? lang)} options={[{ value: "en", label: "English" }, { value: "sq", label: "Shqip" }]} />
      <TripSelect label={c.theme} value={theme} onChange={v => setTheme(themes.find(t => t === v) ?? "auto")} options={themes.map(v => ({ value: v, label: c.themes[v] }))} />
    </div>}
    {interactive && open && <iframe title={c.preview} src={embedPath(choice)} loading="lazy" width="100%" height="380" style={{border:0}} referrerPolicy="no-referrer" />}
    <label className="regionalFuelCode">{c.snippet}<textarea rows={4} readOnly value={snippet} onFocus={e => e.currentTarget.select()} spellCheck={false} /></label>
    <div className="regionalFuelLinks">
      {interactive && <button type="button" className="editorialAction editorialActionPrimary" onClick={copyHtml}>{c.copy}</button>}
      <a href={embedPath(choice)} className="editorialAction" target="_blank" rel="noopener noreferrer">{c.preview}</a>
    </div>
    {interactive && <p role="status">{status ? c[status] : ""}</p>}
  </details>;
}

export default function RegionalFuelReport({ lang, interactive = true }: { lang: Lang; interactive?: boolean }) {
  const c = copy[lang];
  const report = regionalFuelReport();
  const rows = report.rows.filter(row => row.eurMilliPerL != null);
  return <section className="regionalFuel" id="eu-weekly" aria-labelledby="eu-weekly-heading">
    <h2 id="eu-weekly-heading">{c.title}</h2>
    <p>{c.lede}</p>
    {report.asOf ? <>
      <p><strong>{c.date} <time dateTime={report.asOf}>{reportDate(report.asOf, lang)}</time></strong> · {c.sample(report.coverage, rows.length)}</p>
      {report.delayed && <p className="reportStaleNotice">{c.delayed} {holidayBulletinNote(lang)}</p>}
      <div className="regionalFuelTable" role="region" tabIndex={0} aria-labelledby="eu-weekly-heading">
        <table>
          <thead><tr><th scope="col">{c.market}</th><th scope="col">{c.fuel}</th><th scope="col">{c.price}</th><th scope="col">{c.volume}</th>{report.previous && <th scope="col">{c.delta}</th>}</tr></thead>
          <tbody>{report.rows.map(row => <tr key={row.market + row.fuel}>
            <th scope="row">{marketNames[row.market][lang]}</th><td>{fuelNames[row.fuel][lang]}</td>
            <td>{row.eurMilliPerL == null ? c.missing : euro(row.eurMilliPerL / 1000, lang, 3)}</td>
            <td>{row.tankEuroCents == null ? c.missing : euro(row.tankEuroCents / 100, lang, 2)}</td>
            {report.previous && <td>{row.weekDeltaMilli == null ? c.missing : euro(row.weekDeltaMilli / 1000, lang, 3, true)}</td>}
          </tr>)}</tbody>
        </table>
      </div>
      {report.tankSpreads.length > 0 && <ul className="regionalFuelSpreads">{report.tankSpreads.map(row => <li key={row.fuel}>
        <span>{c.spread(row.markets)} · {fuelNames[row.fuel][lang]}</span>
        <strong>{euro(row.euroCents / 100, lang, 2)}</strong>
      </li>)}</ul>}
      <p>{report.previous ? `${c.change} ${reportDate(report.previous, lang)}.` : c.noChange}</p>
    </> : <p>{c.empty}</p>}
    <p>{c.note} <a href={bulletinSource}>{c.provider}</a> · <a href={bulletinLicense}>{c.license}</a>.</p>
    <div className="regionalFuelLinks"><a className="editorialAction" href="/trip-cost-calculator">{c.trip}</a><a className="editorialAction" href="/stations">{c.stations}</a></div>
    <EmbedOptions key={lang} lang={lang} interactive={interactive} />
  </section>;
}
