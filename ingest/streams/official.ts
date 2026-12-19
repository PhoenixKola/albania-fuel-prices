import { closedAlbaniaNotice, AL_BOARD_CLOSURE } from "../../shared/albaniaBoard";
import { AL_CUSTOMS_INDEX, parseCustomsDecision, parseCustomsIndex } from "../providers/alCustoms";
import { XK_MINTI_SITEMAP, fuelAnnouncementsSince, newestNewsSitemap } from "../providers/xkMinti";
import { validateCeiling, validateRule, type MarginRule, type MarketRegulation, type OfficialCeiling } from "../v2/contracts";

export type StreamOutcome = {
  status: "updated" | "unchanged" | "unavailable" | "quarantined" | "invalid" | "disabled";
  detail: string;
  sourceDate: string | null;
  /** Actionable message for the deduplicated health issue. */
  alert?: string;
};

type FetchText = (url: string) => Promise<string>;

const DAY = 86_400_000;
const MAX_NEW_PAGES = 3;
/** checked_on is rewritten at most this often when nothing else changes, to avoid daily data commits. */
const CHECK_REFRESH_DAYS = 6;
/** Board decisions are usually weeks apart at most; a longer silence in the Customs list is a discovery gap, not proof none exist. */
export const AL_DISCOVERY_GAP_DAYS = 21;

const today = (now: Date) => now.toISOString().slice(0, 10);

function refreshedCheck(previous: string | null, changed: boolean, now: Date) {
  if (changed || !previous || now.getTime() - Date.parse(`${previous}T00:00:00Z`) >= CHECK_REFRESH_DAYS * DAY) return today(now);
  return previous;
}

/** Newest first; each older record points at the one that replaced it. */
export function chainSupersession<T extends { id: string; superseded_by: string | null }>(records: T[], start: (r: T) => string): T[] {
  const unique = new Map<string, T>();
  for (const r of records) unique.set(r.id, r);
  const sorted = [...unique.values()].sort((a, b) => start(b).localeCompare(start(a)) || b.id.localeCompare(a.id));
  return sorted.map((r, i) => ({ ...r, superseded_by: i === 0 ? null : sorted[i - 1].id }));
}

const ceilingStart = (c: OfficialCeiling) => new Date(c.effective_from).toISOString();
const ruleStart = (r: MarginRule) => new Date(r.effective_from ?? r.published_at).toISOString();

