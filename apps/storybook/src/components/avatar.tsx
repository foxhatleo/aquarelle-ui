import { Avatar } from "@aquarelle-ui/react";

export const defaults = { children: "NW", size: "lg", alt: "North wing" } as const;
export function Example(props: Partial<Parameters<typeof Avatar<"div">>[0]> = {}) {
  return <Avatar {...defaults} {...props} />;
}
