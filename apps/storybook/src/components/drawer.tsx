import { Button, Drawer, Checkbox, Stack } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = {
  title: "Filters",
  children: "Showing all stations.",
};
export function Example(props: Parameters<typeof Drawer>[0] = defaults) {
  const [coastal, setCoastal] = useState(false);
  return (
    <Drawer renderTrigger={(trigger) => <Button {...trigger}>Show filters{coastal ? " (1)" : ""}</Button>} {...props}>
      <Stack>
        <Checkbox
          label="Coastal stations only"
          checked={coastal}
          onChange={(event) => setCoastal(event.currentTarget.checked)}
        />
        <output>
          <bdi>{coastal ? "Showing 3 coastal stations." : props.children}</bdi>
        </output>
      </Stack>
    </Drawer>
  );
}
