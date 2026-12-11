import React, { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { Grade, PricedStation } from "../../../../shared/stationPrices";
import { eligible, validMoney } from "../../../../shared/stationPrices";
import { stationAlertKey, STATION_ALERT_LIMIT, type StationAlert } from "../../../../shared/stationAlerts";
import { changeStationAlert, readStationAlerts, stationAlertsEnabled } from "../../notifications/stationAlerts";
import { requestPriceAlertPermissionAsync, syncPriceAlertBackgroundTaskAsync, parsePriceAlertRules } from "../../notifications/priceAlerts";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_PRICE_ALERTS_KEY } from "../../constants/storage";
import type { Theme } from "../../theme/theme";
import { stationsPalette } from "./stations.styles";

export default function StationAlertEditor({ station, grade, lang, theme, close }: {
  station: PricedStation | null; grade: Grade; lang: "en" | "sq"; theme: Theme; close: () => void;
}) {
  const sq = lang === "sq";
  const p = stationsPalette(theme);
  const [rules, setRules] = useState<StationAlert[] | null>(null);
  const [target, setTarget] = useState("");
  const [direction, setDirection] = useState<StationAlert["direction"]>("below");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void readStationAlerts().then(value => { if (active) setRules(value); }).catch(() => {
      if (active) setStatus(sq ? "Alarmet nuk mund të lexohen." : "Could not read saved alerts.");
    });
    return () => { active = false; };
  }, [sq]);
  const key = station ? stationAlertKey({ stationId: station.id, grade }) : "";
  const existing = rules?.find(rule => stationAlertKey(rule) === key);
  const reading = station?.prices.find(price => price.grade === grade);
  const fresh = !!reading && eligible(reading);
  const control = { minHeight: 48, padding: 10, borderWidth: 1, borderColor: p.inkSoft, borderRadius: 8, justifyContent: "center" as const };
  const button = (label: string, action: () => void) => <Pressable accessibilityRole="button" disabled={busy} onPress={action} style={control}><Text style={{ color: p.ink }}>{label}</Text></Pressable>;

  async function update(id: string, value: StationAlert | null, wantsPermission = false) {
    if (busy || !stationAlertsEnabled) return;
    setBusy(true);
    try {
      if (wantsPermission && !(await requestPriceAlertPermissionAsync())) {
        setStatus(sq ? "Leja e njoftimeve nuk është dhënë." : "Notification permission was declined.");
        return;
      }
      setRules(await changeStationAlert(id, value));
      const national = parsePriceAlertRules(await AsyncStorage.getItem(STORAGE_PRICE_ALERTS_KEY));
      await syncPriceAlertBackgroundTaskAsync(national.length > 0);
      setStatus(sq ? "Ndryshimi u ruajt." : "Change saved.");
    } catch {
      setStatus(sq ? "Ndryshimi nuk u ruajt. Kontrolloni kufirin e alarmeve." : "Could not save the change. Check the alert limit.");
    } finally { setBusy(false); }
  }

  if (!stationAlertsEnabled) return null;
  const below = sq ? "Në ose nën prag" : "At or below";
  const above = sq ? "Në ose mbi prag" : "At or above";
  return <View style={{ gap: 8, paddingVertical: 10 }}>
    <Text accessibilityRole="header" style={{ color: p.ink }}>{sq ? "Alarmet për stacionet" : "Station price alerts"}</Text>
    <Text style={{ color: p.inkSoft }}>{sq ? "Android mund t’i vonojë kontrollet në sfond. Përdoren vetëm çmimet e fundit të raportuara për të njëjtin karburant." : "Android may delay background checks. Alerts use recent reported prices for the exact fuel grade."}</Text>
    {rules && station && fresh && <View style={{ gap: 8 }}>
      <Text style={{ color: p.ink }}>{station.address} · {grade} · {reading.eur} EUR/L</Text>
      {existing && button(sq ? "Përdor pragun e ruajtur" : "Use saved threshold", () => { setTarget(existing.threshold); setDirection(existing.direction); })}
      {button(direction === "below" ? below : above, () => setDirection(d => d === "below" ? "above" : "below"))}
      <TextInput value={target} onChangeText={setTarget} keyboardType="decimal-pad" accessibilityLabel={sq ? "Pragu në EUR për litër" : "Threshold in EUR per litre"} placeholder={reading.eur} placeholderTextColor={p.inkSoft} style={[control, { color: p.ink }]} />
      {button(sq ? "Ruaj alarmin" : "Save station alert", () => {
        const threshold = target.trim().replace(",", ".");
        if (!validMoney(threshold) || (!existing && rules.length >= STATION_ALERT_LIMIT)) {
          setStatus(sq ? "Vendosni një prag të vlefshëm. Kufiri është 12 alarme." : "Enter a valid threshold. The limit is 12 alerts.");
          return;
        }
        void update(key, { stationId: station.id, grade, currency: "EUR", threshold, direction, paused: false, stationLat: station.lat, stationLon: station.lon }, true);
      })}
    </View>}
    {rules?.map(rule => <View key={stationAlertKey(rule)} style={{ gap: 6 }}>
      <Text style={{ color: p.ink }}>{rule.stationId.split(":")[1]} · {rule.grade} · {rule.direction === "below" ? below : above} {rule.threshold} EUR/L</Text>
      {button(rule.paused ? (sq ? "Rifillo" : "Resume") : (sq ? "Pezullo" : "Pause"), () => void update(stationAlertKey(rule), { ...rule, paused: !rule.paused }))}
      {button(sq ? "Fshi alarmin" : "Delete alert", () => void update(stationAlertKey(rule), null))}
    </View>)}
    {!!status && <Text accessibilityLiveRegion="polite" style={{ color: p.ink }}>{status}</Text>}
    {button(sq ? "Mbyll alarmet" : "Close alerts", close)}
  </View>;
}
