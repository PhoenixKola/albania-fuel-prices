# Web data and growth operations

## Publication and monitoring

The Europe workflow tries at 06:15, 09:17 and 15:20 UTC. GitHub may start scheduled jobs later. A successful refresh can legitimately keep the same dates. The Commission releases weekly readings. The Albania and Kosovo pages use the effective dates of their own evidence. Compare [data status](https://karburantisot.com/methodology#data-status) with the workflow summary and the Fuel data stream health issue. A rejected EU file fails the verification job while other accepted updates can still deploy. A correctly disclosed regional notice awaiting review produces a warning in the live-site check and stays in the Fuel data stream health issue. Missing review markers and mismatched published dates still fail verification.

## Regional notice automation

Kosovo uses local pinned English and Albanian OCR models against the official dated ministry image. Only aligned fuel amounts with high confidence, matching passes, verified units, date and effective time are accepted. The original link and SHA-256 are retained. Unsupported layouts, source revisions and conflicting readings stay in the health issue. The Albanian price board closed on 18 December 2026. Preserve earlier price ceilings as historical data and require actual pump prices for current estimates.

## Publish a reviewed notice without editing files

Open **Actions → Update fuel data (Europe) → Run workflow** on main. Leave the form empty for a regular refresh. Only use the optional fields for a newer retail ceiling after personally checking the evidence.

- For Kosovo, paste the dated MINTI news URL and the exact ministry image URL as evidence. Enter the start date and time in local time, e.g. `2026-12-17 10:00`. The importer verifies the page date and image link, fingerprints the document and takes a multi-day end date from the dated URL. The reviewer must read the amounts.
- For Albania, paste two independent matching articles from RTSH, Shqiptarja.com or Koha Jonë. Use the effective date and include the local time where stated. The result is labelled a reported ceiling. The official decision review process remains separate.
- Enter diesel, unspecified-grade petrol and gas in ALL/L for Albania or EUR/L for Kosovo using decimal points. Only select autogas if the document explicitly identifies automotive LPG. Confirm the review checkbox. If fuel types, units or sources differ from the form, use the existing reviewed import process instead.
- Confirm the ingest summary and deployment. Revisions to existing dates require evidence review in version control. The form retains up to 30 recent records per market. Older records remain in Git. If a source changes or no reliable notice exists, never advance a date manually to clear a warning.

## Web tools

The [planner](https://karburantisot.com/fuel-planner) stores one alert in this browser. It reads `/data/notice-prices.json` on opening, tab return and every 15 minutes while open. It compares the exact fuel and market, skips expired daily notices and skips non-daily notices over three days old. Browser notification permission is optional. Closed-browser delivery is unsupported. Test by saving a threshold just above a current notice, dismissing the message, reloading and removing the alert.

The [widget builder](https://karburantisot.com/market-report#embed) previews the selected market, fuel, language and theme. Embedded pages have separate frame permissions and no indexing. For search issues check generated HTML, reciprocal alternates, sitemap dates and visible sources before requesting indexing.

## Measurement

Production sends one category per eligible event to the Pages Function at `/api/count/:event`. It omits credentials, uses the origin as the referrer and sends no form values. DNT and GPC skip counting. Only that URL pattern runs a Function. Check Pages Functions logs for `site-action`. For durable reporting, bind an Analytics Engine dataset as `EVENTS` to Pages production and redeploy. Category is stored in blob1 and index1, count in double1. The log fallback alone does not provide a 30-day dashboard.

Review after 30 days. Compare Search Console clicks for the Albanian pages, Cloudflare visits, completed calculations (trip, detour, budget), alert saves, shares, widget copies, language switches, directions, Android and rental clicks. Each calculation requires an edit and a valid result. Clicks are not proof of installs or bookings. Reconcile confirmed commissions with the affiliate dashboard and ad revenue with the ad dashboard. Calculate revenue per 1,000 visits as 1,000 × confirmed total revenue ÷ visits over the same period. Review low-traffic pages before adding markets.
