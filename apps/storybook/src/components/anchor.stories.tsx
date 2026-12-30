import type { Meta, StoryObj } from "@storybook/react-vite";

import { activate } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./anchor";
export default {
  title: "Components/Navigation/Anchor",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Anchor",
      Example,
      description: "Navigate to a document, section or resource.",
      guidance: "Use the destination as link text, and tell readers before a link opens a new window.",
      accessibility:
        "Screen readers can list the links of a page by themselves, so give each one a text that makes sense alone. Keep a visible focus style.",
      tryIt: "The example logs its activation and stays on this page.",
      alternatives: {
        Button: "the press changes something instead of leading somewhere",
        UnstyledButton: "a tile or another control of your own acts on this page",
        NavLink: "the link belongs to a navigation list",
      },
      related: ["NavLink", "Button"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Anchor", Example, defaults, ["onClick"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: activate };
