import { Anchor } from "@aquarelle-ui/react";

export const defaults = { href: "#survey", children: "Read the survey" };
export function Example(props: Partial<Parameters<typeof Anchor<"a">>[0]> = {}) {
  return <Anchor {...defaults} {...props} />;
}
