import { CloseButton } from "@aquarelle-ui/react";

export const defaults = { "aria-label": "Close inspector" };
export function Example(props: Partial<Parameters<typeof CloseButton<"button">>[0]> = {}) {
  return <CloseButton {...defaults} {...props} />;
}
