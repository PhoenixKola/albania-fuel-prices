import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { readStorage, writeStorage } from "../utils/storage";
import { useHydrated } from "../utils/hydration";

type Options<T> = {
  deserialize?: (raw: string) => T;
  serialize?: (value: T) => string;
};

// Keeps writes visible for the session when localStorage refuses them.
const written = new Map<string, string>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/**
 * Returns [value, setValue, ready]. Prerendered HTML is adopted with the default value;
 * ready turns true once the stored value is in use.
 */
export function useLocalStorageState<T>(key: string, initialValue: T, initialOptions: Options<T> = {}) {
  // Callers pass inline objects and defaults; keeping the first ones keeps identities stable.
  const [options] = useState(initialOptions);
  const [fallback] = useState(initialValue);
  const raw = useSyncExternalStore(subscribe, () => written.get(key) ?? readStorage(key), () => null);
  const ready = useHydrated();

  const value = useMemo(() => {
    if (raw == null) return fallback;
    try {
      return options.deserialize ? options.deserialize(raw) : (raw as unknown as T);
    } catch {
      return fallback;
    }
  }, [raw, fallback, options]);

  const set = useCallback(
    (next: T) => {
      const serialized = options.serialize ? options.serialize(next) : String(next);
      written.set(key, serialized);
      writeStorage(key, serialized);
      listeners.forEach(listener => listener());
    },
    [key, options]
  );

  return [value, set, ready] as const;
}
