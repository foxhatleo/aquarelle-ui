import { Badge, Group } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { gallery, sizes } from "../catalog/gallery";
import { story } from "../catalog/playground";
import { Example, defaults } from "./badge";

export default {
  title: "Components/Data display/Badge",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Badge",
      Example,
      Gallery: gallery((look) => <Badge {...look}>Coastal</Badge>, {
        variant: ["filled", "default", "light", "outline", "dot"],
        size: sizes,
      }),
      description: "Give a record a compact category label.",
      guidance:
        "Name a category in one or two words, in sentence case. `color` takes a status tone such as `warning`, or an accent such as `jade` to tell categories apart.",
      accessibility: "Use visible words so that the label keeps its meaning without color.",
      alternatives: {
        StatusIndicator: "the word names a state that changes",
        Indicator: "a count belongs to an icon or an avatar",
        Chip: "people can turn the label on and off",
      },
      pair: {
        do: 'Name one category, such as "Reef".',
        avoid: 'Showing a count or a state that changes, such as "3 unread" or "Syncing".',
      },
      related: ["StatusIndicator", "Indicator"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Badge", Example, defaults, []) } satisfies StoryObj;
const tones = ["success", "warning", "danger", "info", "neutral"] as const;
// Kinds of station. A state that changes belongs in a StatusIndicator.
const labels = { success: "Protected", warning: "Seasonal", danger: "Restricted", info: "Pilot", neutral: "Archive" };
export const Tones = story(
  "Badge",
  (props: Parameters<typeof Example>[0]) => (
    <Group gap="xs">
      {tones.map((tone) => (
        <Badge key={tone} {...props} color={tone}>
          {labels[tone]}
        </Badge>
      ))}
    </Group>
  ),
  { variant: "light" },
  [],
);
const habitats = { rose: "Coral", amber: "Dune", jade: "Salt marsh", lagoon: "Reef", iris: "Deep water" } as const;
export const Accents = story(
  "Badge",
  (props: Parameters<typeof Example>[0]) => (
    <Group gap="xs">
      {(Object.keys(habitats) as (keyof typeof habitats)[]).map((accent) => (
        <Badge key={accent} {...props} color={accent}>
          {habitats[accent]}
        </Badge>
      ))}
    </Group>
  ),
  { variant: "light" },
  [],
);
export const ToneDots = { ...Tones, args: { ...Tones.args, variant: "dot" } };
