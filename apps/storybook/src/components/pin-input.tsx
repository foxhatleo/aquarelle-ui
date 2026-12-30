import { InputLabel, PinInput } from "@aquarelle-ui/react";
import { useId } from "react";

export const defaults = { "aria-label": "Survey code", type: "number" as const, length: 4 };
export function Example(props: Partial<Parameters<typeof PinInput>[0]> = {}) {
  const labelId = useId();
  const { "aria-label": label, length, ...input } = { ...defaults, ...props };
  const unit = input.type === "number" ? "Digit" : "Character";
  return (
    <div style={{ width: "fit-content", maxWidth: "100%" }}>
      <InputLabel id={labelId} labelElement="div">
        {label} ({length} {unit.toLowerCase()}
        {length === 1 ? "" : "s"})
      </InputLabel>
      <PinInput
        aria-labelledby={labelId}
        length={length}
        {...input}
        getInputProps={(index) => ({
          "aria-label": (props.ariaLabel || unit) + " " + (index + 1) + " of " + length,
          ...props.getInputProps?.(index),
        })}
      />
    </div>
  );
}
