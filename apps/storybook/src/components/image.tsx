import { Image } from "@aquarelle-ui/react";

export const defaults = {
  src: "./photos/oystercatchers.webp",
  alt: "Two black oystercatchers with orange bills on a beach",
  w: 320,
  maw: "100%",
} as const;
export function Example(props: Partial<Parameters<typeof Image<"img">>[0]> = {}) {
  return <Image {...defaults} {...props} />;
}
