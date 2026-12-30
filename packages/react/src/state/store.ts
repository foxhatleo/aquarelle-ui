import { useCallback, useSyncExternalStore } from "react";

interface Store<T> {
  subscribe: (notify: () => void) => () => void;
  getSnapshot: () => T;
}

/**
 * Read a store that keeps working while a hidden panel disconnects its subscribers. React 19.2 does not always read
 * the store again when the panel returns, so ask for a check on every subscription. React ignores it when nothing
 * changed.
 */
export function useStore<T>({ subscribe, getSnapshot }: Store<T>): T {
  const connect = useCallback(
    (notify: () => void) => {
      const disconnect = subscribe(notify);
      notify();
      return disconnect;
    },
    [subscribe],
  );
  return useSyncExternalStore(connect, getSnapshot, getSnapshot);
}
