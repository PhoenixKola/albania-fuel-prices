# Batch 1: fuel intelligence engine (technical handoff)

Status: implemented on local branch `growth-2026-dec`. It has not been pushed, deployed or built for Android.

## What changed

### 1. Bugs fixed

- **Same-date conflict blocked everything.** The ingest used to fail with `SOURCE_DATE_CONFLICT` and abort, which also blocked Kosovo. It now quarantines only the Europe stream. `selectEurope` in `ingest/decision.ts` never throws.
- **`selectSource` flipped to the backup provider.** When the primary was unchanged, the old function switched to the backup even when the backup's table was no newer. Now an unchanged primary stays `UNCHANGED`. A different provider replaces the table only with a strictly newer publication date, and that is recorded as a source break.
- **Trends mixed providers.** Trends and history statistics now use only the trailing run of points from the same source (`sameSourceRun` in `ingest/trends.ts` and `web/scripts/historyStats.ts`). After a provider switch, the lines restart instead of joining two methods.

### 2. Independent streams (`ingest/run.ts`)

Run them all with `npm run run`, or a subset with `npm run run -- --streams=europe,kosovo-reference,al-decisions,xk-rules,eu-weekly`. One stream's failure never blocks another.

| Stream | Source | Output | Notes |
|---|---|---|---|
| `europe` | tolls.eu (Cargopedia blocked) | legacy `latest/history/trends` | Never fetches a provider marked `blocked` in the registry |
| `kosovo-reference` | Fuelo | legacy Kosovo row | Zero rows are rejected; Kosovo stays `historical-fallback` |
| `al-decisions` | Customs notices → Board decision pages | `data/v2/official.json` (AL) | At most 3 new pages per run; pages older than the newest accepted decision are skipped |
| `xk-rules` | MINTI sitemap (discovery only) + reviewed imports | `data/v2/official.json` (XK) | New fuel announcements quarantine the stream until reviewed |
| `eu-weekly` | European Commission Weekly Oil Bulletin xlsx | `data/v2/eu-weekly.json` | CC BY 4.0; 27 member states; 12 weeks kept |

A normal run makes about 8 requests: tolls, Fuelo, the Customs index plus up to 3 pages, the MINTI sitemap index and news sitemap, and the bulletin page plus the xlsx. Each request has a 15–30 s timeout, 2 attempts and an 8 MB cap. User-Agent: `KarburantiSot-ingest/2.0 (+https://karburantisot.com)`.

### 3. Versioned data (`data/v2/`, additive)

- `sources.json` (`karburanti.sources.v1`): the source registry. Each source records its terms, redistribution status, automation policy, cadence, timestamp meaning, failure policy and evidence.
- `official.json` (`karburanti.official.v1`): official ceilings (AL) and margin rules (XK). Amounts are decimal strings in native currency and unit. Each record has a decision number and date, an `effective_from` with an explicit offset, `expires_at` (null means no end date was stated, not that the decision is permanent), `superseded_by`, and verification details.
- `eu-weekly.json` (`karburanti.eu-weekly.v1`): EU national references, EUR/L, from the Monday collection date. Not used by any UI yet.
- `status.json` (`karburanti.status.v1`): per-stream `ok | unavailable | quarantined | invalid | disabled`. `since` and `detail` change only on a status transition, so a healthy day does not create a commit.
- `manifest.json`: path, bytes and SHA-256 of each v2 file. It is written last.

All writes go to a temporary file, then a rename. Unchanged files are not rewritten.

**Regulation status** is computed by clients with the same rule in three places: `ingest/v2/contracts.ts`, `web/src/models/official.ts` and `mobile/src/utils/official.ts`. A web test checks parity with the ingest version.

- `current`: the effective date is no more than 30 days ago, and the record was rechecked within 8 days.
- `unconfirmed`: any other case. It is shown as a dated record with no 50 L figure.
- `expired` and `superseded`: as named.

### 4. Legacy compatibility

`data/latest.json`, `history.json` and `trends.json` keep their exact schema. The full live run on 2026-12-11 left all three byte-identical. Installed Android clients (validated with `validFuelPayload` in mobile tests) see no change. Official ceilings never enter legacy files, averages, rankings, trends or alerts.

### 5. Rankings

A row with `provenance` (`historical-fallback` or `date-unverified`) is excluded from every rank, average and "cheapest/most expensive" figure, and a note explains the exclusion. This covers:

