import { Group, Loader } from "@aquarelle-ui/react";

export const defaults = { size: "sm", "aria-hidden": true };
export function Example(props: Partial<Parameters<typeof Loader>[0]> = {}) {
  return (
    <Group gap="xs">
      <Loader {...defaults} {...props} />
      <output>Reading observations…</output>
    </Group>
  );
}
