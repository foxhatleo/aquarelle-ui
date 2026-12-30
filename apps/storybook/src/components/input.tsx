import { Input } from "@aquarelle-ui/react";

export const defaults = { "aria-label": "Station", placeholder: "e.g. North Jetty", size: "sm" } as const;
export function Example(props: Partial<Parameters<typeof Input<"input">>[0]> = {}) {
  return <Input {...defaults} {...props} />;
}
