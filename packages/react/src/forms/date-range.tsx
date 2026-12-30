"use client";
import { useState } from "react";

import { useControllable, type Ownership } from "../state/model.js";
import type { RootProps } from "../state/root.js";
import { DateBox, type DateBoxProps } from "./date-box.js";
import { useFormLabels, type DateFieldLabels, type DateLabels } from "./labels.js";

/** Calendar dates as YYYY-MM-DD, or an empty string for a date that is not set. */
export interface Dates {
  /** The first day. */
  start: string;
  /** The last day, which belongs to the period. */
  end: string;
}
/** Root attributes go to the group, apart from `id`. */
export type DateRangeProps = Ownership<Dates, "value", "defaultValue"> &
  DateBoxProps & {
    /** The dates, when the application owns them. */
    value?: Dates | undefined;
    /** The dates to start from, and to return to when the form is reset. Both are empty by default. */
    defaultValue?: Dates | undefined;
    /** The name of the period, above both dates. */
    label: string;
    /** The ID of the first part of the first date. The last date adds `-end`. */
    id?: string | undefined;
    /** Submit the dates under this name, followed by `.start` and `.end`. */
    name?: string | undefined;
    /** What to correct, below the field. `errorField` marks the date that it is about. */
    error?: string | undefined;
    /**
     * The date that the error is about.
     * @default "end"
     */
    errorField?: "start" | "end" | undefined;
    /** Replace the provider's labels for this field. */
    labels?: (DateFieldLabels & DateLabels) | undefined;
    /** Receives both dates after either one changes. A date that is not complete is empty. */
    onChange?: ((range: Dates) => void) | undefined;
  } & RootProps<HTMLDivElement>;
export function DateRange({
  name,
  error,
  errorField = "end",
  labels: own,
  value,
  defaultValue,
  onChange,
  ...rest
}: DateRangeProps) {
  const shared = useFormLabels("dateField", own);
  const words = useFormLabels("dateRange", own);
  const [dates, set] = useControllable(value, defaultValue ?? { start: "", end: "" }, onChange);
  const [initial] = useState(defaultValue ?? { start: "", end: "" });
  const { min } = rest;
  const date = (key: "start" | "end") => ({
    day: dates[key],
    suffix: key === "end" ? "-end" : "",
    name: name && `${name}.${key}`,
    label: words[key],
    invalid: !!error && errorField === key,
  });
  return (
    <DateBox
      {...rest}
      error={error}
      labels={{ ...shared, ...words }}
      dates={[
        // The current end is no limit here. People move a period by its start first, and the end then reports the pair
        // until it moves too.
        { ...date("start"), min },
        // ISO dates sort as text.
        { ...date("end"), min: min && min > dates.start ? min : dates.start },
      ]}
      onDays={([start, end]) => set({ start: start!, end: end! })}
      onReset={() => value === undefined && set(initial)}
    />
  );
}
