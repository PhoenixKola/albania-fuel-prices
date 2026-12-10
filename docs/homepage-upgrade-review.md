# Homepage upgrade review: "Living Road"

Local implementation of `albania-fuel-prices-homepage-living-road.md`. Nothing is committed, pushed or deployed. Prepared for owner review on 10 Dec 2026 by the Karburanti Sot team.

**Status: READY FOR OWNER LOCAL REVIEW** (not production-approved).

## 1. How to review it

```bash
cd web
npm run dev -- --port 5180 --strictPort     # http://localhost:5180/
# or the production build:
npm run build && npx vite preview --port 4190 --strictPort   # http://localhost:4190/
git checkout -- src/generated/              # npm run build refreshes these generated files; restore them afterwards
```

Verified at hand-off: the dev server answered HTTP 200 at **http://localhost:5180/**, and the preview of the final production build answered HTTP 200 at **http://localhost:4190/**. These servers were started in this session and stop when the session ends, so don't assume they're still running.

Things to try:

| What | How |
|---|---|
| Opening sequence | Open `/` in a fresh tab. It plays once per session: the route traces out from the pump and the board rows light up. Clear sessionStorage `karburanti-living-road-opened` to see it again. |
| Station board | Pick a fuel row, or choose another market from the country picker on the sign (Kosovo shows "Not reported" for LPG). The pump display switches to 95/D/LPG. |
| Departure | Click **Estimate this trip ↓**. The car pulls off the forecourt, the page scrolls to the journey and focus moves to it. |
| Journey | Drag the distance and consumption sliders, type an exact value (up to 10,000 km), or switch fuel. The car drives the scenic road, the trail follows it, and the readout updates. "Open the full trip calculator" carries the trip over. |
| Edge cases | 0, 20000, an empty field, LPG in a market without LPG, or blocking `raw.githubusercontent.com` in DevTools. Each shows no total; nothing falls back to €0. |
| Reduced motion | Turn on OS "reduce motion". There's no opening sequence and the car moves instantly; all content stays visible. |
| Dev lab | **http://localhost:5180/?lab** (dev server only): timeline override, named beats (pump / 25 / 100 / 300 / 1000 km), authored-path overlay, car scale, spring stiffness, replay opening. The production build drops it entirely (verified below). |

## 2. Concept

The hero is a **real place**: a small Albanian roadside station at blue hour (dark theme) or golden hour (light theme). Its pole-mounted price sign carries the **live board**: real DOM text, the selected market, three fuel rows, date, source, rank, the difference from the European average and the 7-day move. A teal hatchback waits at the pump. When the visitor asks for an estimate, **the same car drives off** along the painted road. The section below continues the same road through the valley, and the distance you enter decides how far the car goes. Fuel price, then distance, then cost: told as one drive rather than a stack of cards.

All text, numbers and controls are DOM. The generated artwork contains no text: the sign face, pump displays and road carry no painted characters, and the pump digits are DOM overlays.

## 3. Explored frames and the choice

Three style frames came from the Codex ImageGen bridge with the same brief (unbranded station, invented teal hatchback, blank sign face, no text, no spill).

| Frame | Camera | Verdict |
|---|---|---|
| **A** (chosen) | Elevated three-quarter diorama view; station on the right; road visible from the forecourt into the valley; calm sky on the left | The road is fully readable as a path, which the car motion needs. There's room for the headline, and the forecourt reads as a stage. |
| B | Low roadside, 35 mm | Most cinematic, but the road disappears behind the forecourt after a few metres, so there's nowhere to drive. |
| C | Panoramic S-curve from a hillside | Beautiful route, but the station is too small to carry a legible price sign. |

From A, a master was edited (reference-image edits, sequentially) to move the sign onto a pole behind the canopy (`master-desktop-v3.png`). v1's sign was too narrow for the board; v2's wide monolith hid the road. Day and dusk **plates** and a separate **portrait master** for phones were then derived from the master. The car is a cutout with real alpha, generated from a crop of the master so its paint, light and viewpoint match. The scenic road for the journey is a new camera "further down the same valley" with the master as its style reference.

## 4. C0–C7 decisions

