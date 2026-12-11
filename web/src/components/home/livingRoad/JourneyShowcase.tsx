import { useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import type { Lang } from "../../../models/i18n";
import { FUEL_TYPES, type CountryPrices, type FuelType, type LatestEurope } from "../../../models/fuel";
import type { TDict } from "../../../locales";
import type { Currency } from "../../../models/currency";
import type { FxRates } from "../../../utils/currency";
import { fuelLabel, getEurPrice } from "../../../utils/fuel";
import { regionalAmount, regionalDate, regionalNames, resolveRegionalPrice } from "../../../config/regionalNotices";
import { formatFuelPrice } from "../../../utils/priceDisplay";
import { describeMarketDate, marketDate } from "../../../models/marketDate";
import { tripSearch } from "../../../utils/trip";
import { RoadCar, RouteTrail, ScenePlate } from "./SceneLayers";
import { ROAD_SCENE, pct } from "./scenes";
import { journeyProgress, sampleRoad } from "./roadPath";
import { JOURNEY_CONSUMPTION_LIMIT, JOURNEY_KM_LIMIT, estimateJourney, formatJourneyCost } from "./journey";
import { useSceneTheme, useSeenOnce } from "./useSceneEnvironment";

type Props = {
  t: TDict;
  lang: Lang;
  data: LatestEurope | null;
  country: string;
  selected: CountryPrices | null;
  fuelType: FuelType;
  setFuelType: (fuel: FuelType) => void;
  currency: Currency;
  fxRates: FxRates | null;
  allPerEur: number;
  km: number;
  consumption: number;
  onKmChange: (km: number) => void;
  onConsumptionChange: (consumption: number) => void;
};

const copy = {
  en: {
    kicker: "Journey estimate",
    title: "See the fuel cost of the drive ahead.",
    text: "Set the distance and your car's consumption. The estimate uses the selected national reference price, not a promise of what one pump will charge.",
    distance: "Distance",
    consumption: "Consumption",
    fuel: "Fuel",
    litres: "Fuel needed",
    cost: "Estimated fuel cost",
    basis: "Price used",
    noData: "Reference prices are not available right now, so no cost is shown.",
    noPrice: (fuel: string, country: string) => `No ${fuel} reference price is reported for ${country}. Choose another market, or enter the pump price you see in the trip calculator.`,
    invalid: `Enter a distance up to ${JOURNEY_KM_LIMIT.toLocaleString("en-GB")} km and a consumption up to ${JOURNEY_CONSUMPTION_LIMIT} L/100 km, both above zero.`,
    full: "Open the full trip calculator",
    fullNote: "Multi-country legs and return trips. Fill-up and budget tools are further down this page.",
    schematic: "Road positions are schematic, not a map.",
    perLitre: "/L",
  },
  sq: {
    kicker: "Vlerësimi i udhëtimit",
    title: "Shiko koston e karburantit për rrugën përpara.",
    text: "Vendos distancën dhe konsumin e makinës. Vlerësimi përdor çmimin orientues kombëtar të zgjedhur, jo një premtim për çmimin e një pompe të caktuar.",
    distance: "Distanca",
    consumption: "Konsumi",
    fuel: "Karburanti",
    litres: "Karburanti i nevojshëm",
    cost: "Kostoja e vlerësuar",
    basis: "Çmimi i përdorur",
    noData: "Çmimet orientuese nuk janë të disponueshme tani, prandaj nuk shfaqet kosto.",
    noPrice: (fuel: string, country: string) => `Nuk raportohet çmim orientues për ${fuel} në ${country}. Zgjidh një treg tjetër ose shëno çmimin që sheh në pompë te llogaritësi i udhëtimit.`,
    invalid: `Vendos një distancë deri në ${JOURNEY_KM_LIMIT.toLocaleString("sq-AL")} km dhe një konsum deri në ${JOURNEY_CONSUMPTION_LIMIT} L/100 km, të dyja mbi zero.`,
    full: "Hap llogaritësin e plotë të udhëtimit",
    fullNote: "Disa vende dhe udhëtime vajtje-ardhje. Mjetet për mbushje dhe buxhet janë më poshtë në këtë faqe.",
    schematic: "Pozicionet në rrugë janë skematike, jo hartë.",
    perLitre: "/L",
  },
} as const;

type NumberFieldProps = {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  sliderMax: number;
  onCommit: (value: number) => void;
};

function parseDraft(raw: string) {
  const trimmed = raw.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(trimmed)) return null;
  const n = Number(trimmed.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Slider for the common range plus a typed field for exact values beyond it. */
function NumberField({ label, unit, value, min, max, step, sliderMax, onCommit }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(value);
  const parsed = draft == null ? value : parseDraft(draft);
  const invalid = parsed == null || parsed <= 0 || parsed > max;

  const onType = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setDraft(next);
    const n = parseDraft(next);
    if (n != null) onCommit(n);
  };

  return (
    <div className="lrField">
      <div className="lrFieldHead">
        <label htmlFor={`${id}-n`}>{label}</label>
        <span className="lrFieldInput">
          <input
            id={`${id}-n`}
            inputMode="decimal"
            autoComplete="off"
            value={shown}
            aria-invalid={invalid || undefined}
            aria-describedby={`${id}-u`}
            onChange={onType}
            onBlur={() => setDraft(null)}
          />
          <span id={`${id}-u`}>{unit}</span>
        </span>
      </div>
      <input
        className="lrRange"
        type="range"
        aria-label={`${label} (${unit})`}
        min={min}
        max={sliderMax}
        step={step}
        value={Math.min(sliderMax, Math.max(min, value))}
        onChange={(event) => {
          setDraft(null);
          onCommit(Number(event.target.value));
        }}
        style={{ ["--fill" as string]: `${((Math.min(sliderMax, Math.max(min, value)) - min) / (sliderMax - min)) * 100}%` }}
      />
    </div>
  );
}

export default function JourneyShowcase(props: Props) {
  const { t, lang, data, country, selected, fuelType, setFuelType, currency, fxRates, allPerEur, km, consumption, onKmChange, onConsumptionChange } = props;
  const c = copy[lang];
  const theme = useSceneTheme();
  const sceneRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const seen = useSeenOnce(sceneRef);
  const regional = resolveRegionalPrice(country, fuelType, allPerEur);
  const priceEur = regional?.eur ?? getEurPrice(selected, fuelType);
  const estimate = estimateJourney(km, consumption, priceEur);
  const dated = describeMarketDate(marketDate(selected, data?.as_of), lang);
  const fuelName = regional ? regionalNames[regional.fuel][lang === "sq" ? 1 : 0] : fuelLabel(t, fuelType);
  const progress = seen && estimate.status !== "invalid" ? journeyProgress(km) : 0;
  const markers = useMemo(() => ROAD_SCENE.markers.map((value) => {
    const pose = sampleRoad(ROAD_SCENE.road, journeyProgress(value));
    return { value, left: pct(pose.x, ROAD_SCENE.width), top: pct(pose.y, ROAD_SCENE.height) };
  }), []);

  const legCountry = /^[\p{L} .'-]{1,80}$/u.test(country) ? country : "Albania";
  const legKm = estimate.status === "invalid" ? "100" : String(Math.round(km * 10) / 10);
  const cons = estimate.status === "invalid" ? "7" : String(Math.round(consumption * 10) / 10);
  const fullHref = `/trip-cost-calculator${tripSearch({ legs: [{ country: legCountry, km: legKm }], consumption: cons, fuel: fuelType, roundTrip: false })}`;

  const litres = estimate.litres == null ? "—" : `${estimate.litres.toFixed(1)} L`;
  const cost = formatJourneyCost(country, estimate.costEur, currency, fxRates, allPerEur);

  return (
    <section id="journey" className="lrJourney" data-theme-art={theme} aria-labelledby="home-journey-title" tabIndex={-1}>
      <div className="lrJourneyScene" ref={sceneRef}>
        <div className="lrJourneyStage">
          <ScenePlate art={ROAD_SCENE.art} theme={theme} sizes="100vw" />
          <RouteTrail road={ROAD_SCENE.road} trailRef={trailRef} />
          {markers.map((marker) => (
            <span key={marker.value} className="lrMarker" style={{ left: marker.left, top: marker.top }} aria-hidden="true">{marker.value} km</span>
          ))}
          <RoadCar road={ROAD_SCENE.road} carBase={ROAD_SCENE.carBase} progress={progress} theme={theme} trailRef={trailRef} />
        </div>
        <p className="lrJourneySchematic">{c.schematic}</p>
      </div>

      <div className="lrJourneyPanel">
        <header className="lrJourneyIntro">
          <span className="homeEyebrow">{c.kicker}</span>
          <h2 id="home-journey-title">{c.title}</h2>
          <p>{c.text}</p>
        </header>

        <div className="lrInstrument">
          <NumberField label={c.distance} unit="km" value={km} min={5} max={JOURNEY_KM_LIMIT} step={5} sliderMax={1000} onCommit={onKmChange} />
          <NumberField label={c.consumption} unit="L/100 km" value={consumption} min={3} max={JOURNEY_CONSUMPTION_LIMIT} step={0.1} sliderMax={20} onCommit={onConsumptionChange} />

          <div className="lrFuelPick" role="group" aria-label={c.fuel}>
            {FUEL_TYPES.map((fuel) => (
              <button key={fuel} type="button" className={fuel === fuelType ? "is-active" : ""} aria-pressed={fuel === fuelType} onClick={() => setFuelType(fuel)}>{fuelLabel(t, fuel)}</button>
            ))}
          </div>

          <dl className="lrReadout" aria-live="polite" aria-atomic="true">
            <div><dt>{c.litres}</dt><dd>{litres}</dd></div>
            <div className="lrReadoutCost"><dt>{c.cost}</dt><dd>{cost}</dd></div>
          </dl>

          <p className={`lrBasis${estimate.status === "ok" ? "" : " is-warning"}`} role={estimate.status === "ok" ? undefined : "status"}>
            {estimate.status === "invalid"
              ? c.invalid
              : estimate.status === "noPrice"
                ? ((data || regional) ? c.noPrice(fuelName, country) : c.noData)
                : regional
                  ? <><b>{c.basis}</b> {fuelName} · {country} · {regionalAmount(String(regional.amount), regional.notice.currency, lang)}{c.perLitre} · {regionalDate(regional.notice.date, lang)}</>
                  : <><b>{c.basis}</b> {fuelName} · {country} · {formatFuelPrice(country, priceEur, currency, fxRates)}{c.perLitre} · {data ? dated.plain : t.notAvailable}</>}
          </p>

          <Link className="homeButton homeButtonPrimary lrFullCalc" to={fullHref}>{c.full}<span aria-hidden="true">↗</span></Link>
          <p className="lrFullNote">{c.fullNote}</p>
        </div>
      </div>
    </section>
  );
}
