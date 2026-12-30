import { useCallback, useState } from "react";

// undefined alone means local ownership. null, empty arrays and false may be real controlled values.
export function useControllable<T>(value: T | undefined, initial: T, onChange?: ((next: T) => void) | undefined) {
  const [local, setLocal] = useState(() => initial);
  const controlled = value !== undefined;
  const request = useCallback(
    (next: T) => {
      if (!controlled) setLocal(() => next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [controlled ? value : local, request] as const;
}
export type Ownership<T, K extends string, D extends string> =
  | (Record<K, T> & Partial<Record<D, never>>)
  | (Partial<Record<K, never>> & Partial<Record<D, T>>);
