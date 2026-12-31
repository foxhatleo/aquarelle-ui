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
  /** What the command does, such as "Print report". The local search reads it. */
  label: string;
  /** Other words that find it in the local search, separated by spaces. */
  keywords?: string;
  /** Runs once the palette starts to close. Focus stays where it is put here. */
  run: () => void;
}
/** Root attributes go to the wrapper of the dialog, and ARIA attributes to the dialog itself. */
export type CommandPaletteProps = Visibility &
  Ownership<string, "query", "defaultQuery"> & {
    /** Everything the palette can run, in the order it shows them. */
    commands: readonly Command[];
    /**
     * Match every word of the query against each label and its keywords. Set to false to show commands in the
     * order your search returned them, even if their labels contain none of the words.
     * @default true
     */
    filter?: boolean;
    /**
     * Keep the field editable while results load. The palette blocks all commands and delays the loading message.
     * Set pending and clear commands in the same render as a new query. When refreshing the same query,
     * you can keep showing the old list.
     * @default false
     */
    pending?: boolean;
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
  (event.key.toLowerCase() === "k" || (event.code === "KeyK" && event.key.length === 1 && !/^[a-z]$/i.test(event.key)));
function keepsShortcut(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return (
    (target instanceof HTMLElement && target.isContentEditable) ||
    target.closest("input,textarea,select,[role=textbox],[role=dialog],[role=alertdialog]")
  );
}
/** Toggle the palette. The browser must not get a second press or a repeat, because it may have its own use for it. */
function useShortcut(enabled: boolean, open: boolean, toggle: () => void) {
  const latest = useRef({ open, toggle });
  useIsomorphicEffect(() => {
    latest.current = { open, toggle };
  });
  useEffect(() => {
    if (!enabled) return;
    function handle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || !isShortcut(event)) return;
      // The open palette has focus in its own field and dialog.
      if (!latest.current.open && keepsShortcut(event.target)) return;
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
function matching(commands: readonly Command[], term: string) {
  const words = term.trim().toLowerCase().split(/\s+/);
  return commands.filter((c) => {
    const text = (c.label + " " + (c.keywords ?? "")).toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** A short search should never interrupt the typing echo of a screen reader. */
function Loading({ label }: { label: string }) {
  const [show, set] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => set(true), 250);
    return () => clearTimeout(timer);
  }, []);
  return show ? label : null;
}

/** Remember even the implicit first highlight. Enter must not switch targets during a refresh. */
function useHighlight(rows: readonly Command[], term: string, open: boolean, pending: boolean) {
  // Undefined waits for the first result of a new query. Null means the active ID disappeared.
  const [cursor, move] = useState<{ term: string; id: string | null | undefined }>();
  const kept = cursor?.term === term ? cursor.id : undefined;
  const id = kept === undefined ? rows[0]?.id : kept;
  const index = open && !pending && id != null ? rows.findIndex((row) => row.id === id) : -1;
  const next = pending ? kept : (rows[index]?.id ?? (kept === undefined ? undefined : null));
  if (open && (cursor?.term !== term || kept !== next)) move({ term, id: next });
  if (!open && cursor) move(undefined);
  function step(down: boolean) {
    const target = down ? (index + 1) % rows.length : index <= 0 ? rows.length - 1 : index - 1;
    move({ term, id: rows[target]?.id });
  }
  return { index, step };
}

export function CommandPalette({
  commands,
  filter = true,
  pending = false,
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
  const rows = filter ? matching(commands, term) : commands;
  const { index, step } = useHighlight(rows, term, open, pending);
  // A refresh can put a different command under the pointer before the reader releases it.
  const pressed = useRef<string | undefined>(undefined);
  useIsomorphicEffect(() => {
    pressed.current = undefined;
  }, [open, pending, term]);
  // A command decides where focus goes after it. Mantine would take it back to the button a moment later.
  const [ran, mark] = useState(false);
  const id = useId();
  const opener = useRef<Element | null>(null);
  // Keep the closing dialog still. Reopening can cancel its exit animation and the reset callback with it.
  const session = useRef<"idle" | "open" | "closing">("idle");
  function finishExit() {
    if (session.current !== "closing") return;
    session.current = "idle";
    if (query === undefined) search("");
  }
  useIsomorphicEffect(() => {
    if (!open) {
      if (session.current === "open") session.current = "closing";
      return;
    }
    const active = document.activeElement;
    if (session.current === "closing") {
      finishExit();
      // The previous command may have moved focus to a new opener during the exit transition.
      if (
        active &&
        active !== document.body &&
        !active.closest('[role="dialog"]')?.contains(document.getElementById(id))
      )
        opener.current = active;
    } else if (session.current === "idle") opener.current = active;
    session.current = "open";
    mark(false);
  }, [open]);
  useEffect(() => {
    if (index >= 0) document.getElementById(id + "-" + index)?.scrollIntoView({ block: "nearest" });
  }, [id, index]);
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
    if (!open || pending) return;
    // Leave the field before the command runs, so a dialog that it opens can return focus to where the reader was.
    const target = opener.current;
    if (target instanceof HTMLElement && target.isConnected && target !== document.body)
      target.focus({ preventScroll: true });
    // A disabled or detached opener cannot accept focus.
    if (document.activeElement !== target && document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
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
      onExitTransitionEnd={finishExit}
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
        onChange={(e) => search(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Enter") e.preventDefault();
          if (!open || pending || !rows.length) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            // Selecting or navigating query text must not change the target of Enter.
            if (e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
            e.preventDefault();
            step(e.key === "ArrowDown");
          }
          const row = rows[index];
          if (e.key === "Enter" && row && !e.repeat) choose(row);
        }}
      />
      <div className="aq-commands" aria-busy={pending} hidden={!rows.length} role="listbox" id={id} aria-label={title}>
        {rows.map((cmd, i) => (
          <div
            role="option"
            key={cmd.id}
            id={id + "-" + i}
            aria-selected={index === i}
            onMouseDown={(e) => e.preventDefault()}
            aria-disabled={pending}
            onPointerDown={() => {
              pressed.current = pending ? undefined : cmd.id;
            }}
            onClick={(e) => {
              // Assistive technology can click without a pointer press.
              if (!e.detail || pressed.current === cmd.id) choose(cmd);
            }}
          >
            {cmd.label}
          </div>
        ))}
      </div>
      <output>{pending ? open && <Loading label={labels.loading} /> : !rows.length && labels.noMatches}</output>
    </Modal>
  );
}
