# Batch 3 technical handoff

Karburanti Sot team · 11 December 2026 · local growth-2026-dec

## Product changes

The English and Albanian Albania price pages link to the existing Android listing where a reader might want a national price alert. Stations links to the same listing for finding or saving stations on a phone. Links use ordinary HTTPS, so browsers without Google Play still have a web destination. App-link association remains deferred until Play signing can be verified. The public listing returned by search showed an older dropdown-focused description, with the displayed April 2026 update date. That indexed copy is not proof of the current Play Console text. The Desktop store folder contains English and Albanian copy, release notes and a real-device capture storyboard suitable for the existing package. Current app UI did not supply actual captured store assets in this batch.

Reference sharing uses a verified per-market date and source. Older readings have an explicit age caveat, and collection-only Kosovo does not qualify for this action. Compare shares name both sources and dates. Official retail-ceiling shares require a current verified retail decision. True Savings shares show the category, exact grade, observation dates, net result and assumptions. The links point to canonical public pages and omit GPS, station coordinates, station IDs and private routes. Web tries the platform share sheet, clipboard, then a selectable text field. Android uses the system share sheet. An example from the dated 7 December reference is “Albania · Diesel · national reference / 2.119 EUR/L · 2026-12-07 · [recorded source] / Older reading. Pump prices may differ.” When preparing a public post, generate it from the current app so it contains the actual source, preserve the date and units, and preview the canonical link before posting manually.

## Station alert contract and release gate

Both EXPO_PUBLIC_FR_STATION_PILOT and EXPO_PUBLIC_FR_STATION_ALERTS must be true. Keep the second switch off until on-device verification and the Batch 2 refresh and retention gates have passed. The editor is offered for a saved, eligible station and exact grade. A management view can pause or delete a stored rule even when the station is absent. Editing a threshold retains the last evaluated time so it cannot replay an already evaluated observation. Rules use station_price_alerts_v1, schema 1, a namespace independent of favorites and national alerts. There are at most 12. Rules store the official provider station ID, that public station's coordinates, exact grade, EUR threshold, direction, pause state and monotonic last-evaluated timestamp.

Foreground start/resume, app refresh and the existing Expo background task can call one serialized runner. It uses the existing notification permission and channel. The bounded session runner reuses the Batch 2 tile cache, limits checks to every 15 minutes at most, stops network work after 15 seconds, and processes only exact IDs in the returned tiles. A failed or cached read cannot fire an alert. National alert evaluation retains its existing logic. No user location is needed for alerts, and Android's background interval is best effort. The evaluator persists its currency/grade/time deduplication watermark before scheduling delivery to avoid repeats on process restart. If scheduling itself fails after that persistence, it waits for the next eligible source observation. Verify that behavior alongside permission denial, pause/delete, multiple restarts and resumption on the actual Android build.

## Widget release gate

Enable KS_ANDROID_FUEL_WIDGET=true during native prebuild to register the local AppWidgetProvider, RemoteViews resources and React bridge. The default has no receiver or bridge and therefore no Home action. When enabled, Home lets the user pin the current market/fuel selection to widget settings. The Android launcher adds the resizable widget separately. It displays EUR/L, market, fuel and source publication date with day/night resources. A three-day age check runs on launcher refresh, with no native network requests. The app overwrites its private widget snapshot only from validated cached or fetched reference data. Tap opens the app. Missing or unverified data is unavailable. Verify launcher add, 2×2 and wider resize, network loss, stale transition, app tap, theme change, large text, and RN new architecture bridge behavior on the accepted device build. Isolated Expo prebuild registered both receiver and package. Android AAPT2 resource compile/link and javac passed against Android 36 and RN 0.81.5. These checks do not establish launcher or full release runtime behavior.

[Android widget documentation](https://developer.android.com/develop/ui/views/appwidgets) · [Expo config plugins](https://docs.expo.dev/config-plugins/introduction/) · [Expo SDK 54 background task](https://docs.expo.dev/versions/v54.0.0/sdk/background-task/)

## Measurement and owner checks

The brief baseline is 106 organic clicks in 28 days, 15 installed audience on 8 December and 17 AdMob impressions in 28 days. Installed audience, active devices and ad impressions have different denominators. Account dashboards were unavailable in this turn. Capture first complete post-release 28 days and the preceding 28 days in the same timezone. Record platform, country/locale and reporting lag. No new event collection or identifiers were added.

| Signal | Denominator and source |
|---|---|
| Organic traffic | GSC Performance → Search results, 28 full days. Filter Albania EN/SQ, Kosovo, Stations and pilot URL separately. Export Pages, Queries, Countries and Devices. Review URL Inspection and retain brand/nonbrand split. Anonymized queries are partial. |
| Page entry and performance | Cloudflare Web Analytics for karburantisot.com. Export views by path, referrer and device where available. Consent and blocking affect observed sample. This dashboard has no verified outbound-click event for the new link. |
| Store listing and conversion | Play Console acquisition reporting for the existing package. Export store-listing visitors and acquisitions in the same view, by country, listing language and traffic source where available. Conversion uses acquisitions divided by eligible listing visitors, never clicks or installed devices. |
| Device audience and retention | Play Console Statistics, split installed audience and active-device metrics. Report day-7/30 only if the account has a legitimate cohort denominator. Never infer cohorts from device totals. |
| Station results | Pilot tester sessions with explicit consent. Count success with priced eligible results, success without prices, outside coverage, unavailable and cache fallback. Report each against all searches in the test sample. |
| Alerts and sharing | Tester checklist for setup, enabled permission and visible OS delivery. A generated notification or share-sheet opening does not establish an open, delivery or referral. Referred visits can be described only where existing referrer reporting exposes them. |
| Ads | AdMob impressions and earnings are separate operating stats. They do not count as active devices. |

Data Safety review before release: compare the actual signed package's merged permissions and SDK inventory with the existing Play responses. Review foreground station location, selected place searches, destination hosts and retention. Review AdMob's SDK-declared data categories and purposes, Expo Updates requests for this build, installation/config identifiers where applicable, and actual opt-out behavior. Local alert and widget state does not introduce another tracking service. The root privacy policy and the public policy copy document the optional local features. Review the Play form against the actually enabled flags and SDK versions as part of Batch 5. The cached public listing displayed “No data collected” and “No data shared” claims. Treat them as items for owner verification rather than carrying them forward automatically. [Play Data Safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469)

## First tester round

Recruit 10–20 voluntary testers after release readiness. Give each a few tasks rather than asking everyone to complete the entire list.

1. Find the Android link from an English or Albanian price page.
2. Confirm store language, title and description match the app.
3. Open the installed app with location denied.
4. Change fuel and market and identify the source date.
5. Search an Albanian town manually.
6. Use GPS for a station search, then revoke it and retry.
7. Find a French pilot price with an exact grade and report date.
8. Switch to an unsupported location and identify the coverage limit.
9. Save a station and reopen the app.
10. Enter a detour that produces a loss and identify why.
11. Create a station alert after granting permission.
12. Try notification denial, then check duplicate prevention.
13. Pause, resume and delete a rule.
14. Add, resize and tap the launcher widget.
15. Test offline and identify a stale widget/price.
16. Share a card and check that the recipient can identify fuel, price type and date.
17. Repeat key flows with larger text, light/dark and TalkBack.

Ask “What did you expect next?”, “Which source date did you rely on?”, “Did anything look like a guaranteed pump price?”, and “What would bring you back?” Gather only the minimum notes needed. Do not collect precise location or screenshots with personal information.
