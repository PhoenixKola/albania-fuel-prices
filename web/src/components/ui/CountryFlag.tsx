import { getFlagImgUrl, getIso2ForCountry } from "../../utils/countryFlag";

/** Flag emoji show as letters on Windows, so flags are always drawn from an image. */
export default function CountryFlag({ country, className = "countryFlagImg" }: { country: string; className?: string }) {
  const iso2 = getIso2ForCountry(country);
  return iso2 ? <img src={getFlagImgUrl(iso2)} alt="" aria-hidden="true" className={className} /> : null;
}
