import { useState } from "react";
import { fuelPages, growthPages, SQ_BOARD, SQ_KOSOVO, SQ_PLANNER, SQ_STATIONS, SQ_TRIP } from "../config/growth";
import { regionalAmount, regionalDateRange, regionalFuelForSlot, regionalLabel, regionalNames, regionalNotices, regionalScope } from "../config/regionalNotices";
import { SR_KOSOVO_PATH } from "../config/srKosovo";
import { SQ_ALBANIA_PATH } from "../config/localizedAlbania";
import AlbanianFuelLinks from "../components/content/AlbanianFuelLinks";
import RegionalBrief from "../components/fuel/RegionalBrief";
import OfficialRegulationCard from "../components/fuel/OfficialRegulationCard";
import { formatNumber } from "../utils/localeFormat";
import NoticeShare from "../components/content/NoticeShare";
import { AL_BOARD_CLOSURE, closedAlbaniaNotice } from "../../../shared/albaniaBoard";

function fuelAnswer(page: typeof fuelPages[number]) {
  const row = regionalNotices("AL")[0];
  const fuel = regionalFuelForSlot(row, page.slot);
  const amount = fuel && row.prices[fuel];
  if (!amount) return "Njoftimi i fundit nuk jep çmim për këtë karburant. Kontrollo çmimin në stacion.";
  const closed = closedAlbaniaNotice(row.date, new Date().toISOString().slice(0, 10));
  return `Çmimi i fundit ${page.subject} që kemi për Shqipërinë është ${regionalAmount(amount, row.currency, "sq")} për litër (${regionalLabel(row, "sq").toLowerCase()}, ${regionalDateRange(row, "sq")}). ${closed ? "Bordi i Transparencës u mbyll më 18 dhjetor 2026, ndaj sot çdo pikë e vendos vetë çmimin." : "Çmimi në pompë mund të ndryshojë sipas pikës."}`;
}

function FuelReading({ page }: { page: typeof fuelPages[number] }) {
  const [litres, setLitres] = useState(String(page.litres));
  const notices = regionalNotices("AL");
  const row = notices[0];
  const fuel = regionalFuelForSlot(row,page.slot);
  const amount = fuel && row?.prices[fuel];
  if (!row || !amount || !fuel) return <p>Njoftimi i fundit nuk jep çmim për këtë karburant. Kontrollo çmimin në stacion.</p>;
  const history = notices.filter(item => item.tier === row.tier && item.prices[fuel] && item.currency === row.currency).slice(0,12);
  const previous = history[1]?.prices[fuel];
  const delta = Number(amount) - Number(previous);
  const volume = Number(litres);
  return <>
    <div className="ksGrid">
      <section className="ksBoard">
        <span className="travelEyebrow">{regionalNames[fuel][1]} · Shqipëri</span>
        <strong>{regionalAmount(amount,row.currency,"sq")}/L</strong>
        <p>{regionalLabel(row,"sq")} · <time dateTime={row.date}>{regionalDateRange(row,"sq")}</time> {row.time && " · " + row.time}</p>
        <small>{regionalScope(row,"sq")}</small>
        <p>{row.sources.map(source => <a key={source.url} href={source.url}>{source.publisher} ↗︎ </a>)}</p>
      </section>
      <section className="tripForm"><h2>Sa kushton furnizimi?</h2>
        <label>Litrat<input type="number" value={litres} min="1" max="500" step="1" onChange={e=>setLitres(e.target.value)} /></label>
        <output aria-live="polite">{Number.isInteger(volume) && volume >= 1 && volume <= 500 ? litres + " L × " + amount + " = " + regionalAmount(amount,row.currency,"sq",volume) : "Vendos nga 1 deri në 500 litra të plota."}</output>
        <p>{page.note}</p>
      </section>
    </div>
    <section><h2>Ndryshimet e fundit</h2>
      <p>{previous ? (delta === 0 ? "Pa ndryshim" : (delta > 0 ? "Rritje me " : "Ulje me ") + formatNumber(Math.abs(delta), "sq") + " lekë/L") + " krahasuar me njoftimin e " + regionalDateRange(history[1],"sq") + "." : "Nuk ka ende një njoftim tjetër të krahasueshëm."} Krahasohen vetëm njoftimet për të njëjtin lloj karburanti dhe të njëjtin nivel verifikimi.</p>
      {history.map(item => <div className="ksReading" key={item.date+item.time}><a href={item.sources[0].url}>{regionalDateRange(item,"sq")} ↗︎</a><b>{regionalAmount(item.prices[fuel]!,item.currency,"sq")}/L</b></div>)}
    </section>
    <NoticeShare row={row} lang="sq" />
  </>;
}

