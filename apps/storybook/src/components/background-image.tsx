import { BackgroundImage } from "@aquarelle-ui/react";

export const defaults = {
  src: "./photos/marsh.webp",
  h: 160,
} as const;
export function Example(props: Partial<Parameters<typeof BackgroundImage<"div">>[0]> = {}) {
  return <BackgroundImage {...defaults} {...props} />;
}
