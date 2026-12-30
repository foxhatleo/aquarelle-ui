import { Grid, Paper } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./grid";
export default {
  title: "Components/Layout/Grid",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Grid",
      Example,
      description: "Let regions occupy different shares of a responsive row.",
      guidance:
        "Put a `Grid.Col` around each region. Keep columns in reading order, and check the order again where they stack.",
      alternatives: { SimpleGrid: "all columns are equally wide", SplitView: "people should resize the regions" },
      related: ["SimpleGrid", "Group"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Grid", Example, defaults, []) } satisfies StoryObj;

export const GridCol = {
  ...story(
    "GridCol",
    (props: Record<string, unknown>) => (
      <Grid>
        <Grid.Col span={6} {...props}>
          <Paper withBorder>Station</Paper>
        </Grid.Col>
      </Grid>
    ),
    {},
    [],
  ),
  name: "GridCol",
  tags: ["!dev"],
};