export async function runAlbaniaDecisions(
  previous: MarketRegulation | undefined,
  manual: OfficialCeiling[],
  fetchText: FetchText,
  now: Date,
): Promise<{ regulation: MarketRegulation; outcome: StreamOutcome }> {
  const base: MarketRegulation = previous ?? { index_url: AL_CUSTOMS_INDEX, checked_on: null, ceilings: [], rules: [] };
  const merge = (ceilings: OfficialCeiling[]) => chainSupersession([...ceilings, ...manual.map(validateCeiling)], ceilingStart).slice(0, 40);
  let index: string;
  try {
    index = await fetchText(AL_CUSTOMS_INDEX);
  } catch (error) {
    const ceilings = merge(base.ceilings);
    return { regulation: { ...base, ceilings }, outcome: { status: "unavailable", detail: `Customs notices index unavailable: ${String(error instanceof Error ? error.message : error)}`, sourceDate: ceilings[0]?.decision_date ?? null } };
  }
  const entries = parseCustomsIndex(index);
  if (!entries.length) {
    return { regulation: { ...base, checked_on: null, ceilings: merge(base.ceilings) }, outcome: { status: "invalid", detail: "Customs notices index lists no Board decisions; page layout may have changed.", sourceDate: null, alert: `Albanian Customs notices index (${AL_CUSTOMS_INDEX}) no longer lists Board decisions in a recognised format.` } };
  }

  const known = new Set(base.ceilings.map((c) => c.source_url));
  const newestKnown = base.ceilings.reduce<string | null>((max, c) => (max && max > c.decision_date ? max : c.decision_date), null);
  // Older unseen pages cannot change what is current; only the first run backfills them.
  const unseen = entries.filter((e) => !known.has(e.url) && (!newestKnown || e.titleDate >= newestKnown)).slice(0, MAX_NEW_PAGES);
  const accepted: OfficialCeiling[] = [];
  const quarantined: string[] = [];
  for (const entry of unseen) {
    try {
      accepted.push(parseCustomsDecision(await fetchText(entry.url), entry.url, now));
    } catch (error) {
      quarantined.push(`${entry.url} (${error instanceof Error ? error.message : String(error)})`);
    }
  }
  const ceilings = merge([...base.ceilings, ...accepted]);
  const latest = ceilings[0] ?? null;
  // A newer decision we could not parse means our latest is not confirmed latest.
  const newestUnparsed = quarantined.length > 0 && (!latest || unseen.some((e) => !accepted.some((a) => a.source_url === e.url) && e.titleDate >= latest.decision_date));
  const checked_on = newestUnparsed ? null : refreshedCheck(base.checked_on, accepted.length > 0, now);
  const regulation = { ...base, checked_on, ceilings };
  if (newestUnparsed) {
    return { regulation, outcome: { status: "quarantined", detail: `Accepted ${accepted.length}; quarantined ${quarantined.length}.`, sourceDate: latest?.decision_date ?? null, alert: `Albanian Board decision page(s) could not be parsed and need review: ${quarantined.join("; ")}. Import manually with \`npm run review\` after checking the official page.` } };
  }
  if (closedAlbaniaNotice(latest?.decision_date ?? "", today(now))) {
    return { regulation, outcome: { status: "disabled", detail: "Price board closed on " + AL_BOARD_CLOSURE.date + ". Earlier decisions are historical.", sourceDate: latest?.decision_date ?? null } };
  }
  const gapDays = latest ? Math.floor((now.getTime() - Date.parse(`${latest.decision_date}T00:00:00Z`)) / DAY) : null;
  const gap = gapDays !== null && gapDays >= AL_DISCOVERY_GAP_DAYS
    ? `The Customs notices list has published no Board decision since ${latest!.decision_date} (${gapDays} days). Newer decisions may exist elsewhere (financa.gov.al is behind bot protection and is not fetched); review the primary decision text and import it with \`npm run review\` if one applies.`
    : undefined;
  return { regulation, outcome: { status: accepted.length ? "updated" : "unchanged", ...(gap ? { alert: gap } : {}), detail: (gap ? "Discovery gap: no newer decision in the Customs list. " : "") + (accepted.length ? `Accepted ${accepted.map((a) => a.id).join(", ")}.` : `No new Board decision; latest ${latest?.id ?? "none"}.`) + (quarantined.length ? ` Skipped ${quarantined.length} older unparsed page(s).` : ""), sourceDate: latest?.decision_date ?? null } };
}

export async function runKosovoRules(
  previous: MarketRegulation | undefined,
  manual: MarginRule[],
  fetchText: FetchText,
  now: Date,
): Promise<{ regulation: MarketRegulation; outcome: StreamOutcome }> {
  const rules = chainSupersession(manual.map(validateRule), ruleStart);
  const base: MarketRegulation = { index_url: XK_MINTI_SITEMAP, checked_on: previous?.checked_on ?? null, ceilings: [], rules };
  const changed = JSON.stringify(previous?.rules ?? []) !== JSON.stringify(rules);
  const sourceDate = rules[0]?.published_at.slice(0, 10) ?? null;
  let candidates: Array<{ url: string; lastmod: string }>;
  try {
    const sitemapUrl = newestNewsSitemap(await fetchText(XK_MINTI_SITEMAP));
    if (!sitemapUrl) throw new Error("no news sitemap listed");
    const sitemap = await fetchText(sitemapUrl);
    const since = rules[0]?.published_at ?? new Date(now.getTime() - 30 * DAY).toISOString();
    const reviewed = new Map(rules.map((r) => [r.source_url, r.verification.verified_at_utc]));
    candidates = fuelAnnouncementsSince(sitemap, since).filter((c) => !reviewed.has(c.url) || Date.parse(c.lastmod) > Date.parse(reviewed.get(c.url)!));
  } catch (error) {
    return { regulation: base, outcome: { status: "unavailable", detail: `MINTI sitemap check failed: ${error instanceof Error ? error.message : String(error)}`, sourceDate } };
  }
  if (candidates.length) {
    return { regulation: { ...base, checked_on: null }, outcome: { status: "quarantined", detail: `${candidates.length} newer MINTI fuel announcement(s) await review.`, sourceDate, alert: `New or changed Kosovo MINTI fuel announcement(s) need review before the Kosovo rule can be shown as current: ${candidates.map((c) => `${c.url} (modified ${c.lastmod})`).join("; ")}` } };
  }
  return { regulation: { ...base, checked_on: refreshedCheck(base.checked_on, changed, now) }, outcome: { status: changed ? "updated" : "unchanged", detail: rules.length ? `Latest rule ${rules[0].id}; no newer announcement.` : "No accepted Kosovo rule; no fuel announcement in the last 30 days.", sourceDate } };
}
