import { Kbd } from "@aquarelle-ui/react";

export const defaults = { children: "Enter" } as const;
export function Example(props: Partial<Parameters<typeof Kbd>[0]> = {}) {
  return <Kbd {...defaults} {...props} />;
}
