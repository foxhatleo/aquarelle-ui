import { Card } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./card";
export default {
  title: "Components/Data display/Card",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Card",
      Example,
      description: "Group a short summary with its own title and action.",
      guidance: "Use one card for one record or topic. Use `Card.Section` for content that reaches the edges.",
      accessibility: "Keep actions individually focusable when a card contains several links.",
      alternatives: {
        Paper: "the area needs a surface but is not a summary of one thing",
        Stack: "space alone separates the content",
      },
      related: ["Paper", "Stack"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Card", Example, defaults, []) } satisfies StoryObj;

export const CardSection = {
  ...story(
    "CardSection",
    (props: Record<string, unknown>) => (
      <Card withBorder>
        <Card.Section p="md" {...props} />
        12 observations
      </Card>
    ),
    { children: "North Jetty" },
    [],
  ),
  name: "CardSection",
  tags: ["!dev"],
};
