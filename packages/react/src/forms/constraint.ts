import { useEffect, type RefObject } from "react";

/** IDs for an ARIA attribute, or undefined when there is nothing to refer to. */
export const idList = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

/** Let the browser hold back a form with this message. An empty message lets the form through. */
export function useConstraint(ref: RefObject<HTMLInputElement | null>, message: string) {
  useEffect(() => ref.current?.setCustomValidity(message), [ref, message]);
}
