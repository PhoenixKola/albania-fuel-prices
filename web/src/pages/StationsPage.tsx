import AndroidDiscovery from "../components/content/AndroidDiscovery";
import { Link } from "react-router-dom";
import type { TDict } from "../locales";
import NearbyStationsCard from "../components/meta/NearbyStationsCard";
import RoadStatusLink from "../components/road/RoadStatusLink";
import type { Lang } from "../models/i18n";
import AdsterraNativeAd from "../components/ads/AdsterraNativeAd";
import StationNotes from "../components/content/StationNotes";
import { FR_STATION_PILOT } from "../config/features";

type Props = { t: TDict; lang: Lang; radiusM: number; setRadiusM: (value: number) => void };

export default function StationsPage({ t, lang, radiusM, setRadiusM }: Props) {
  const sq = lang === "sq";
  return (
    <>
      {FR_STATION_PILOT ? <p className="travelNotice stationPilotEntry"><strong>{sq ? "Në Francë?" : "Driving in France?"}</strong>{" "}
        {sq ? "Shihni çmimet e raportuara në stacione sipas qytetit, pa ndarë vendndodhjen." : "See reported station prices by city, without sharing your location."}{" "}
        <Link className="inlineLink" to="/fr/prix-carburants" lang="fr">Prix des carburants en France →</Link></p> : null}
      <NearbyStationsCard pilotLang={lang} t={t} radiusM={radiusM} setRadiusM={setRadiusM} />
      <RoadStatusLink lang={lang} />
      <AndroidDiscovery lang={lang} stations />
      <AdsterraNativeAd location="stations-after-map-tool" />
      <StationNotes sq={sq} t={t} />
    </>
  );
}
