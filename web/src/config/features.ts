// The public language picker uses the existing client-side translation system.
// Albania has a URL-backed SQ counterpart; other routes retain local preferences.
export const ALBANIAN_ENABLED = true;

// Vite inlines import.meta.env in the browser bundle; prerender scripts run in Node and read process.env.
const nodeEnv = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
export const FR_STATION_PILOT = (import.meta.env?.VITE_FR_STATION_PILOT ?? nodeEnv?.VITE_FR_STATION_PILOT) === "true";
