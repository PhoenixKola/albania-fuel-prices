import { useState } from "react";
import { regionalAmount, regionalNotices } from "../config/regionalNotices";
import { srAmount, srDate, srKosovoAnswer, srPrices, srShortDate } from "../config/srKosovo";

export default function KosovoSrPage() {
  const [litres, setLitres] = useState("50");
  const notices = regionalNotices("XK");
  const row = notices[0];
  const prices = row ? srPrices(row) : [];
  const history = notices.filter(item => item.tier === row.tier && item.currency === row.currency).slice(0, 10);
  const albania = regionalNotices("AL")[0];
  const volume = Number(litres);
  const valid = Number.isInteger(volume) && volume >= 1 && volume <= 500;
  return <main className="ksGuide" lang="sr-Latn">
    <header><span className="travelEyebrow">Kosovo · EUR po litru</span>
      <h1>Cene goriva na Kosovu</h1>
      <h2>Koliko košta gorivo na Kosovu danas?</h2>
      <p>{srKosovoAnswer()}</p>
    </header>

    {row && <>
      <div className="ksPrices">{prices.map(price => <section className="ksBoard" key={price.slot}>
        <h2>{price.label}</h2>
        <strong>{srAmount(price.amount)}/L</strong>
        <p><time dateTime={row.date}>{srDate(row)}</time></p>
        {price.note && <small>{price.note}</small>}
      </section>)}</div>

      <section className="tripForm"><h2>Koliko košta točenje?</h2>
        <label>Broj litara<input type="number" value={litres} min="1" max="500" step="1" onChange={event => setLitres(event.target.value)} /></label>
        <output aria-live="polite">{valid ? prices.map(price => `${price.label}: ${srAmount(price.amount, volume)}`).join(" · ") : "Unesite ceo broj litara od 1 do 500."}</output>
        <p>Računica koristi cene iz poslednje objave. Na Kosovu se gorivo plaća u evrima.</p>
      </section>

      <section><h2>Poslednje objave (EUR po litru)</h2>
        <div className="regionalHistoryWrap"><table className="regionalHistoryTable">
          <thead><tr><th scope="col">Datum</th>{prices.map(price => <th scope="col" key={price.slot}>{price.label}</th>)}</tr></thead>
          <tbody>{history.map(item => <tr key={`${item.date}${item.time}`}>
            <th scope="row"><time dateTime={item.date}>{srShortDate(item)}</time></th>
            {prices.map(price => {
              const past = srPrices(item).find(other => other.slot === price.slot);
              return <td key={price.slot}>{past ? srAmount(past.amount).replace(/\s*EUR$/, "") : "—"}</td>;
            })}
          </tr>)}</tbody>
        </table></div>
      </section>
    </>}

    <section><h2>Šta ove cene znače?</h2>
      <p>Nadležno ministarstvo na Kosovu (MINTI) objavljuje najviše maloprodajne cene goriva. To nije cena svake pumpe, pa pre točenja proverite iznos na samoj pumpi.</p>
      <p>Svaka objava važi za datum koji je u njoj naveden. Novu objavu dodajemo tek kada proverimo izvor, pa može kasniti.</p>
      {row && <p>Izvor: {row.sources.map((source, index) => <span key={source.url}>{index > 0 && " · "}<a href={source.url}>{source.publisher}, {srDate(row)}</a></span>)}{row.document && <> · <a href={row.document.url}>originalni dokument</a></>}</p>}
    </section>

    <section><h2>Nastavljate put u Albaniju?</h2>
      {albania?.prices.diesel && <p>Poslednja prijavljena cena dizela u Albaniji je {regionalAmount(albania.prices.diesel, albania.currency, "en")} po litru ({srDate(albania)}). Cene su u albanskim lekima (ALL) i razlikuju se od pumpe do pumpe.</p>}
      <nav className="ksShare" aria-label="Planiranje puta">
        <a className="editorialAction editorialActionPrimary" href="/trip-cost-calculator" hrefLang="en">Trošak puta (na engleskom)</a>
        <a className="editorialAction" href="/fuel-prices/albania" hrefLang="en">Cene u Albaniji (na engleskom)</a>
        <a className="editorialAction" href="/road-status" hrefLang="en">Putevi u Albaniji (na engleskom)</a>
      </nav>
    </section>
  </main>;
}
