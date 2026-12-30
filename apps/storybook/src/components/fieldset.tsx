import { Fieldset, NumberInput, Stack, TextInput } from "@aquarelle-ui/react";

export const defaults = { legend: "Site", variant: "default" } as const;
export function Example(props: Partial<Parameters<typeof Fieldset>[0]> = {}) {
  return (
    <Fieldset {...defaults} {...props}>
      <Stack>
        <TextInput label="Station" />
        <NumberInput label="Depth (cm)" min={0} />
      </Stack>
    </Fieldset>
  );
}
