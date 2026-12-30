import { useMediaQuery } from "@mantine/hooks";
import type { KeyboardEvent } from "react";

import type { ComposerProps } from "./composer.js";

/** Send from a field with the chosen key, and label the Enter key of a phone to match. */
export function useSendKey(submitKey: ComposerProps["submitKey"], send: () => void) {
  const touch = useMediaQuery("(hover: none) and (pointer: coarse)");
  const enterSends = (submitKey ?? (touch ? "mod+enter" : "enter")) === "enter";
  return {
    enterKeyHint: enterSends ? ("send" as const) : ("enter" as const),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (!enterSends && !event.metaKey && !event.ctrlKey) return;
      event.preventDefault();
      if (!event.repeat) send();
    },
  };
}
