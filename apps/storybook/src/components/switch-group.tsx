import { Stack, Switch, SwitchGroup } from "@aquarelle-ui/react";

export const defaults = { label: "Notify me about", defaultValue: ["readings"] };
export function Example(props: Partial<Parameters<typeof SwitchGroup>[0]> = {}) {
  return (
    <SwitchGroup {...defaults} {...props}>
      <Stack gap="xs">
        <Switch label="New readings" value="readings" />
        <Switch label="Review requests" value="reviews" />
      </Stack>
    </SwitchGroup>
  );
}
