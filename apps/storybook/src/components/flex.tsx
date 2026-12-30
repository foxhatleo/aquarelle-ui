import { Flex, Paper } from "@aquarelle-ui/react";

export const defaults = { direction: "row", gap: "sm", wrap: "wrap" } as const;
export function Example(props: Partial<Parameters<typeof Flex<"div">>[0]> = {}) {
  return (
    <Flex {...defaults} {...props}>
      {["North Jetty", "East Pier", "South Bank"].map((name) => (
        <Paper key={name} withBorder>
          {name}
        </Paper>
      ))}
    </Flex>
  );
}
