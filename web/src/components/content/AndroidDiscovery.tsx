import { PLAY_STORE_URL } from "../../config/constants";
import type { Lang } from "../../models/i18n";

export default function AndroidDiscovery({ lang, stations = false }: { lang: Lang; stations?: boolean }) {
  const sq = lang === "sq";
  return <p className="contentBody androidDiscovery">
    {stations ? (sq ? "Gjeni dhe ruani stacione në telefon. " : "Find and save stations on your phone. ") :
      (sq ? "Ruani një alarm për çmimin orientues në Android. " : "Save a national reference price alert on Android. ")}
    <a className="inlineLink" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
      {sq ? "Shiko në Google Play" : "See the Android app on Google Play"}
    </a>
  </p>;
}
