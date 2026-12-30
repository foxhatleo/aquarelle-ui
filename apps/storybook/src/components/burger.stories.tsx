import type { Meta, StoryObj } from "@storybook/react-vite";

import { burger } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./burger";
export default {
  title: "Components/Navigation/Burger",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Burger",
      Example,
      description: "Toggle a compact navigation menu.",
      guidance:
        "Place it in a header that has no room for the navigation itself. `AppShell` and its drawer bring their own.",
      accessibility:
        "Keep the accessible name the same in both states. Pass `aria-expanded`, and connect the button to its panel with `aria-controls`.",
      alternatives: { Menu: "the button opens a list of actions" },
      related: ["NavLink", "AppShell", "Drawer"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Burger", Example, defaults, ["onClick", "onOpenedChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: burger };
