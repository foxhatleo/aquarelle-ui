"use client";
import { ColorInput as BaseColor, isColorValid, useProps } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

import type { StrictProps } from "../components/props.js";
import { Button } from "./actions.js";
import type { ColorDialog } from "./color-dialog.js";
import { useColorLabels } from "./color-labels.js";
import { ignoreRepeats } from "./focus.js";
import type { Content } from "./inputs.js";
import { useLayer } from "./layers.js";
import { useControllable, type Ownership } from "./model.js";
import { withStatics, type WithStatics } from "./statics.js";

type BaseProps = Omit<ComponentProps<typeof BaseColor>, Content>;
type Picker = Ownership<boolean, "dropdownOpened", "defaultDropdownOpened"> & {
  /** Whether the picker is open, when the application owns the state. */
  dropdownOpened?: boolean;
  /**
   * Whether the picker starts open.
   * @default false
   */
  defaultDropdownOpened?: boolean;
  /** Requests a change when you set `dropdownOpened`. Otherwise reports it. */
  onDropdownChange?: (next: boolean) => void;
  /**
   * Whether the picker ends with a button that opens a dialog with number fields. `withPicker={false}` leaves it out
   * too.
   * @default true
   */
  withPickerDialog?: boolean;
};
export type ColorInputProps = StrictProps<BaseProps> & Picker;

// Most readers never open the dialog, so its code arrives with the first one who reaches for the button.
let loaded: typeof ColorDialog | undefined;
const load = async () => (loaded ??= (await import("./color-dialog.js")).ColorDialog);

/** The dialog of one field. `start` runs when it opens, and focus returns through `focus` when it closes. */
function useDialog(start: () => void, focus: () => void) {
  const [{ opened, visit }, show] = useState({ opened: false, visit: 0 });
  const [slow, wait] = useState(false);
  const wanted = useRef(false);
  const shown = useRef(false);
  const latest = useRef(focus);
  useEffect(() => {
    latest.current = focus;
    if (opened === shown.current) return;
    shown.current = opened;
    if (opened) return;
    // The rest of a held Enter or of a double click belongs to the button in the dialog.
    ignoreRepeats();
    latest.current();
  });
  async function open() {
    wanted.current = true;
    if (!loaded) {
      const timer = setTimeout(() => wait(true), 300);
      try {
        await load();
      } catch (error) {
        // The small picker stays, and the next press tries again.
        console.error(error);
        return;
      } finally {
        clearTimeout(timer);
        wait(false);
      }
      if (!wanted.current) return;
    }
    start();
    // A dialog that mounts open would appear without its transition.
    flushSync(() => show((last) => ({ ...last, visit: last.visit + 1 })));
    show((last) => ({ ...last, opened: true }));
  }
  return {
    Dialog: visit ? loaded : undefined,
    opened,
    visit,
    slow,
    open,
    close: () => show((last) => ({ ...last, opened: false })),
    /** Leave the picker before the dialog has arrived. */
    forget: () => void (wanted.current = false),
  };
}

/** The last text that was a color, which is what the field returns to when the current one is not. */
function useLastColor(value: string) {
  const [last, keep] = useState(value);
  if (value !== last && (isColorValid(value) || !value.trim())) keep(value);
  return isColorValid(last) ? last : "";
}

