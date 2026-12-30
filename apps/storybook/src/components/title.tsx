import { Title } from "@aquarelle-ui/react";

export const defaults = { children: "Field observations", order: 2 } as const;
export function Example(props: Partial<Parameters<typeof Title>[0]> = {}) {
  return <Title {...defaults} {...props} />;
}
