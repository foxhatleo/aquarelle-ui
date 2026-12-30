import { Paper, SimpleGrid } from "@aquarelle-ui/react";

export const defaults = { cols: { base: 1, sm: 3 }, spacing: "md" } as const;
export function Example(props: Partial<Parameters<typeof SimpleGrid>[0]> = {}) {
  return (
    <SimpleGrid {...defaults} {...props}>
      {["North Jetty", "East Pier", "South Bank"].map((name) => (
        <Paper key={name} withBorder>
          {name}
        </Paper>
      ))}
    </SimpleGrid>
  );
}
