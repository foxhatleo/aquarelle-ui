import { useRef, useState, type DragEvent } from "react";

/** Whether a picker with this `accept` attribute would offer the file. */
export function isAccepted({ name, type }: Pick<File, "name" | "type">, accept = "") {
  const rules = accept.toLowerCase().split(",");
  const wanted = rules.map((rule) => rule.trim()).filter(Boolean);
  return (
    !wanted.length ||
    wanted.some((rule) => {
      if (rule.startsWith(".")) return name.toLowerCase().endsWith(rule);
      if (rule.endsWith("/*")) return rule === "*/*" || type.toLowerCase().startsWith(rule.slice(0, -1));
      return rule === type.toLowerCase();
    })
  );
}

export interface Dropped {
  /** Every dropped file, in the order of the system. A folder is among them, although nobody can read it as a file. */
  files: File[];
  /** Those that a picker would offer. */
  taken: File[];
  /** The folders, and the files that do not match `accept`. */
  refused: File[];
}
/** The files that someone dropped or pasted. */
export function readFiles({ items }: DataTransfer, accept: string | undefined): Dropped {
  const files: File[] = [];
  const taken: File[] = [];
  const refused: File[] = [];
  for (const item of items) {
    const file = item.kind === "file" && item.getAsFile();
    if (!file) continue;
    files.push(file);
    (item.webkitGetAsEntry()?.isDirectory || !isAccepted(file, accept) ? refused : taken).push(file);
  }
  return { files, taken, refused };
}

interface Options {
  /** As in the `accept` attribute of the picker. */
  accept?: string | undefined;
  /** Whether the field takes files. Asked for each event, because a fieldset around the field can be disabled too. */
  isEnabled: (area: Element) => boolean;
  /** Runs when files land, not for other things that people drag. */
  onDrop: (dropped: Dropped, area: Element) => void;
}
/**
 * Let an area take files that people drag from their system. Spread `area` on its element, and show with `over` that a
 * drop would count. A picker has to offer the same, because nobody can drag with a keyboard and hardly with a finger.
 */
export function useFileDrop({ accept, isEnabled, onDrop }: Options) {
  const [over, setOver] = useState(false);
  const inner = useRef<EventTarget>(null);
  /** Take the event for this area. A handler inside it, such as one of the application, goes first. */
  function claim(event: DragEvent<Element>) {
    if (event.defaultPrevented || !event.dataTransfer.types.includes("Files")) return false;
    // Also where the field takes nothing. The browser would open the file there and lose the page with every edit.
    event.preventDefault();
    const takes = isEnabled(event.currentTarget);
    event.dataTransfer.dropEffect = takes ? "copy" : "none";
    return takes;
  }
  const area = {
    onDragEnter: (event: DragEvent<Element>) => {
      inner.current = event.target;
      setOver(claim(event));
    },
    onDragOver: (event: DragEvent<Element>) => setOver(claim(event)),
    onDragLeave: (event: DragEvent<Element>) => {
      // The pointer enters the next element before it leaves the last one, so only the last one that it entered counts.
      // Firefox also enters text, which React reports as the element around it.
      const next = event.relatedTarget;
      if (event.target === inner.current && !(next instanceof Node && event.currentTarget.contains(next)))
        setOver(false);
    },
    onDrop: (event: DragEvent<Element>) => {
      setOver(false);
      if (!claim(event)) return;
      const dropped = readFiles(event.dataTransfer, accept);
      if (dropped.files.length) onDrop(dropped, event.currentTarget);
    },
  };
  return { over, area };
}