function ColorField(props: BaseProps & Picker) {
  const { dropdownOpened, defaultDropdownOpened, onDropdownChange, withPickerDialog = true, ...rest } = props;
  const [open, set] = useControllable(dropdownOpened, defaultDropdownOpened ?? false, onDropdownChange);
  const wasFocused = useRef(false);
  const resolved = useProps<BaseProps, null>(["Input", "InputWrapper", "ColorInput"], null, rest);
  const { popoverProps, disabled, readOnly, withPicker, swatches, closeOnColorSwatchClick, format = "hex" } = resolved;
  const [value, change] = useControllable(resolved.value, resolved.defaultValue ?? "", resolved.onChange);
  const from = useLastColor(value);
  const labels = useColorLabels();
  const field = useRef<HTMLInputElement>(null);
  const ref = useMergedRef(rest.ref, field);
  const button = useRef<HTMLButtonElement>(null);
  const passing = useRef(false);
  /** Focus the field without opening its picker. */
  const focusField = () => {
    passing.current = true;
    field.current?.focus({ preventScroll: true });
    passing.current = false;
  };
  const available = !disabled && !readOnly && (withPicker !== false || !!swatches?.length);
  const extended = available && withPicker !== false && withPickerDialog;
  const dialog = useDialog(() => {
    // Focus moves into the dialog from here and returns to the same place.
    focusField();
    if (open) set(false);
  }, focusField);
  // A field that becomes read-only takes its dialog along, also when it can be changed again.
  if (dialog.opened && !extended) dialog.close();
  const covered = dialog.opened && extended;
  const pinned = popoverProps?.opened;
  // A picker pinned open without a callback cannot close, so it must not hold Escape back from its dialog.
  const closable = pinned === undefined && (dropdownOpened === undefined || !!onDropdownChange);
  const leave = () => {
    dialog.forget();
    if (open) set(false);
  };
  useLayer(closable && open && available && !covered && popoverProps?.closeOnEscape !== false, () => {
    if (document.activeElement === button.current) focusField();
    leave();
  });
  // The picker is outside the tab order, and so is the end of the page that holds it. Lead to its button and back.
  function step(event: KeyboardEvent) {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.target === button.current) {
      focusField();
      if (event.shiftKey) event.preventDefault();
      // The browser moves on from the field.
      else leave();
    } else if (!event.shiftKey && button.current?.checkVisibility()) {
      event.preventDefault();
      button.current.focus();
    }
  }
  const renderPanel = ({ children, ...panel }: ComponentProps<"div">): ReactNode => (
    <div {...panel}>
      {children}
      <Button
        ref={button}
        variant="subtle"
        size="xs"
        fullWidth
        // Room for the focus ring. The taller button of a touch screen has enough of its own.
        mt="min(var(--aq-space-xs), var(--aq-control-md) - var(--aq-control-xs))"
        aria-haspopup="dialog"
        loading={dialog.slow}
        onPointerEnter={() => load().catch(() => {})}
        onFocus={() => load().catch(() => {})}
        onKeyDown={step}
        onBlur={(event) => {
          if (event.relatedTarget !== field.current) leave();
        }}
        onClick={() => {
          ignoreRepeats();
          void dialog.open();
        }}
      >
        {labels.open}
      </Button>
    </div>
  );
  const attributes = popoverProps?.attributes;
  const { Dialog } = dialog;
  return (
    <>
      <BaseColor
        {...rest}
        ref={ref}
        value={value}
        onChange={change}
        // The text waits behind the dialog, so that canceling finds it as it was.
        fixOnBlur={!covered && resolved.fixOnBlur !== false}
        popoverProps={{
          // As far as other lists. Mantine's 5 pixels put the picker on the focus ring.
          offset: 8,
          // Mantine drops its own instant transition as soon as any popover prop is set.
          transitionProps: { transition: "fade", duration: 0 },
          ...popoverProps,
          ...(extended && {
            attributes: { ...attributes, dropdown: { ...attributes?.dropdown, renderRoot: renderPanel } },
          }),
          opened: !covered && (pinned ?? open),
          closeOnEscape: false,
          onChange: (next) => {
            popoverProps?.onChange?.(next);
            set(next);
          },
        }}
        onMouseDown={(e) => {
          wasFocused.current = document.activeElement === e.currentTarget;
          resolved.onMouseDown?.(e);
        }}
        wrapperProps={{
          ...resolved.wrapperProps,
          onClick: (e: React.MouseEvent<HTMLDivElement>) => {
            resolved.wrapperProps?.onClick?.(e);
            if (closeOnColorSwatchClick && e.target instanceof Element && e.target.closest("[data-swatch]")) set(false);
          },
        }}
        onFocus={(e) => {
          resolved.onFocus?.(e);
          if (!e.defaultPrevented && !open && available && !passing.current) set(true);
        }}
        onClick={(e) => {
          resolved.onClick?.(e);
          if (!e.defaultPrevented && !open && available && (wasFocused.current || e.detail === 0)) set(true);
        }}
        onBlur={(e) => {
          resolved.onBlur?.(e);
          if (e.relatedTarget !== button.current || !button.current) leave();
        }}
        onKeyDown={(e) => {
          resolved.onKeyDown?.(e);
          if (e.key === "ArrowDown" && !open && available) set(true);
          step(e);
        }}
      />
      {Dialog && (
        <Dialog
          visit={dialog.visit}
          opened={covered}
          from={from}
          format={format}
          swatches={swatches}
          onCancel={dialog.close}
          onApply={(next) => {
            dialog.close();
            change(next);
            resolved.onChangeEnd?.(next);
          }}
        />
      )}
    </>
  );
}
export const ColorInput: WithStatics<ColorInputProps, typeof BaseColor> = /* @__PURE__ */ withStatics(
  ColorField,
  BaseColor,
);
