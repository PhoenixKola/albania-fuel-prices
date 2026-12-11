import { savingsShare } from "../../../../shared/priceShare";
import StationAlertEditor from "./StationAlertEditor";
import { stationAlertsEnabled } from "../../notifications/stationAlerts";
import React, { useEffect, useState } from "react";
import { Share, Linking, Pressable, Text, TextInput, View } from "react-native";
import type { Theme } from "../../theme/theme";
import { stationsPalette } from "./stations.styles";
import { coveredArea, decimalInput, frenchPlaces, pilotCopy, pricedRows, stationDisplayNumber, stationGrades, stationQuery, stationSource, trueSavings, type Center, type Grade, type StationSearch } from "../../../../shared/stationPrices";

const query = stationQuery("https://karburantisot.com/station-data/fr");
const inputs = [["litres", "50"], ["distance", ""], ["consumption", "7"], ["travel", ""]] as const;

type Props = {
  center: Center | null;
  radius: number;
  lang: "en" | "sq";
  theme: Theme;
  favorites: ReadonlySet<string>;
  toggleFavorite: (id: string) => void;
};

export default function StationPricePilot({ center, radius, lang, theme, favorites, toggleFavorite }: Props) {
  const c = pilotCopy[lang];
  const palette = stationsPalette(theme);
  const [alertStation, setAlertStation] = useState<string | null>(null);
  const [expanded, expand] = useState(false);
  const [place, setPlace] = useState("");
  const [grade, setGrade] = useState<Grade>("Gazole");
  const [sort, setSort] = useState<"distance" | "price">("distance");
  const [candidate, setCandidate] = useState("");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(inputs));
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState(0);
  const active = frenchPlaces.find(p => p.name === place) ?? center;
  const lat = active?.lat;
  const lon = active?.lon;
  const key = `${lat}/${lon}/${radius}/${retry}`;
  const [loaded, setLoaded] = useState<{ key: string; result: StationSearch } | null>(null);
  useEffect(() => {
    if (!expanded || lat == null || lon == null || !coveredArea({ lat, lon })) return;
    const controller = new AbortController();
    void query({ lat, lon }, radius, controller.signal).then(result => {
      if (!controller.signal.aborted) setLoaded({ key, result });
    });
    return () => controller.abort();
  }, [expanded, lat, lon, radius, key]);
  const result = loaded?.key === key ? loaded.result : null;
  const rows = pricedRows(result, grade, sort);
  const comparable = pricedRows(result, grade, "distance").filter(row => row.comparable);
  const baseline = comparable[0];
  const selected = comparable.slice(1).find(row => row.id === candidate);
  const estimate = baseline && selected ? trueSavings(+baseline.reading!.eur, +selected.reading!.eur,
    decimalInput(values.litres), decimalInput(values.distance), decimalInput(values.consumption), decimalInput(values.travel)) : null;
  const num = (n: number, digits = 2) => stationDisplayNumber(n, digits, lang);
  const stamp = (iso: string) => iso.slice(0, 16).replace("T", " ") + " UTC";
  const ink = { color: palette.ink };
  const muted = { color: palette.inkSoft };
  const control = { minHeight: 48, padding: 10, borderWidth: 1, borderColor: palette.inkSoft, borderRadius: 8, justifyContent: "center" as const };
  const button = (label: string, onPress: () => void, selected?: boolean) =>
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={control}>
      <Text style={ink}>{selected ? "✓ " : ""}{label}</Text>
    </Pressable>;
  const group = { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 8 };
  const lastPage = Math.max(0, Math.ceil(rows.length / 8) - 1);
  const pageIndex = Math.min(page, lastPage);
  return <View style={{ gap: 10, paddingVertical: 12 }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} style={control} onPress={() => expand(x => !x)}>
      <Text style={ink}>{c.title} {expanded ? "−" : "+"}</Text>
    </Pressable>
    {expanded && <>
      <Text style={muted}>{c.intro}</Text>
      {button(c.source, () => { void Linking.openURL(stationSource).catch(() => {}); })}
      {stationAlertsEnabled && button(lang === "sq" ? "Menaxho alarmet" : "Manage station alerts", () => setAlertStation(""))}
      {stationAlertsEnabled && alertStation !== null && <StationAlertEditor key={alertStation + grade} station={rows.find(row => row.id === alertStation && row.comparable && favorites.has(row.id)) ?? null} grade={grade} lang={lang} theme={theme} close={() => setAlertStation(null)} />}
      <Text style={ink}>{c.place}</Text>
      <View style={group}>{button(c.gps, () => { setPlace(""); setPage(0); }, place === "")}
        {frenchPlaces.map(p => button(p.name, () => { setPlace(p.name); setPage(0); }, place === p.name))}</View>
      <Text style={ink}>{c.grade}</Text>
      <View style={group}>{stationGrades.map(g => button(g, () => { setGrade(g); setCandidate(""); setPage(0); }, grade === g))}</View>
      <Text style={ink}>{c.sort}</Text><View style={group}>
        {button(c.nearest, () => { setSort("distance"); setPage(0); }, sort === "distance")}
        {button(c.cheapest, () => { setSort("price"); setPage(0); }, sort === "price")}
      </View>
      <Text accessibilityLiveRegion="polite" style={muted}>
        {!active || !coveredArea(active) ? c.locationOnly : !result ? c.loading : result.status !== "ok" ? c.unavailable :
          `${c.checked} ${stamp(result.checkedAt)} · ${rows.length} · ${num(radius / 1000, 0)} km${result.cached ? ` · ${c.cached}` : ""}${rows.length === 0 ? ` · ${c.empty}` : ""}`}
      </Text>
      {result?.status === "unavailable" && button(c.retry, () => setRetry(n => n + 1))}
      {rows.slice(pageIndex * 8, pageIndex * 8 + 8).map(row => <View key={row.id} style={control}>
        <Text style={ink}>{row.address} · {row.city} · {num(row.km, 1)} km</Text>
        <Text style={muted}>{row.reading ? `${num(+row.reading.eur, 3)} EUR/L · ${c.observed} ${stamp(row.reading.observedAt)}${row.comparable ? "" : ` · ${c.older}`}` : c.missing}</Text>
        <View style={group}>
          {button(favorites.has(row.id) ? c.unfavorite : c.favorite, () => toggleFavorite(row.id), favorites.has(row.id))}
          {stationAlertsEnabled && row.comparable && favorites.has(row.id) && button(lang === "sq" ? "Alarm ?mimi" : "Price alert", () => setAlertStation(row.id))}
          {row.comparable && row.id !== baseline?.id && button(c.candidate, () => setCandidate(row.id), selected?.id === row.id)}
        </View>
      </View>)}
      <View style={group}>
        {pageIndex > 0 && button(lang === "sq" ? "Mbrapa" : "Previous", () => setPage(pageIndex - 1))}
        {pageIndex < lastPage && button(c.more, () => setPage(pageIndex + 1))}
      </View>
      {comparable.length > 1 && <View style={{ gap: 10 }}>
        <Text accessibilityRole="header" style={ink}>{c.savings}</Text>
        <Text style={muted}>{c.baseline} · {baseline.address}, {baseline.city} · {num(+baseline.reading!.eur, 3)} EUR/L</Text>
        {selected && <>
          <Text style={ink}>{c.candidate} {selected.address}, {selected.city} · {num(+selected.reading!.eur, 3)} EUR/L</Text>
          {inputs.map(([name]) => <View key={name}><Text style={ink}>{c[name]}</Text>
            <TextInput accessibilityLabel={c[name]} keyboardType="decimal-pad" style={[control, ink]} value={values[name]} onChangeText={value => setValues(v => ({ ...v, [name]: value }))} />
          </View>)}
          <Text accessibilityLiveRegion="polite" style={ink}>{estimate ? `${c.net}: ${num(estimate.net)} EUR · ${estimate.breakEvenKm == null ? c.noGap : `${c.breakEven}: ${num(estimate.breakEvenKm, 1)} km`}` : c.invalid}</Text>
        </>}
        {estimate && selected && baseline && button(lang === "sq" ? "Ndaj kursimin" : "Share savings", () => {
          const message = savingsShare({
            grade, baselineEur: baseline.reading!.eur, candidateEur: selected.reading!.eur,
            baselineDate: baseline.reading!.observedAt, candidateDate: selected.reading!.observedAt,
            litres: decimalInput(values.litres), km: decimalInput(values.distance), consumption: decimalInput(values.consumption),
            travel: decimalInput(values.travel), net: estimate.net,
          }, lang);
          void Share.share({ message }).catch(() => {});
        })}
        <Text style={muted}>{c.limits}</Text>
      </View>}
    </>}
  </View>;
}
