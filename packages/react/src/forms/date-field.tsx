"use client";
import { useState } from "react";

import { useControllable, type Ownership } from "../state/model.js";
import type { RootProps } from "../state/root.js";
import { DateBox, type DateBoxProps } from "./date-box.js";
import { useFormLabels, type DateFieldLabels } from "./labels.js";

/** Root attributes go to the group, apart from `id`. */
export type DateFieldProps = Ownership<string, "value", "defaultValue"> &
  DateBoxProps & {
    /** The day as YYYY-MM-DD, or an empty string for none, when the application owns it. */
    value?: string | undefined;
    /** The day to start from, and to return to when the form is reset. Empty by default. */
    defaultValue?: string | undefined;
    /** The name of the date, above the field. */
    label: string;
    /** The ID of the first part of the date, for an error summary or a link. */
    id?: string | undefined;
    /** Submit the day under this name. */
    name?: string | undefined;
    /** What to correct, below the field. */
    error?: string | undefined;
    /** Replace the provider's labels for this field. */
    labels?: DateFieldLabels | undefined;
    /** Receives the day after it changes, and an empty string while it is not complete. */
    onChange?: ((day: string) => void) | undefined;
  } & RootProps<HTMLDivElement>;
export function DateField({ value, defaultValue = "", onChange, name, labels: own, error, ...rest }: DateFieldProps) {
  const labels = useFormLabels("dateField", own);
  const [day, set] = useControllable(value, defaultValue, onChange);
  const [initial] = useState(defaultValue);
  return (
    <DateBox
      {...rest}
      error={error}
      labels={labels}
      dates={[{ day, suffix: "", name, min: rest.min, invalid: !!error }]}
      onDays={([next]) => set(next!)}
      onReset={() => value === undefined && set(initial)}
    />
  );
}
