import { Grid, Paper } from "@aquarelle-ui/react";

export const defaults = {} as const;
export function Example(props: Partial<Parameters<typeof Grid>[0]> = {}) {
  return (
    <Grid {...defaults} {...props}>
      <Grid.Col span={{ base: 12, sm: 8 }}>
        <Paper withBorder>Observations</Paper>
      </Grid.Col>
      <Grid.Col span={{ base: 12, sm: 4 }}>
        <Paper withBorder>Filters</Paper>
      </Grid.Col>
    </Grid>
  );
}
