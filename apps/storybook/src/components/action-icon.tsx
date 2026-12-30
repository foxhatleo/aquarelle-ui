import { ActionIcon } from "@aquarelle-ui/react";
import { PlusIcon } from "@phosphor-icons/react";

export const defaults = { "aria-label": "Add station" };
export function Example(props: Partial<Parameters<typeof ActionIcon<"button">>[0]> = {}) {
  return (
    <ActionIcon {...defaults} {...props}>
      {props.children ?? <PlusIcon weight="bold" />}
    </ActionIcon>
  );
}