- Web: `RankingCard`, the Home hero, the country page hero, the Home editorial summary, and the generated analysis rankings (`observedOnLatest`).
- Mobile: Rankings, the Home market pulse, and Compare.

Today this removes the 20 October Kosovo reading.

### 6. User-facing modules

- Web: `OfficialRegulationCard` appears on `/fuel-prices/albania`, `/sq/cmimet-e-karburanteve-ne-shqiperi` and `/fuel-prices/kosovo`. It is rendered by React and by prerender (`renderToStaticMarkup`), so the no-JS HTML matches.
- Mobile: `OfficialModule` appears on Home when the market is Albania or Kosovo. It fetches `data/v2/official.json` from raw GitHub, validates it, caches it in AsyncStorage (refreshed at most every 6 h) and shows nothing when no valid file is available.

  Until the branch is on `main`, that URL returns 404, so the module stays hidden. That is the intended fail-closed behaviour.
- The methodology page now names the provider from `latest.json`, not a hard-coded "Cargopedia".

### 7. Health and workflow (`.github/workflows/update-data.yml`)

- Runs `npm test` before ingest.
- Stages `data/v2/*.json` together with the legacy files.
- Keeps one deduplicated issue, "Fuel data stream health". It is created or updated while `health_alerts != none`, and closed with a comment when every stream is healthy. The existing publication-date issue is unchanged.
- Thresholds (days without success): europe 3 (or a source more than 10 days old), kosovo-reference 14, al-decisions 3, xk-rules 3, eu-weekly 10.

## Runbook

### Reviewed import (for rules that cannot be parsed safely, such as MINTI)

```
cd ingest
npm run review -- template XK > review/candidates/<ID>.json   # fill it in from the official page
npm run review -- check review/candidates/<ID>.json          # dry run validation
npm run review -- accept review/candidates/<ID>.json --reviewer "<name or team>"
npm run review -- list
npm run review -- revoke <ID> --reviewer "<name>" --reason "<why>"   # audit copy kept in review/revoked/
```

`review/candidates/` is git-ignored. `review/accepted/` is committed and merged on every run.

### Other situations

- **A Customs page fails to parse.** If it is newer than the latest accepted decision, the stream is `quarantined`, `checked_on` becomes null (so the UI shows "unconfirmed") and the health issue lists the URL. Check the page, then either extend the parser (with a fixture and test in `ingest/tests/fixtures/`) or import the decision manually.
- **The provider changes.** The Europe table switches only on a strictly newer date. History keeps the old points with their `source`, and trends restart from the new provider.

## Migration notes

- **Cargopedia is blocked.** Its terms prohibit bots and redistribution without consent, so it is never fetched. Europe moves to tolls.eu at tolls.eu's next newer publication; until then the 2026-12-07 Cargopedia table stays accepted. Andorra is missing from tolls.eu and will be carried forward as `historical-fallback` (excluded from rankings).
- **tolls.eu rights are unclear.** No terms were found. The owner should ask for permission, or Batch 2/4 can move EU markets to the Weekly Oil Bulletin (CC BY 4.0, already ingested). Non-EU markets would still need a source.
- **Fuelo has published only zero placeholders for Kosovo since 11 Nov 2026.** Kosovo has no current national reference. The MINTI margin rule is shown as text only, and no pump price is derived from it.
- **MINTI rule `XK-MINTI-2026-12-07`** was imported with reviewer "Karburanti Sot team" and needs owner confirmation.
- **Latest Albanian decision:** no. 6 of 10 Oct 2026. Decisions 4–6 were parsed. Older pages (nos. 1–3) use free-prose layouts and are skipped as history.

## Batch 2 handoff

- **Station prices:** no lawful, free, per-station price feed exists for Albania or Kosovo. The station-price leads for France, Italy, Spain and the UK in `sources.json` are `not-implemented` and need terms review before any ingestion. Do not infer station prices from ceilings.
- **True savings:** use `official.json` only when its status is `current`. Show ceilings as maximums, never as station prices.
- **Possible Europe replacement:** `eu-weekly.json` could replace tolls.eu for the 27 EU states, with a declared source break.

## Tests

- Ingest: 26 tests (`npm test`) and `npm run typecheck`.
- Web: 57 tests, including `tests/official.test.ts`.
- Mobile: 30 tests, including `tests/official.test.ts`, which covers the legacy reader, stale-ranking exclusion and alert safety.
