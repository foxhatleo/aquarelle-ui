import { Text } from "@aquarelle-ui/react";

export const defaults = { children: "Water clarity improved after the storm.", size: "sm" } as const;
export function Example(props: Partial<Parameters<typeof Text<"p">>[0]> = {}) {
  return (
    <Text {...defaults} {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </Text>
  );
}
