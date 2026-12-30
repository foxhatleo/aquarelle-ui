import { useCallback, useEffect, useInsertionEffect, useReducer, useRef, type RefObject } from "react";

import { useDispose } from "../state/dispose.js";

/** Reconcile controlled fields after a form reset too, even when their owner refuses the reset. */
export function useFormReset<T extends HTMLElement>(ref: RefObject<T | null>, reset: () => void) {
  const latest = useRef(reset);
  const attached = useRef<HTMLFormElement>(null);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  // Ordinary effects do not run while a tab hides the field.
  useInsertionEffect(() => {
    latest.current = reset;
  });
  const handle = useCallback((event: Event) => {
    // React calls onReset once the event has bubbled to its root. A microtask would run before that and miss a
    // cancelled reset. The native reset also happens after dispatch.
    setTimeout(() => {
      if (event.defaultPrevented || !attached.current) return;
      latest.current();
      refresh();
    }, 0);
  }, []);
  // Hiding a panel runs effect cleanups, but its fields still belong to the form. Keep listening until removal.
  useEffect(() => {
    const form = ref.current?.closest("form") ?? null;
    if (form === attached.current) return;
    attached.current?.removeEventListener("reset", handle);
    form?.addEventListener("reset", handle);
    attached.current = form;
  }, [ref, handle]);
  useDispose(
    useCallback(() => {
      attached.current?.removeEventListener("reset", handle);
      attached.current = null;
    }, [handle]),
  );
}
