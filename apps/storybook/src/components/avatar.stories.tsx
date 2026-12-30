import { Avatar, Group, Stack } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { gallery, sizes } from "../catalog/gallery";
import { story } from "../catalog/playground";
import { Example, defaults } from "./avatar";

export default {
  title: "Components/Data display/Avatar",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Avatar",
      Example,
      Gallery: gallery((look) => <Avatar src="./photos/person-4.webp" alt="" {...look} />, { size: sizes }),
      description: "Identify a person or group with an image or initials.",
      guidance:
        'Pass initials as children. They replace a photo that is missing or fails to load. Use `alt=""` when the name is beside the avatar.',
      alternatives: { Indicator: "the avatar needs a count or a mark" },
      related: ["AvatarGroup", "Indicator"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Avatar", Example, defaults, []) } satisfies StoryObj;

export const Photos: StoryObj = {
  render: () => (
    <Stack>
      <Group>
        <Avatar src="./photos/person-1.webp" alt="" size="xl" />
        Noor
      </Group>
      <Group>
        <Avatar src="./photos/person-2.webp" alt="" size="lg" />
        Theo
      </Group>
      <Group>
        <Avatar src="./photos/person-5.webp" alt="" />
        Jonas
      </Group>
      <Group>
        {/* A file that is no picture fails like a missing photo, but logs no error in the console. Lazy loading delays
            the failure, because Safari can miss one that comes at once and then shows a broken image. */}
        <Avatar src="./photos/CREDITS.md" alt="" imageProps={{ loading: "lazy" }}>
          IN
        </Avatar>
        Ines
      </Group>
    </Stack>
  ),
};
