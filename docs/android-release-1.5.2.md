# Fuel Today 1.5.2 release checklist

## Google Play listing copy

Fuel Today helps drivers check weekly national fuel references across the EU, read dated fuel-price notices for Albania and Kosovo, estimate fuel costs, and find nearby mapped fuel stations. Station listings and opening hours are based on OpenStreetMap. They may differ from what is available at the pump.

Fuel Today is an independent app and does not represent any government or public authority. Sources include the European Commission Weekly Oil Bulletin, Albania's Customs and reporting from Albanian publishers, and Kosovo's Ministry of Industry, Entrepreneurship and Trade (MINTI).

- EU national references — https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en
- Albania official decisions — https://www.dogana.gov.al/c/172/njoftime
- Kosovo announcements — https://minti.rks-gov.net/lajme/

## Account-side checks before rollout

1. In Play Console, update the listing in the languages you publish. Review the Government apps declaration under App content. Update the Data safety answers from the actual production configuration, including AdMob SDK data and optional device coordinates sent for nearby stations. Verify how the station providers process or retain coordinates before claiming ephemeral handling. The [Google Play Data safety instructions](https://support.google.com/googleplay/android-developer/answer/10787469) and [AdMob SDK disclosure guide](https://developers.google.com/admob/android/privacy/play-data-disclosure) apply.
2. In AdMob, publish the European regulations message for the **Android app** in Privacy & messaging. The app gates ad requests on the SDK's consent result and exposes Privacy Choices in Settings when the SDK requires it. Confirm the message and the privacy-options form on a consent test device. The website's consent configuration belongs to a separate property. [Google's UMP setup](https://developers.google.com/admob/android/privacy)
3. In App Bundle Explorer, inspect the uploaded production bundle's DEX size and all three optimization metrics. Google applies the 25% minimum to each available metric for apps above 10 MB of DEX. Check Android vitals → Memory for the rolling P90 values on phone and tablet. An optimized configuration and a local build do not establish the uploaded bundle's scores or production memory compliance. [Google Play Product Requirements](https://support.google.com/googleplay/android-developer/answer/18852573)

## Device smoke before rollout

Install the Play test-track build over the previous version and check that saved markets and alerts survive. Check a valid price alert in the foreground and a background check with Android notification permission enabled. Repeat a station search with precise location, with approximate location, with permission denied and a manual Albania place, and after moving or resuming outside Albania. Check the enabled/disabled advertising paths with test ads. This release uses dated regional notices and weekly EU references, so alerts are best effort and depend on available evidence and Android background scheduling.
