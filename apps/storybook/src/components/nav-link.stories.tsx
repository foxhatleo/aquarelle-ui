import { NavLink } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { activate } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./nav-link";
export default {
  title: "Components/Navigation/NavLink",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "NavLink",
      Example,
      description: "Represent one destination in a navigation list.",
      guidance: "Use `active` for a selected item. A parent without `href` is a button that expands its destinations.",
      accessibility:
        "Mark the current page with `aria-current`, so that a screen reader names it. A fill and a heavier label show it.",
      alternatives: { Anchor: "the link stands in a text", Tabs: "the choice switches a panel on the same page" },
      related: ["Anchor", "Burger", "Breadcrumbs"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("NavLink", Example, defaults, ["onClick", "onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: activate };
export const Nested: StoryObj = {
  render: () => (
    <nav aria-label="Survey">
      <NavLink href="#overview" label="Overview" />
      <NavLink label="Regions" defaultOpened>
        <NavLink href="#north" label="North coast" active aria-current="page" />
        <NavLink href="#south" label="South coast" />
      </NavLink>
      <NavLink label="Stations">
        <NavLink href="#harbour" label="Harbour" />
      </NavLink>
      <NavLink label="Archive" disabled>
        <NavLink href="#archive" label="Older records" />
      </NavLink>
    </nav>
  ),
};
