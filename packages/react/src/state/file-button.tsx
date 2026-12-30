"use client";
import { FileButton as Picker } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { useRef, type ReactNode } from "react";

export type FileButtonProps<Multiple extends boolean = false> = {
  /** Which files the native picker offers, for example `.csv,image/*`. Check every selection in your application. */
  accept?: string;
  /**
   * Disable both the button and the picker. A choice that arrives while disabled is discarded.
   * @default false
   */
  disabled?: boolean;
  /**
   * Allow several files. The callback then receives a list even when someone chooses just one.
   * @default false
   */
  multiple?: Multiple;
  /** Receives a file or, with `multiple`, a list. The input is already clear. Cancelling makes no call. */
  onPick: (files: Multiple extends true ? File[] : File) => void;
  /** Spread these props onto a named Button or ActionIcon that renders a native button. */
  renderTrigger: (props: {
    /** Keeps the button from submitting a surrounding form. */
    type: "button";
    /** Whether to disable the button. */
    disabled: boolean;
    /** Opens the picker during the activation of the button. */
    onClick: () => void;
  }) => ReactNode;
} & (false extends Multiple ? unknown : { multiple: Multiple });

// A file input's cancel event bubbles. Keep it from reaching an enclosing dialog's cancel handler.
function containCancel(input: HTMLInputElement | null) {
  if (!input) return;
  const stop = (event: Event) => event.stopPropagation();
  input.addEventListener("cancel", stop);
  return () => input.removeEventListener("cancel", stop);
}

/** Open the native picker for an action that consumes the files immediately. */
export function FileButton<Multiple extends boolean = false>({
  renderTrigger,
  disabled = false,
  onPick,
  accept,
  multiple,
}: FileButtonProps<Multiple>) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Picker<Multiple>
      {...(accept === undefined ? {} : { accept })}
      {...(multiple === undefined ? {} : { multiple })}
      ref={useMergedRef(input, containCancel)}
      disabled={disabled}
      inputProps={{ disabled }}
      onChange={(files) => {
        const field = input.current;
        if (!field) return;
        // Clear before calling the application, so even an exception leaves the same file selectable again.
        field.value = "";
        if (field.matches(":disabled") || !files || (Array.isArray(files) && !files.length)) return;
        // The null check narrows the single-file branch of the picker's conditional type.
        onPick(files as Multiple extends true ? File[] : File);
      }}
    >
      {({ onClick }) => renderTrigger({ onClick, type: "button", disabled })}
    </Picker>
  );
}
