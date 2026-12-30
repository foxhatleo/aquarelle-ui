import { useEffect, useRef, useState } from "react";

/** Copy a text, and tell for a moment that it worked, or until the next attempt that it did not. */
export function useCopy(source: string) {
  const [result, set] = useState<{ value: string; ok: boolean }>();
  const seq = useRef(0);
  useEffect(() => {
    if (result?.ok) {
      const timer = setTimeout(() => set(undefined), 2200);
      return () => clearTimeout(timer);
    }
  }, [result]);
  async function copy() {
    const id = ++seq.current;
    set(undefined);
    try {
      await navigator.clipboard.writeText(source);
      if (seq.current === id) set({ value: source, ok: true });
    } catch {
      if (seq.current === id) set({ value: source, ok: false });
    }
  }
  return { copy, copied: result?.value === source ? result.ok : undefined };
}
