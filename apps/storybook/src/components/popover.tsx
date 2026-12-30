import { Button, Popover, Stack } from "@aquarelle-ui/react";
import { Disclosure } from "@aquarelle-ui/react/motion";

export const defaults = { width: 220, trapFocus: true, returnFocus: true };
export function Example(props: Partial<Parameters<typeof Popover>[0]> = {}) {
  return (
    <Popover {...defaults} {...props}>
      <Popover.Target>
        <Button>Station details</Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs">
          <div>
            <bdi>Sampled twice a day.</bdi>
          </div>
          <Disclosure label="Sampling schedule">
            <bdi>06:00 and 18:00 UTC</bdi>
          </Disclosure>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