- **C0: Baseline.** I captured the old homepage (8 theme × language × viewport shots plus a full page; screenshots since deleted, see section 9) and measured it (section 7). Its weak points: a fuel-spill image with no story, a board card detached from the art, and the phone price rows below the fold.
- **C1: Bridge.** I reused the working `aureon-public-site` Codex bridge unchanged (`tools/codex-imagegen/`, with licence and attribution). It runs sandboxed with `--ignore-user-config --ephemeral -s read-only`. I never read auth files and used no API key.
- **C2: Art direction.** Photoreal diorama, Albanian limestone, olive trees and cypresses, and the existing brand mint/emerald (#5ff2bd dark / #087b58 light). Linear scrims only, no radial "orbs"; weights 500–800; light theme gets golden hour, dark theme blue hour.
- **C3: Assets.** A 2.5D layered approach rather than 3D or image sequences: one camera, one path, so cutouts plus authored geometry give the best quality for the bytes. Plates are cover-fitted with container-query units, and every overlay (board, strip, pump light, car, route, canopy occluder) is placed in artwork pixel coordinates, so registration holds at any viewport. After the edits, the master and the plate differ by a mean of about 6.7/255, so nothing moved.
- **C4: Motion.** One `RoadMotion` controller per scene drives a critically damped spring with requestAnimationFrame. It is transform-only (`translate3d` + scale), with no React re-render per frame. The car follows a Catmull-Rom centreline sampled by distance (weighted by √width for perspective). It mirrors to the right-facing cutout when the road turns right. The route trail is a `pathLength=1` dash locked to the same progress. ResizeObserver re-measures mid-motion; IntersectionObserver stops work offscreen; everything is cleaned up on unmount. Distance maps to the road with `log1p(km/25)`, labelled **"Road positions are schematic, not a map."**
- **C5: Integration.**
  - On wide screens (≥1200px, or ≥960px landscape) the headline and actions form one column in stage coordinates, and the board sits on the sign.
  - On tall screens (phones, portrait tablets) the portrait plate sits in a band, the headline overlays the sky, and the board *continues the painted sign* below the band with a CSS steel frame. That keeps prices in the first screen on phones.
  - The hero, error Notice and journey sit in one gapless `lrRoadSequence`, with a matched ground-colour dissolve at the seam. The journey shares trip state with the existing quick-calc trip tab (one source of truth). Its full-calculator link pre-fills `/trip-cost-calculator`.
- **C6: Honesty rules.**
  - The estimate follows the `trip.ts` domain rules: km in (0, 10000], consumption in (0, 100], price finite and > 0.
  - A missing price shows litres but **no cost**, with a reason; it never shows €0 or a fallback.
  - When the feed fails, the board says "Unavailable" rather than "Not reported", and the journey explains no cost is shown. While data loads, the board shows "…" rather than "n/a" or "Date unavailable".
  - Observed or unverified markets keep their existing badges (`marketDate` helpers).
- **C7: Verification.** See sections 6–8.

## 5. Asset manifest (`web/public/assets/home/`, served under `/assets/*` with immutable caching)

Each plate has a ~200-character inline blur placeholder; see `docs/homepage-upgrade/runtime-assets.json`, generated by `docs/homepage-upgrade/tools/build-home-art.cjs` (it can no longer be re-run: its source PNGs were deleted with the evidence).

| File | AVIF bytes | WebP bytes |
|---|---:|---:|
| lr-wide-day-1536.v1 | 113,743 | 185,526 |
| lr-wide-day-1024.v1 | 57,451 | 95,696 |
| lr-wide-dusk-1536.v1 | 92,586 | 130,756 |
| lr-wide-dusk-1024.v1 | 45,149 | 64,454 |
| lr-tall-day-1024.v1 | 81,919 | 138,602 |
| lr-tall-day-720.v1 | 47,638 | 79,280 |
| lr-tall-dusk-1024.v1 | 67,450 | 95,474 |
| lr-tall-dusk-720.v1 | 39,316 | 55,032 |
| lr-road-day-1536.v1 (lazy) | 140,098 | 250,216 |
| lr-road-day-1024.v1 (lazy) | 71,217 | 121,258 |
| lr-road-dusk-1536.v1 (lazy) | 117,322 | 168,320 |
| lr-road-dusk-1024.v1 (lazy) | 58,122 | 83,854 |
| lr-car-day-480.v1 | 14,943 | 25,854 |
| lr-car-dusk-480.v1 | 15,146 | 24,594 |

Above-the-fold art per visit (one theme, one layout, AVIF):

- Desktop: about 108 KB dark, about 129 KB light.
- Phone at DPR 2: about 83 KB dark, about 97 KB light.

That's far below the review budgets (≤1 MB desktop, ≤600 KB mobile). Only one theme and one layout variant is requested; the scenic road is lazy.

Sources (the generated PNGs were deleted; prompts and log remain in `docs/homepage-upgrade/evidence/gen/`):

- Contents: 3 frames plus one portrait frame, 4 masters, 4 plates, 2 car cutouts, 2 scenic-road plates.
- 17 logged generations, each prompt in `prompts/`, all in `GENERATION_LOG.md`.
- The A-portrait frame failed when two jobs ran in parallel; every later generation ran sequentially.

## 6. Test matrix and commands

| Command (from `web/`) | Result |
|---|---|
| `npx tsc -b` | pass |
| `npx eslint` on every changed or new file | pass |
| `npm run lint` | 4 errors, all in **untouched** files (`EuropeChoroplethMap.tsx`, `WatchlistCard.tsx`); they predate this work |
| `npm test` | 52/52 pass, including the new `tests/livingRoad.test.ts` (road sampling, monotonicity, progress bounds, estimate rules, money formatting) |
| `npx playwright test` | 37/37 pass, including the new `tests/browser/home.spec.ts` (5 tests) |
| `npm run build` | pass: 58 routes prerendered, sitemap 44 URLs, SEO validation of 15 indexable routes; `src/generated/` restored afterwards |

`home.spec.ts` covers:

- Feed prices on the board, with a null LPG never shown as a price.
- Greece LPG, giving a €2.80 estimate.
- CTA scroll and focus.
- Typed, slider and keyboard input.
- An exact href match for the calculator link.
- Car motion.
- Invalid 0 / 20000 / zero-consumption input, giving no total.
- Reduced motion, with no opening and instant moves.
- Feed failure at 360px: "Unavailable", the retry Notice, no overflow.
- The production build ships **no lab** and keeps `#price-tool`.

One existing assertion in `travel.spec.ts` moved from the removed `.homeHeroQuickLinks` to the equivalent `.lrHeroLinks`; the test checks the same thing.

Manual and scripted browser checks (headless Chromium emulation, not real devices):

- Viewports: 360, 390, 768, 1024 landscape, 1100 portrait, 1200, 1440, 1920.
- Combinations: dark/light × EN/SQ.
- Scroll width: no horizontal overflow at any size.
- Behaviour: no console errors; resizing mid-motion settles correctly; quick-calc trip tab synced; country picker; all three fuels; error, loading and reduced-motion states.

Evidence: the before/after screenshot matrix, size and motion captures and the behaviour log (about 80 MB) were reviewed, then deleted at the owner’s request. Only the generation prompts and `GENERATION_LOG.md` remain.

- Helper scripts are in `docs/homepage-upgrade/tools/`.

No screen recording was made.

## 7. Payload and performance

Test profile (`tools/perf.cjs`): production build in `vite preview`, Playwright Chromium, dark theme, consent pre-set, cold cache.

- Desktop: 1440×900, 10 Mbps, 40 ms latency.
- Mobile: 390×844 at DPR 2, 1.6 Mbps, 150 ms latency, 4× CPU slowdown.

These are emulated figures, not field data.

| | Before (median of 3) | After (median of 5) | After (later sample of 3) |
|---|---|---|---|
| Desktop LCP | 1,304 ms | **932 ms** (884–968) | 1,028 ms (956–1,456) |
| Mobile LCP | 4,280 ms | **3,116 ms** (3,052–3,140) | 3,432 ms (3,220–3,688) |
| CLS | 0 | 0 | 0 |
| Transfer desktop / mobile | 476 / 476 KB | 532 / 449 KB | 531 / 449 KB |
| Images desktop / mobile | 221 / 221 KB | 267 / 185 KB | same |
| Main JS chunk (gzip) | 158.3 KB | 166.5 KB (+8.2 KB) | same |

The later sample ran on a busier machine, after builds and test runs; both are reported. Desktop LCP is well under 2.5 s. Mobile improved by about 1.1 s but stays above 2.5 s on this deliberately slow profile.

An early AVIF preload made mobile *worse* (3,420 ms), so it was reverted. The cause: the existing boot guard keeps `#root` hidden until the hero mounts, so JS is the critical path and a high-priority image competes with it.

JS grew by about 8 KB gzip for the scene controller, road geometry and journey. The dev lab is excluded from production (no lab code in `dist/assets`).

## 8. Fallbacks

- **Slow images:** an inline blur placeholder per plate; the board, CTA and links are usable before the art arrives.
- **No JS:** the existing SEO prerender of `/` is unchanged (separate static shell, validated by `validate:seo`).
- **Feed failure:** the board says "Unavailable", the journey shows no cost with an explanation, and the existing error Notice with **Try again** sits between the hero and the journey.
- **Missing fuel price:** litres shown, cost blank, with a reason.
- **Reduced motion:** no opening sequence and instant positions, with nothing hidden.
- **No WebGL needed**, and no permanent canvas.

## 9. Known limitations

- Car positions on the road are schematic (logarithmic), and the label says so. At 1000 km the car is small on the horizon by design. On phones it is small on the far road.
- Headless Chromium formats `sq-AL` short months in English ("7 Dec 2026"). Real browsers with full ICU show Albanian. This is pre-existing code (`formatMarketDate`).
- On narrow wide-layout screens (about 1024–1200px) the strip labels are tight; "NDAJ MESATARES" fits after rebalancing the columns, but only just.
- The navbar still says "Loading latest data…" when the feed fails. That's existing navbar behaviour, outside the homepage scope.
- No real-device or real-network measurement; the performance figures are emulated.
- The evidence PNGs were deleted, so `build-home-art.cjs` cannot rebuild the plates; the shipped WebP files in `web/public/assets/home/` are now the source of truth.

## 10. Diff summary

Modified:

- `web/src/components/content/HeroIntro.tsx`: rewritten as the Living Road hero; the file name and the `HomeHeroModel`/`HomeFreshness` exports are kept.
- `web/src/pages/HomePage.tsx`: trip state shared between the journey and quick calc, `startJourney`, the gapless road sequence, and JourneyShowcase inserted.
- `web/src/components/fuel/QuickCalcCard.tsx`: optional controlled trip props; fill-up and budget unchanged.
- `web/src/main.tsx`: the boot guard waits for `.lrHero[data-ready]`; the old intro is removed.
- `web/src/styles/global.css` and `home-signature.css`: the old intro and hero CSS removed.
- `web/src/components/fuel/FuelPulse.tsx`: Albanian mojibake fixed ("n?" → "në").
- `web/tests/browser/travel.spec.ts`: one selector updated.

Deleted:

- `web/src/utils/homeIntro.ts`
- `web/src/assets/journey-hero-{dark,light}.webp`: unreferenced after the rewrite.

New:

- `web/src/components/home/livingRoad/`: `roadPath`, `roadMotion`, `journey`, `scenes`, `useSceneEnvironment`, `SceneLayers`, `StationBoard`, `boardModel`, `JourneyShowcase`, `LivingRoadLab` (dev only), `livingRoad.css`.
- `web/public/assets/home/` (28 files).
- `web/tests/livingRoad.test.ts` and `web/tests/browser/home.spec.ts`.
- `tools/codex-imagegen/`.
- `docs/homepage-upgrade/` (evidence, tools, manifest) and this report.

Diff against tracked files: 11 files, +216 / −590. New source is about 1,800 lines including tests.

Preserved:

- `#price-tool`.
- The `home-after-primary-prices` ad slot and its `canShowAds` gating, line-for-line.
- Share/copy and refresh.
- The error Notice.
- Source and date disclosure.
- The SEO prerender.
- The routes `/trip-cost-calculator`, `/stations`, `/compare`, `/rankings` and `/road-status`.
- EN/SQ and light/dark.

Untouched: `ingest/`, `mobile/`, data collection, FX providers, deployment and ad contracts. Pre-existing work was preserved: at the start only the spec file was untracked, and it is unchanged. `web/src/generated/` was restored after each build.

Final `git status --short` (repository root):

```
 D web/src/assets/journey-hero-dark.webp
 D web/src/assets/journey-hero-light.webp
 M web/src/components/content/HeroIntro.tsx
 M web/src/components/fuel/FuelPulse.tsx
 M web/src/components/fuel/QuickCalcCard.tsx
 M web/src/main.tsx
 M web/src/pages/HomePage.tsx
 M web/src/styles/global.css
 M web/src/styles/home-signature.css
 D web/src/utils/homeIntro.ts
 M web/tests/browser/travel.spec.ts
?? albania-fuel-prices-homepage-living-road.md
?? docs/homepage-upgrade-review.md
?? docs/homepage-upgrade/
?? tools/
?? web/public/assets/
?? web/src/components/home/
?? web/tests/browser/home.spec.ts
?? web/tests/livingRoad.test.ts
```

## 11. Confirmations

- No commit, no push, no deploy. Nothing was staged; no stash, reset, clean or branch switch.
- No paid services and no new API keys. Images were made with the owner's existing signed-in Codex CLI through the sandboxed bridge; no auth files were read and no tokens were printed.
- No fabricated prices: every figure comes from the live feed or the bundled accepted snapshot, and an unknown price gives no total.
- No changes outside the homepage scope, apart from the tests, docs, tooling and assets listed above.
- Owner approval is not claimed.

**READY FOR OWNER LOCAL REVIEW**
