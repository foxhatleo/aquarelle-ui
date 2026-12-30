import { InputWrapper, Rating } from "@aquarelle-ui/react";
import { useId } from "react";

export const defaults = { defaultValue: 3, count: 5 };
export function Example(props: Partial<Parameters<typeof Rating>[0]> = {}) {
  const id = useId();
  return (
    <InputWrapper id={id} labelElement="div" label="Visibility">
      <Rating
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A legend would not line up with the labels of fields.
        role="group"
        aria-labelledby={id + "-label"}
        {...defaults}
        getSymbolLabel={(i) => i + " out of " + (props.count ?? defaults.count)}
        {...props}
      />
    </InputWrapper>
  );
}
