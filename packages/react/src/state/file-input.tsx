"use client";
import { FileInput as BaseFileInput, useProps, type FileInputProps as BaseProps } from "@mantine/core";
import { useEffect, useId, useState, type ComponentProps, type DragEvent, type ReactNode } from "react";

import type { Members, StrictProps } from "../components/props.js";
import { useFileDrop } from "./file-drop.js";
import { useFileLabels } from "./file-labels.js";
import { withStatics } from "./statics.js";

export type FileInputProps<Multiple extends boolean = false> = StrictProps<BaseProps<Multiple>>;

/** Give files to a native picker as if people had chosen them there, so that a form sends them too. */
function pick(input: HTMLInputElement, files: readonly File[]) {
  const chosen = new DataTransfer();
  for (const file of files) chosen.items.add(file);
  input.files = chosen.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
type Handlers = ReturnType<typeof useFileDrop>["area"];
/** The handlers of the application first. What they prevent, the field leaves alone. */
function after(own: Partial<ComponentProps<"div">> | undefined, area: Handlers) {
  const names = Object.keys(area) as (keyof Handlers)[];
  return Object.fromEntries(
    names.map((name) => [
      name,
      (event: DragEvent<HTMLDivElement>) => {
        own?.[name]?.(event);
        area[name](event);
      },
    ]),
  );
}

type Any = BaseProps<boolean>;
// Here rather than in the stylesheet, which every page loads. In forced colors the outline takes the system's highlight.
const lit = {
  outline: "var(--aq-focus-width) solid var(--aq-focus)",
  outlineOffset: "calc(-1 * var(--aq-focus-width))",
  background: "var(--aq-accent-subtle)",
  "--input-placeholder-color": "var(--aq-on-accent-subtle)",
};
/** The styles of the application, with those of a field that would take the files over it. */
function lighten(styles: Any["styles"]): NonNullable<Any["styles"]> {
  return (...given) => {
    const own = typeof styles === "function" ? styles(...given) : styles;
    return { ...own, input: { ...own?.input, ...lit } };
  };
}
function DropField(given: Any) {
  const props = useProps(["Input", "InputWrapper", "FileInput"], null, given);
  const { accept, multiple, disabled, readOnly, clearable, error, wrapperProps, fileInputProps, onChange, styles } =
    props;
  const labels = useFileLabels();
  const generated = useId();
  const id = fileInputProps?.id ?? generated;
  const [{ problem, form }, report] = useState<{ problem?: string; form?: HTMLFormElement | null }>({});
  // The message is about files that never arrived, so a form that starts again has nothing to correct here.
  useEffect(() => {
    const forget = () => report({});
    form?.addEventListener("reset", forget);
    return () => form?.removeEventListener("reset", forget);
  }, [form]);
  // Mantine puts the picker beside the field and keeps its ref. The page can also be a shadow tree.
  const native = (area: Element) =>
    (area.getRootNode() as Document | ShadowRoot).getElementById(id) as HTMLInputElement | null;
  const { over, area } = useFileDrop({
    accept,
    isEnabled: (field) => !disabled && !readOnly && !native(field)?.matches(":disabled"),
    onDrop: ({ files, taken, refused }, field) => {
      // Which one of several files was meant is a guess, so take none.
      const crowded = !multiple && files.length > 1;
      const picker = native(field)!;
      if (taken.length && !crowded) pick(picker, taken);
      const names = refused.map(({ name }) => name).join(", ");
      const message = crowded ? labels.oneFile : names && labels.wrongType(names);
      report(message ? { problem: message, form: picker.form } : {});
    },
  });
  return (
    <BaseFileInput<boolean>
      {...given}
      // Mantine offers to clear a disabled file field, although every other kind keeps its value.
      clearable={!!clearable && !disabled}
      error={error || problem || undefined}
      onChange={(value) => {
        report({});
        onChange?.(value);
      }}
      fileInputProps={{ ...fileInputProps, id }}
      {...(over && { styles: lighten(styles) })}
      wrapperProps={{ ...wrapperProps, ...after(wrapperProps, area), "data-over": over || undefined }}
    />
  );
}
export const FileInput = /* @__PURE__ */ withStatics(DropField, BaseFileInput) as unknown as (<
  Multiple extends boolean = false,
>(
  props: FileInputProps<Multiple>,
) => ReactNode) &
  Members<typeof BaseFileInput, FileInputProps>;
