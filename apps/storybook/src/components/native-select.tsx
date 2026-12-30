import { NativeSelect } from "@aquarelle-ui/react";

export const defaults = { label: "Station", data: ["North Jetty", "East Pier", "South Bank"] };
export function Example(props: Partial<Parameters<typeof NativeSelect>[0]> = {}) {
  return <NativeSelect {...defaults} {...props} />;
}
