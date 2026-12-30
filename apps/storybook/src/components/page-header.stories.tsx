import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./page-header";

export default {
  title: "Components/Layout/PageHeader",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "PageHeader",
      Example,
      description: "Introduce a page with a heading, summary and optional actions.",
      guidance:
        "Choose the heading `order` that fits the surrounding document. Put the main action of the page in `actions`, where it wraps below a long title. Name the active folder or filter in the title, because a narrow page hides the links that show it. The header has no margin, so put it in a `Stack` with the rest of the page.",
      alternatives: { Title: "a section of the page needs a heading" },
      related: ["Title", "AppShell"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("PageHeader", Example, defaults, []) } satisfies StoryObj;
