import { Link } from "react-router-dom";
import { calculatorNotice, regionalAmount, regionalDate } from "../../config/regionalNotices";
import type { LatestEurope } from "../../models/fuel";
import type { Lang } from "../../models/i18n";
import { formatNumber } from "../../utils/localeFormat";
import { litrePrice } from "../../utils/money";

type Props = { data: LatestEurope | null; lang: Lang };

const ROUTES = [
  { en: "Tirana to Shkodër", sq: "Tiranë–Shkodër", km: 100, consumption: 6.8 },
  { en: "Tirana to Ohrid", sq: "Tiranë–Ohër", km: 135, consumption: 6.8 },
  { en: "Tirana to Podgorica", sq: "Tiranë–Podgoricë", km: 160, consumption: 6.8 },
  { en: "Tirana to Pristina", sq: "Tiranë–Prishtinë", km: 260, consumption: 6.8 },
];

export default function HomeEditorialDeepDive({ data, lang }: Props) {
  const sq = lang === "sq";
  const link = (to: string, label: string) => <Link className="inlineLink" to={to}>{label}</Link>;
  const diesel = (country: string) => {
    const value = data?.countries.find((row) => row.country === country)?.diesel_eur;
    return typeof value === "number" ? litrePrice(value, lang) : sq ? "pa të dhëna" : "no reading";
  };
  const notice = calculatorNotice("AL")?.notice;
  const price = notice?.prices.diesel;
  const routes = ROUTES.map((route) => {
    const litres = (route.km / 100) * route.consumption;
    return { name: route[lang], km: route.km, litres: formatNumber(litres, lang, { min: 1, max: 1 }), cost: notice && price ? regionalAmount(price, notice.currency, lang, litres) : null };
  });

  return (
    <article className="contentPage">
      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Çmimet e karburantit në Shqipëri" : "Fuel prices in Albania"}</h2>
        {notice ? <p className="contentBody">{sq
          ? <>Njoftimi i fundit për Shqipërinë mban datën {regionalDate(notice.date, lang)}. Që nga 18 dhjetori 2026 nuk caktohen më çmime tavan, ndaj çmimin e sotëm e gjen vetëm në pompë. {link("/insights/how-albania-fuel-retail-market-works", "Çfarë ndryshoi")}</>
          : <>The last notice for Albania is dated {regionalDate(notice.date, lang)}. Since 18 December 2026 no price ceilings are set, so today&apos;s price is only the one you see at the pump. {link("/insights/how-albania-fuel-retail-market-works", "What changed")}</>}</p> : null}
        <p className="contentBody">{sq
          ? <>Llogaritësit nisin nga ky çmim i datuar dhe të lejojnë të shkruash atë që sheh në pikë.</>
          : <>The calculators start from that dated price and let you type in the one you see at the station.</>}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Shembuj udhëtimesh nga Tirana" : "Example trips from Tirana"}</h2>
        <p className="contentBody">{sq
          ? `Një drejtim, me konsum 6,8 L/100 km${notice && price ? ` dhe naftë ${regionalAmount(price, notice.currency, lang)} për litër (${regionalDate(notice.date, lang)})` : ""}. Distancat janë të përafërta.`
          : `One way at 6.8 L/100 km${notice && price ? ` with diesel at ${regionalAmount(price, notice.currency, lang)} per litre (${regionalDate(notice.date, lang)})` : ""}. Distances are approximate.`}</p>
        <ul className="contentList">
          {routes.map((route) => <li key={route.name}>{route.name} ({route.km} km): {route.litres} L{route.cost ? `, ${sq ? "rreth" : "about"} ${route.cost}` : ""}</li>)}
        </ul>
        <p className="contentBody">{sq
          ? <>Për rrugën tënde përdor {link("/trip-cost-calculator", "llogaritësin e udhëtimit")} ose lexo {link("/road-trip-fuel-guide", "udhëzuesin për udhëtime të gjata")}.</>
          : <>For your own route, use the {link("/trip-cost-calculator", "trip calculator")} or read the {link("/road-trip-fuel-guide", "road trip fuel guide")}.</>}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Nafta në vendet e afërta të BE-së" : "Diesel in nearby EU countries"}</h2>
        <p className="contentBody">{sq
          ? <>Referencat e fundit javore janë {link("/fuel-prices/greece", "Greqi")} {diesel("Greece")}, {link("/fuel-prices/italy", "Itali")} {diesel("Italy")} dhe {link("/fuel-prices/croatia", "Kroaci")} {diesel("Croatia")} për litër. Buletini i BE-së nuk mbulon Shqipërinë, Kosovën, Malin e Zi dhe Maqedoninë e Veriut.</>
          : <>The latest weekly references are {link("/fuel-prices/greece", "Greece")} {diesel("Greece")}, {link("/fuel-prices/italy", "Italy")} {diesel("Italy")} and {link("/fuel-prices/croatia", "Croatia")} {diesel("Croatia")} per litre. The EU bulletin does not cover Albania, Kosovo, Montenegro or North Macedonia.</>}</p>
      </section>

      <section className="contentSection">
        <h2 className="contentHeading">{sq ? "Pyetje të shpeshta" : "Frequently asked questions"}</h2>
        <h3 className="contentFaqQuestion">{sq ? "A janë këto çmime në kohë reale?" : "Are these real-time prices?"}</h3>
        <p className="contentFaqAnswer">{sq
          ? "Jo. Referencat e BE-së dalin një herë në javë, ndërsa njoftimet e Kosovës vlejnë për datën e shënuar. Vetëm në Francë tregojmë çmime të raportuara nga vetë pikat."
          : "No. EU references come out once a week, and Kosovo notices apply to the date they state. Only in France do we show prices reported by the stations themselves."}</p>
        <h3 className="contentFaqQuestion">{sq ? "Pse çmimi në pompë është ndryshe?" : "Why is the price at my pump different?"}</h3>
        <p className="contentFaqAnswer">{sq
          ? "Referencat janë mesatare kombëtare. Çdo pikë vendos çmimin e vet sipas vendndodhjes, konkurrencës dhe kohës së furnizimit."
          : "References are national averages. Each station sets its own price depending on location, competition and when it last took a delivery."}</p>
        <h3 className="contentFaqQuestion">{sq ? "Nga vijnë shifrat?" : "Where do the figures come from?"}</h3>
        <p className="contentFaqAnswer">{sq
          ? <>Çdo burim dhe llogaritje përshkruhet te {link("/methodology", "metodologjia")}.</>
          : <>Every source and calculation is described in the {link("/methodology", "methodology")}.</>}</p>
      </section>
    </article>
  );
}
