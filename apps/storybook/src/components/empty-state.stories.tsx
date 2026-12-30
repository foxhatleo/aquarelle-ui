import { Button } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./empty-state";

export default {
  title: "Components/Feedback/EmptyState",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "EmptyState",
      Example,
      description: "Explain why a collection is empty and offer a next step.",
      guidance:
        "Say why there is nothing here, and offer the next step in `action`. A new collection needs its first item. An empty search needs a way back. Choose a heading level that fits the surrounding page. Its props differ from the Mantine component of the same name.",
      alternatives: { Alert: "the content could not load", Skeleton: "the content is still on its way" },
      related: ["StatusIndicator", "Alert"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("EmptyState", Example, defaults, []) } satisfies StoryObj;
function Search(props: Parameters<typeof Example>[0]) {
  return <Example action={<Button variant="default">Clear search</Button>} {...props} />;
}
export const NoResults = {
  ...story(
    "EmptyState",
    Search,
    { ...defaults, title: "No matching stations", children: "Try a shorter name, or clear the search." },
    [],
  ),
};
