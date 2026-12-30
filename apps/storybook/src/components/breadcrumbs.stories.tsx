import { Anchor, Breadcrumbs } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./breadcrumbs";

export default {
  title: "Components/Navigation/Breadcrumbs",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Breadcrumbs",
      Example,
      description: "Give readers a path back to a parent collection.",
      guidance: "Start with the outermost collection and end with the current page.",
      accessibility: "Wrap the trail in a named navigation landmark, and mark the last item with `aria-current`.",
      alternatives: { NavLink: "the pages are siblings, not levels" },
      related: ["Anchor", "NavLink"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Breadcrumbs", Example, defaults, []) } satisfies StoryObj;
const trail = ["Surveys", "Northern coast", "Harbours and piers", "East Pier"];
export const LongTrail = {
  ...story(
    "Breadcrumbs",
    (props: Record<string, unknown>) => (
      <nav aria-label="Breadcrumb">
        <Breadcrumbs {...props}>
          {trail.map((name) => (
            <Anchor key={name} href="#survey">
              {name}
            </Anchor>
          ))}
          <span aria-current="page" id="survey">
            Winter survey 2026
          </span>
        </Breadcrumbs>
      </nav>
    ),
    {},
    [],
  ),
  name: "Long trail",
};
