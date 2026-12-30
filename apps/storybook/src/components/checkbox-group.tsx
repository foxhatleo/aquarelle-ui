import { Checkbox, CheckboxGroup, Stack } from "@aquarelle-ui/react";

export const defaults = { label: "Survey team", defaultValue: ["east"] };
export function Example(props: Partial<Parameters<typeof CheckboxGroup>[0]> = {}) {
  return (
    <CheckboxGroup {...defaults} {...props}>
      <Stack gap="xs">
        <Checkbox label="East Pier" value="east" />
        <Checkbox label="North Jetty" value="north" />
      </Stack>
    </CheckboxGroup>
  );
}
