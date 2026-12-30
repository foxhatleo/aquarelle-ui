import { Center } from "@aquarelle-ui/react";

export const defaults = { h: 140, children: "Map unavailable", bg: "surface" } as const;
export function Example(props: Partial<Parameters<typeof Center<"div">>[0]> = {}) {
  return <Center {...defaults} {...props} />;
}