export default function AlbanianGuide({ path }: {path:string}) {
  const page = growthPages.find(p=>p.path===path)!;
  const fuel = fuelPages.find(p=>p.path===path);
  const market = path === SQ_KOSOVO ? "XK" : "AL";
  const row = regionalNotices(market)[0];
  return <main className="ksGuide" lang="sq">
    <header><span className="travelEyebrow">{market === "XK" ? "Kosovë" : "Shqipëri"}</span><h1>{page.title}</h1>
      {fuel ? <><h2>{fuel.question}</h2><p>{fuelAnswer(fuel)}</p></> : <p>{page.description}</p>}
    </header>
    {fuel && <FuelReading page={fuel} />}
    {path === SQ_KOSOVO && <>
      <RegionalBrief market="XK" lang="sq" />
      <section><h2>Si të planifikosh rrugën Prishtinë–Tiranë</h2>
        <p>Në Kosovë llogarit në euro për litër. Në Shqipëri çmimet shfaqen në lekë. Për krahasim, pjesëto lekët për litër me kursin e lekëve për një euro dhe kontrollo llojin e karburantit në të dyja pikat.</p>
        <p>Për 20 km shtesë me konsum 7 L/100 km duhen 1,4 litra. Zbrit koston e tyre nga diferenca e furnizimit. Nëse njoftimi ka skaduar, vendos çmimet e pompave në <a href="/fuel-detour-calculator">llogaritësin e devijimit</a>.</p>
      </section>
      {row && <NoticeShare row={row} lang="sq" />}
      <p lang="sr-Latn">Na srpskom: <a href={SR_KOSOVO_PATH} hrefLang="sr">cene goriva na Kosovu</a></p>
    </>}
    {path === SQ_BOARD && <>
      <section><h2>Bordi u mbyll më 18 dhjetor 2026</h2>
        <p>Këshilli i Ministrave i dha fund situatës së veçantë në tregun e hidrokarbureve. Bordi i Transparencës nuk cakton më çmime tavan, ndaj kompanitë i vendosin vetë çmimet në pompë. Vendimi i fundit i Bordit mbeti në fuqi deri më 17 dhjetor.</p>
        <p>Çmimi mund të ndryshojë nga një stacion në tjetrin. Kontrollo tabelën e pompës para furnizimit dhe krahaso të njëjtin karburant. Kur dy media të pavarura raportojnë çmimet në pompë, i shtojmë këtu me datë dhe burim.</p>
        <p><a href={AL_BOARD_CLOSURE.source}>Vendimi i Këshillit të Ministrave, 18 dhjetor 2026 ↗︎</a></p>
      </section>
      <RegionalBrief market="AL" lang="sq" compact />
      <section><h2>Si lexoheshin vendimet e Bordit</h2>
        <ol><li>Data dhe ora e hyrjes në fuqi shënohej në vendim. Data e një lajmi mund të ishte tjetër.</li>
        <li>Për furnizim në stacion vlente kolona e shitjes me pakicë. Shitja me shumicë i referohej një transaksioni tjetër.</li>
        <li>Çmimi tavan ishte kufiri i lejuar, jo mesatarja që paguanin drejtuesit.</li></ol>
        <p><a href="https://www.dogana.gov.al/c/172/njoftime">Njoftimet e Doganës Shqiptare ↗︎</a> · <a href="https://financa.gov.al/">Ministria e Financave ↗︎</a></p>
      </section>
      <section><h2>Dokumenti zyrtar në arkiv</h2><p>Kur një raportim është më i ri se dokumenti i verifikuar, të dy paraqiten veçmas. Nuk supozojmë se dokumenti i arkivit është ende në fuqi.</p>
      <OfficialRegulationCard market="AL" lang="sq" /></section>
    </>}
    {fuel && <section><h2>Karburantet e tjera</h2><AlbanianFuelLinks current={path} /></section>}
    <nav className="ksShare" aria-label="Planifiko udhëtimin">
      <a className="editorialAction editorialActionPrimary" href={SQ_PLANNER}>Buxheti dhe njoftimet →</a>
      <a className="editorialAction" href={SQ_TRIP}>Llogarit udhëtimin</a>
      <a className="editorialAction" href={SQ_STATIONS}>Gjej stacione</a>
      <a className="editorialAction" href={SQ_ALBANIA_PATH}>Të gjitha çmimet</a>
    </nav>
  </main>;
}
