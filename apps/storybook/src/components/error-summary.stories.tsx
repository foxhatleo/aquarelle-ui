import type { Meta, StoryObj } from "@storybook/react-vite";

import { errorLink } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./error-summary";
export default {
  title: "Components/Forms/ErrorSummary",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ErrorSummary",
      Example,
      description: "Collect form errors into a list of links to invalid fields.",
      guidance:
        "Match every error ID to its input, and repeat the guidance beside the field. Pass the errors of the last attempt. Say in its message that a field is fixed, and take it out on the next attempt, so the form does not move.",
      accessibility:
        "Move focus to the summary after a failed submission. The ID of a group, such as a RadioGroup, leads to its selected or first control.",
      alternatives: { Alert: "the problem does not belong to a field" },
      related: ["FormSection", "SaveBar"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ErrorSummary", Example, defaults, []) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: errorLink };
