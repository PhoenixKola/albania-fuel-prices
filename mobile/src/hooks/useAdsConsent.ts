import { useCallback, useEffect, useRef, useState } from "react";
import mobileAds, { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus, type AdsConsentInfo } from "react-native-google-mobile-ads";

export function useAdsConsent(enabled: boolean) {
  const [canLoadAds, setCanLoadAds] = useState(false);
  const [privacyOptions, setPrivacyOptions] = useState(false);
  const initialization = useRef<Promise<unknown> | null>(null);
  const busy = useRef(false);

  const apply = useCallback(async (info: AdsConsentInfo, isCurrent: () => boolean = () => true) => {
    if (!isCurrent()) return;
    setPrivacyOptions(info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED);
    if (!info.canRequestAds) { setCanLoadAds(false); return; }
    initialization.current ??= mobileAds().initialize().catch(error => { initialization.current = null; throw error; });
    await initialization.current;
    if (isCurrent()) setCanLoadAds(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    AdsConsent.gatherConsent().then(info => apply(info, () => active)).catch(() => { if (active) setCanLoadAds(false); });
    return () => { active = false; };
  }, [apply, enabled]);

  const showPrivacyOptions = useCallback(async () => {
    if (!enabled || !privacyOptions || busy.current) return false;
    busy.current = true;
    setCanLoadAds(false);
    try {
      await AdsConsent.showPrivacyOptionsForm();
      await apply(await AdsConsent.getConsentInfo());
      return true;
    } catch { return false; }
    finally { busy.current = false; }
  }, [apply, enabled, privacyOptions]);

  return { canLoadAds: enabled && canLoadAds, privacyOptions: enabled && privacyOptions, showPrivacyOptions };
}
