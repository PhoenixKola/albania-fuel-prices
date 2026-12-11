import { useCallback, useEffect, useMemo, useState } from "react";
import type { CountryPrices, LatestEurope } from "../models/fuel";

type Params = {
  /** Reference resolved at build time; identical to the prerendered HTML. */
  initial: LatestEurope;
  /** Same-origin endpoint re-read on an explicit refresh. */
  url: string;
  resolve: (raw: unknown) => LatestEurope | null;
  country: string;
  setCountry: (next: string) => void;
};

export function useFuelData({ initial, url, resolve, country, setCountry }: Params) {
  const [data, setData] = useState<LatestEurope>(initial);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const countries = useMemo(() => data.countries.map((c) => c.country), [data]);

  useEffect(() => {
    if (data.countries.length && !data.countries.some((c) => c.country === country)) setCountry(data.countries[0].country);
  }, [data, country, setCountry]);

  const selected: CountryPrices | null = useMemo(
    () => data.countries.find((c) => c.country === country) ?? data.countries[0] ?? null,
    [data, country],
  );

  const refresh = useCallback(async () => {
    setError("");
    setRefreshing(true);
    try {
      const response = await fetch(url, { cache: "no-cache" });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const next = resolve(await response.json());
      if (!next) throw new Error("Invalid reference data");
      // A cached older file never replaces a newer accepted week.
      setData((current) => (next.as_of >= current.as_of ? next : current));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRefreshing(false);
    }
  }, [url, resolve]);

  return { data, error, loading: false, refreshing, countries, selected, refresh };
}
