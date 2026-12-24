import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** False on the server and while React adopts prerendered HTML; true for every render after that. */
export function useHydrated() {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}
