import { Linking, Platform } from "react-native";

export async function openMaps(lat: number, lon: number, label?: string) {
  const q = encodeURIComponent(label ? `${label}` : `${lat},${lon}`);
  const url =
    Platform.OS === "ios"
      ? `http://maps.apple.com/?q=${q}&ll=${lat},${lon}`
      : `geo:${lat},${lon}?q=${lat},${lon}(${q})`;

  try { await Linking.openURL(url); return true; } catch {
    const destination = encodeURIComponent(`${lat},${lon}`);
    try { await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${destination}`); return true; }
    catch { return false; }
  }
}
