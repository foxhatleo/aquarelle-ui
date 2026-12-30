import { Chip, ChipGroup, Group, InputWrapper } from "@aquarelle-ui/react";
import { useId } from "react";

export const defaults = { multiple: true, defaultValue: ["sand"] };
export function Example(props: Partial<Parameters<typeof ChipGroup>[0]> = {}) {
  const id = useId();
  return (
    <InputWrapper id={id} labelElement="div" label="Habitat">
      <ChipGroup {...defaults} {...props}>
        <Group
          gap="xs"
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A legend would not line up with the labels of fields.
          role="group"
          aria-labelledby={id + "-label"}
        >
          <Chip value="sand">Sand</Chip>
          <Chip value="rock">Rock</Chip>
        </Group>
      </ChipGroup>
    </InputWrapper>
  );
}
