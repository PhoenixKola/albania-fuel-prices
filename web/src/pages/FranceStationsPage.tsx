import { useState } from "react";
import { FR_STATION_PILOT } from "../config/features";
import { FRANCE_TOOL_DESCRIPTION } from "../config/franceTool";
import { stationLicence, stationSource } from "../../../shared/stationPrices";
import StationPricePilot from "../components/meta/StationPricePilot";
import TripSelect from "../components/content/TripSelect";

type Status = { state: string; checkedAt: string | null; latestObservedAt: string | null };
const stamp = (value: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(value));

export function FranceStationsContent({ interactive, status }: { interactive: boolean; status?: Status | null }) {
  const [radius, setRadius] = useState(10_000);
  return <main className="contentPage" id="fr-station-tool" lang="fr">
    <header className="contentHero contentHeroSimple">
      <p className="contentHeroBadge">France métropolitaine · Prix déclarés en EUR/L</p>
      <h1 className="contentHeroTitle">Prix des carburants en France par station</h1>
      <p className="contentHeroText">{FRANCE_TOOL_DESCRIPTION}</p>
    </header>
    {interactive && FR_STATION_PILOT
      ? <><div className="stationRadiusField">
          <TripSelect label="Rayon autour de la ville" value={String(radius)} onChange={value => setRadius(Number(value))}
            options={[5_000, 10_000, 30_000].map(value => ({ value: String(value), label: `${value / 1000} km` }))} />
        </div><StationPricePilot center={null} radius={radius} lang="fr" /></>
      : <section className="contentSection">
          <h2 className="contentHeading">Rechercher une station par ville</h2>
          {status?.checkedAt && status.latestObservedAt && !["unavailable", "disabled"].includes(status.state)
            ? <p>Flux contrôlé le {stamp(status.checkedAt)}. Dernier prix déclaré dans le lot le {stamp(status.latestObservedAt)} (heure de Paris). {status.state === "degraded" && "Le dernier lot validé est conservé pendant l’interruption."}</p>
            : <p>Le flux de prix ne peut pas être confirmé sur cette page. Consultez la carte officielle si les recherches sont indisponibles.</p>}
          <p>{interactive ? "La recherche intégrée est indisponible." : "Activez JavaScript pour lancer une recherche."} Le sélecteur couvre notamment Paris, Lyon, Marseille, Lille, Strasbourg, Nice, Bordeaux et Toulouse.</p>
        </section>}
    <section className="contentSection">
      <h2 className="contentHeading">Estimer le coût du détour</h2>
      <p>Choisissez le même carburant dans les deux stations. Multipliez l’écart de prix par le nombre de litres, puis retirez le coût du carburant consommé pendant le détour. Saisissez les kilomètres supplémentaires réels, aller et retour si nécessaire. Le rayon de recherche est une distance à vol d’oiseau.</p>
    </section>
    <section className="contentSection">
      <h2 className="contentHeading">Source et limites</h2>
      <p>Chaque prix correspond à une déclaration individuelle. L’outil met de côté les prix de plus de 72 heures pour le tri par prix et le calcul des économies. Les prix à la pompe, le service et l’ouverture peuvent changer. La recherche par ville ne demande pas votre position.</p>
      <p><a href={stationSource}>Données publiques du ministère français chargé de l’Économie</a> · <a href={stationLicence}>Licence Ouverte 2.0</a> · <a href="https://www.prix-carburants.gouv.fr/">Carte officielle des prix des carburants</a>.</p>
    </section>
  </main>;
}

export default function FranceStationsPage() {
  return <FranceStationsContent interactive />;
}
