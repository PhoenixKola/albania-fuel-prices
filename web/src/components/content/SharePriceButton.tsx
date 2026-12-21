import { countAction } from "../../services/events";
import { useState } from "react";
import { shareLabel, type ShareLang } from "../../../../shared/priceShare";

export default function SharePriceButton({ text, lang }: { text: string | null; lang: ShareLang }) {
  const [copy, setCopy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (!text) return null;
  async function share(value: string) {
    setCopied(false);
    setCopy(null);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text: value });
        countAction("share");
        return;
      }
    } catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    try {
      await navigator.clipboard.writeText(value);
      countAction("share");
      setCopied(true);
    } catch { setCopy(value); }
  }
  const label = lang === "sq" ? "Teksti për kopjim" : "Text to copy";
  return <div>
    <button type="button" className="btn btn-ghost shareButton" onClick={() => void share(text)}>{shareLabel(lang)}</button>
    {copied && <span role="status"> {lang === "sq" ? "U kopjua" : "Copied"}</span>}
    {copy === text && <label>{label}<textarea readOnly rows={5} value={copy} onFocus={event => event.currentTarget.select()} /></label>}
  </div>;
}
