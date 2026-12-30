import { Button, Stack, Text, VisuallyHidden } from "@aquarelle-ui/react";
import { PlusIcon } from "@phosphor-icons/react";

export const defaults = { children: "Add a record" };
export function Example(props: Partial<Parameters<typeof VisuallyHidden>[0]> = {}) {
  return (
    <Stack gap="xs" align="start">
      <Button>
        <PlusIcon weight="bold" size={16} aria-hidden />
        <VisuallyHidden {...defaults} {...props} />
      </Button>
      <Text c="text-muted">
        <bdi>Focus the button with a screen reader to hear its hidden label.</bdi>
      </Text>
    </Stack>
  );
}
