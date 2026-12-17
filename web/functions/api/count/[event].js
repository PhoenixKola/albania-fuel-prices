// One fixed category per request. No body, query string, user identifier or
// referrer is used. Pages request logs can be filtered by the endpoint path.
const allowed = new Set(["rental","trip","detour","directions","android","share","english","albanian","budget","alert","widget"]);
export function onRequest({ request, params, env }) {
  const url = new URL(request.url);
  if (request.method !== "POST" || request.headers.get("Origin") !== url.origin ||
      url.search || !allowed.has(params.event)) return new Response(null, { status: 400 });
  if (request.headers.get("DNT") !== "1" && request.headers.get("Sec-GPC") !== "1") {
    if (env.EVENTS) env.EVENTS.writeDataPoint({ indexes: [params.event], blobs: [params.event], doubles: [1] });
    else console.log("site-action", params.event);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
