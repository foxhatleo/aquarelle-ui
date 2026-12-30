import { useIsomorphicEffect } from "@mantine/hooks";
import { useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

/** False on the server and while its markup is being hydrated. A component mounted in the browser starts at true. */
export const useHydrated = () => useSyncExternalStore(subscribe, onClient, onServer);

/** What was typed over a written textarea default, and where the caret was. */
interface DraftEdit {
  text: string;
  caret: Parameters<HTMLTextAreaElement["setSelectionRange"]>;
}
// React puts such a default back during every attempt to hydrate. An attempt that has to wait loses its state, so the
// next one finds the text here. React leaves other fields alone, and their current value is always the right one.
const draftEdits = new WeakMap<Element, DraftEdit>();

/** The value a reader or the browser put into server markup. An untouched field gives undefined. */
export function editedValue(id: string) {
  // Roots without their own identifierPrefix repeat IDs. Text that may belong to another field is not reported.
  const [field, ...others] = document.querySelectorAll(`[id="${CSS.escape(id)}"]`);
  if (others.length || !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
  // Fields drop text they cannot hold, such as a malformed date. Compare with what this one makes of its default.
  const untouched = field.cloneNode() as typeof field;
  untouched.value = field.defaultValue;
  if (field.value === untouched.value) return draftEdits.get(field)?.text;
  if (field instanceof HTMLTextAreaElement && field.defaultValue) {
    const { value: text, selectionStart, selectionEnd, selectionDirection } = field;
    draftEdits.set(field, { text, caret: [selectionStart, selectionEnd, selectionDirection] });
  }
  return field.value;
}

/** Return the caret that React moved with the default. Call this while adopting the text of a textarea. */
export function restoreCaret(field: HTMLTextAreaElement | null) {
  const edit = field && draftEdits.get(field);
  if (!edit) return;
  // React commits what an adopting effect sets before microtasks run. A refused text leaves another value here.
  queueMicrotask(() => {
    if (field.matches(":focus") && field.value === edit.text) field.setSelectionRange(...edit.caret);
  });
}

/**
 * Hand text typed into server markup to the state behind a controlled field, which would otherwise erase it.
 * React can put a default back into the field before any effect runs, so `read` is called while hydrating. That render
 * still matches the server. `adopt` runs once after it is committed and should be the setter that typing uses.
 */
export function useEarlyInput<T>(read: () => T | undefined, adopt: (value: T) => void) {
  const hydrated = useHydrated();
  const [early] = useState(() => (hydrated || typeof document === "undefined" ? undefined : read()));
  const waiting = useRef(early !== undefined);
  useIsomorphicEffect(() => {
    if (!waiting.current || early === undefined) return;
    waiting.current = false;
    adopt(early);
  });
}
