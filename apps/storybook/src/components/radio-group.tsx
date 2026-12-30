import { Radio, RadioGroup, Stack } from "@aquarelle-ui/react";

export const defaults = { label: "Survey team", defaultValue: "east" };
export function Example(props: Partial<Parameters<typeof RadioGroup>[0]> = {}) {
  return (
    <RadioGroup {...defaults} {...props}>
      <Stack gap="xs">
        <Radio label="East Pier" value="east" />
        <Radio label="North Jetty" value="north" />
      </Stack>
    </RadioGroup>
  );
}
