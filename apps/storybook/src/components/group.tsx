import { Button, Group } from "@aquarelle-ui/react";

export const defaults = { gap: "sm", justify: "flex-end" } as const;
export function Example(props: Partial<Parameters<typeof Group>[0]> = {}) {
  return (
    <Group {...defaults} {...props}>
      <Button variant="light" color="danger">
        Discard draft
      </Button>
      <Button variant="default">Save draft</Button>
      <Button>Publish</Button>
    </Group>
  );
}
