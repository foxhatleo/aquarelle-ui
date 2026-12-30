"use client";
/* oxlint-disable jsx-a11y/prefer-tag-over-role, jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- The editable combobox retains focus and operates listbox options via aria-activedescendant. */
import { Kbd, TextInput } from "@mantine/core";
import { useIsomorphicEffect, useOs } from "@mantine/hooks";
import { useEffect, useId, useRef, useState } from "react";

import { useLabels } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import { dialogProps } from "../state/dialog.js";
import { ignoreRepeats } from "../state/focus.js";
import { useControllable, type Ownership } from "../state/model.js";
import { Modal, type Visibility } from "../state/overlays.js";
import type { RootProps } from "../state/root.js";
import { paletteEnglish, type CommandPaletteLabels } from "./labels.js";

export interface Command {
  /** Unique in the palette, and the same between renders. */
  id: string;
  /** What the command does, such as "Print report". Search reads it. */
  label: string;
  /** Other words that find it, separated by spaces. */
  keywords?: string;
  /** Runs once the palette starts to close. Focus stays where it is put here. */
  run: () => void;
}
/** Root attributes go to the wrapper of the dialog, and ARIA attributes to the dialog itself. */
export type CommandPaletteProps = Visibility &
  Ownership<string, "query", "defaultQuery"> & {
    /** Everything the palette can run, in the order it shows them. */
    commands: readonly Command[];
    /** The heading of the dialog, which also names its button and list. Defaults to `labels.title`. */
    title?: string;
    /**
     * Open and close with Command or Control and K, except from a field or another dialog. Set it on one palette only.
     * @default false
     */
    shortcut?: boolean;
    /** The text in the search field, when the application owns it. */
    query?: string;
    /**
     * The text to start with. The field starts empty again after closing.
     * @default ""
     */
    defaultQuery?: string;
    /** Runs with the text as it changes, and with an empty text after closing unless you set `query`. */
    onQueryChange?: (query: string) => void;
    /** Replace the provider's labels for this palette. */
    labels?: CommandPaletteLabels;
  } & RootProps<HTMLDivElement>;
/** The key by its letter, or by its place on a layout that has other letters, such as a Cyrillic one. */
const isShortcut = (event: KeyboardEvent) =>
  (event.metaKey || event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey &&
  (event.key.toLowerCase() === "k" || (event.code === "KeyK" && !/^[a-z]$/i.test(event.key)));
const writable = "input,textarea,select,[contenteditable],[role=textbox],[role=dialog]";
/** Toggle the palette. The browser must not get a second press or a repeat, because it may have its own use for it. */
function useShortcut(enabled: boolean, open: boolean, toggle: () => void) {
  const latest = useRef({ open, toggle });
  useIsomorphicEffect(() => {
    latest.current = { open, toggle };
  });
  useEffect(() => {
    if (!enabled) return;
    function handle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || !isShortcut(event)) return;
      // The open palette has focus in its own field and dialog.
      if (!latest.current.open && event.target instanceof Element && event.target.closest(writable)) return;
      event.preventDefault();
      if (!event.repeat) latest.current.toggle();
    }
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [enabled]);
}
/** The button announces its shortcut through aria-keyshortcuts, so its name leaves this out. */
function ShortcutHint() {
  const os = useOs();
  return (
    <Kbd aria-hidden dir="ltr">
      {os === "macos" || os === "ios" ? "⌘K" : "Ctrl K"}
    </Kbd>
  );
}
export function CommandPalette({
  commands,
  opened,
  defaultOpened,
  onOpenedChange,
  onClose,
  title: heading,
  labels: own,
  shortcut = false,
  query,
  defaultQuery,
  onQueryChange,
  renderTrigger,
  ...rest
}: CommandPaletteProps) {
  const labels = useLabels("commandPalette", paletteEnglish, own);
  const title = heading ?? labels.title;
  const [open, set] = useControllable(opened, defaultOpened ?? false, onOpenedChange);
  const [term, search] = useControllable(query, defaultQuery ?? "", onQueryChange);
  const [cursor, move] = useState<string>();
  // A command decides where focus goes after it. Mantine would take it back to the button a moment later.
  const [ran, mark] = useState(false);
  const opener = useRef<Element | null>(null);
  useIsomorphicEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    mark(false);
  }, [open]);
  const id = useId();
  const words = term.trim().toLowerCase().split(/\s+/);
  const rows = commands.filter((c) => {
    const text = (c.label + " " + (c.keywords ?? "")).toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const index = rows.length
    ? Math.max(
        0,
        rows.findIndex((row) => row.id === cursor),
      )
    : -1;
  useEffect(() => {
    if (open) document.getElementById(id + "-" + index)?.scrollIntoView({ block: "nearest" });
  }, [id, index, open]);
  function close() {
    set(false);
    onClose?.();
  }
  /** Close without running a command. */
  function dismiss() {
    // An owner may have kept the palette open after a command.
    mark(false);
    close();
  }
  useShortcut(shortcut, open, () => (open ? dismiss() : set(true)));
  function choose(c: Command) {
    if (!open) return;
    // Leave the field before the command runs, so a dialog that it opens can return focus to where the reader was.
    if (opener.current instanceof HTMLElement && opener.current !== document.body)
      opener.current.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    ignoreRepeats();
    mark(true);
    close();
    c.run();
  }
  return (
    <Modal
      {...dialogProps(rest)}
      title={title}
      opened={open}
      onOpenedChange={set}
      onClose={() => {
        mark(false);
        onClose?.();
      }}
      returnFocus={!ran}
      onExitTransitionEnd={() => {
        move(undefined);
        if (query === undefined) search("");
      }}
      renderTrigger={(props) => {
        const button = { ...props, ...(shortcut && { "aria-keyshortcuts": "Meta+K Control+K" }) };
        if (renderTrigger) return renderTrigger(button);
        return (
          <Button
            {...button}
            variant="default"
            classNames={{ root: "aq-palette-button", section: "aq-shortcut" }}
            rightSection={shortcut && <ShortcutHint />}
          >
            {title}
          </Button>
        );
      }}
    >
      <TextInput
        data-autofocus
        label={labels.search}
        value={term}
        role="combobox"
        aria-expanded={open && rows.length > 0}
        aria-autocomplete="list"
        aria-controls={id}
        aria-activedescendant={index >= 0 ? id + "-" + index : undefined}
        onChange={(e) => {
          search(e.currentTarget.value);
          move(undefined);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229 || !rows.length) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            move(rows[(index + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length]?.id);
          }
          if (e.key === "Enter") {
            e.preventDefault();
            const row = rows[index];
            if (row && !e.repeat) choose(row);
          }
        }}
      />
      <div className="aq-commands" hidden={!rows.length} role="listbox" id={id} aria-label={title}>
        {rows.map((cmd, i) => (
          <div
            role="option"
            key={cmd.id}
            id={id + "-" + i}
            aria-selected={index === i}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(cmd)}
          >
            {cmd.label}
          </div>
        ))}
      </div>
      <output>{!rows.length && labels.noMatches}</output>
    </Modal>
  );
}
