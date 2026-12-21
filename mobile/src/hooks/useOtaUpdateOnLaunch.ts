import { useEffect } from "react";
import * as Updates from "expo-updates";

export function useOtaUpdateOnLaunch() {
  useEffect(() => {
    let cancelled = false;

    async function checkAndApplyUpdate() {
      if (__DEV__ || !Updates.isEnabled) return;

      try {
        const update = await Updates.checkForUpdateAsync();
        if (cancelled || !update.isAvailable) return;

        // Downloaded now, applied on the next cold start: reloading mid-session would wipe what the user is doing.
        await Updates.fetchUpdateAsync();
      } catch {
        // Keep startup resilient if the update server or network is unavailable.
      }
    }

    checkAndApplyUpdate();

    return () => {
      cancelled = true;
    };
  }, []);
}
