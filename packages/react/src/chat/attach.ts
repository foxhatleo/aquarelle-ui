import { useState, type ClipboardEvent, type Dispatch, type RefObject } from "react";

import { readFiles, useFileDrop, type Dropped } from "../state/file-drop.js";
import type { ComposerOptions } from "./composer.js";

/** What the composer explains beside its button: true if a question has to wait, or the names of files it did not take. */
export type Note = readonly [note: string | boolean, say: Dispatch<string | boolean>];

/** Hand files that people drop on an area, or paste into the message field in it, to the application. */
export function useAttach({ accept, onAttach }: ComposerOptions, input: RefObject<HTMLTextAreaElement | null>) {
  const note = useState<string | boolean>(false);
  // Not while a message waits for the host, and not behind the field of an edit, which keeps the files of its question.
  const isEnabled = () => !!input.current?.matches(":enabled:read-write:not(.aq-history[data-editing] ~ * *)");
  function take({ taken, refused }: Dropped) {
    note[1](refused.map(({ name }) => name).join(", "));
    if (!taken.length) return;
    input.current?.focus();
    onAttach!(taken);
  }
  const { over, area } = useFileDrop({ accept, isEnabled, onDrop: take });
  return {
    note,
    over,
    // Without someone to receive files, a drop stays with the page.
    area: onAttach && {
      ...area,
      onPaste(event: ClipboardEvent) {
        const { clipboardData } = event;
        // Office applications add a picture of the text that they copy. Text always stays text.
        if (event.target !== input.current || !isEnabled() || clipboardData.getData("text")) return;
        const pasted = readFiles(clipboardData, accept);
        if (!pasted.files.length) return;
        event.preventDefault();
        take(pasted);
      },
    },
  };
}
