import { localStorageColorSchemeManager, type MantineColorSchemeManager } from "@mantine/core";

import { type Appearance, storageKey, toScheme } from "./appearance.js";

export interface AppearanceState {
  initial: Appearance;
  value: Appearance | undefined;
  change: ((next: Appearance) => void) | undefined;
}
/** Mantine's manager for the saved choice, corrected for controlled values, resets elsewhere and blocked storage. */
export function createManager(state: AppearanceState): MantineColorSchemeManager & {
  /** Use the provider's options of the current render. */
  follow: (next: AppearanceState) => void;
} {
  let latest = state;
  const saved = localStorageColorSchemeManager({ key: storageKey });
  let forget = (_event: StorageEvent) => {};
  return {
    ...saved,
    follow: (next) => {
      latest = next;
    },
    // Mantine writes this to the document when it mounts, before it applies a forced scheme.
    get: (fallback) => {
      const { value } = latest;
      return value === undefined ? saved.get(fallback) : toScheme(value);
    },
    clear: () => {
      try {
        saved.clear();
      } catch {
        // Blocked storage holds no choice to forget. The page still returns to its default.
      }
    },
    subscribe: (update) => {
      saved.subscribe(update);
      // Mantine ignores the removal of the key. A null key means that another tab cleared everything.
      forget = ({ storageArea, key, newValue }) => {
        if (storageArea === window.localStorage && (key === null || (key === storageKey && newValue === null)))
          update(toScheme(latest.initial));
      };
      window.addEventListener("storage", forget);
    },
    unsubscribe: () => {
      saved.unsubscribe();
      window.removeEventListener("storage", forget);
    },
  };
}
