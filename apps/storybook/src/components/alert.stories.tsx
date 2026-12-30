import { Alert, Button, Stack } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { gallery } from "../catalog/gallery";
import { dismiss } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./alert";
export default {
  title: "Components/Feedback/Alert",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Alert",
      Example,
      Gallery: gallery(
        (look) => (
          <Alert title="New readings" {...look}>
            Reload the page.
          </Alert>
        ),
        { variant: ["light", "filled", "outline", "default"] },
      ),
      description: "Explain a problem or a result where it happened, and how to deal with it.",
      guidance:
        "Include a clear title and an action the reader can take. Set `color` to `success`, `warning`, `danger`, `info` or `neutral`. Each brings its own mark, and `icon` replaces it.",
      accessibility:
        "A screen reader reads an alert as soon as it appears, so keep it short. Give the close button an accessible name. Dismissing the alert with the keyboard moves focus to the next control. Move it yourself when another place helps more, as this example does.",
      alternatives: {
        Callout: "the note is a fixed part of an article",
        StatusIndicator: "a record needs its state in a word or two",
        NotificationQueue: "the message answers an action and can leave by itself",
      },
      pair: {
        do: 'Say what is wrong and what to do, such as "Rows 3 and 5 have no date. You can save the other 12."',
        avoid: 'Leaving people without a next step, such as "Something went wrong."',
      },
      related: ["Callout", "NotificationQueue"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Alert", Example, defaults, ["onClose", "onVisibleChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: dismiss };
const tones = ["success", "warning", "danger", "info", "neutral"] as const;
const messages = {
  success: ["Survey published", "Everyone on the project can read it."],
  warning: ["Two rows need attention", "Rows 3 and 5 have no date."],
  danger: ["Import failed", "The file has no station column. Choose another file."],
  info: ["New readings available", "Reload the page to see them."],
  neutral: ["Archive is read-only", "Copy a record to edit it."],
};
export const Tones = story(
  "Alert",
  (props: Parameters<typeof Alert>[0]) => (
    <Stack gap="sm">
      {tones.map((tone) => (
        <Alert key={tone} {...props} color={tone} title={<bdi>{messages[tone][0]}</bdi>}>
          <bdi>{messages[tone][1]}</bdi>
        </Alert>
      ))}
    </Stack>
  ),
  {},
  [],
);
export const BetweenControls: StoryObj = {
  render: () => (
    <Stack align="start">
      <Button variant="default">Choose another file</Button>
      <Alert color="warning" title="Two rows need attention" withCloseButton closeButtonLabel="Dismiss warning">
        Rows 3 and 5 have no date.
      </Alert>
      <Button>Import the rest</Button>
    </Stack>
  ),
};
