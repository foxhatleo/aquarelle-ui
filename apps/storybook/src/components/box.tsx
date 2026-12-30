import { Box } from "@aquarelle-ui/react";

export const defaults = { p: "lg", bg: "accent-subtle", children: "Low tide at North Jetty" } as const;
export function Example(props: Partial<Parameters<typeof Box<"div">>[0]> = {}) {
  return <Box {...defaults} {...props} />;
}

// A component that forwards DOM props can also serve as the root in application code.
function Observation(props: React.ComponentPropsWithoutRef<"article">) {
  return <article data-record="observation" {...props} />;
}
export function CustomRoot() {
  return <Box component={Observation} {...defaults} />;
}
