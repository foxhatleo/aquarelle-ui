import { Anchor, HoverCard, Text } from "@aquarelle-ui/react";

export const defaults = { width: 220 };
export function Example(props: Partial<Parameters<typeof HoverCard>[0]> = {}) {
  return (
    <>
      <HoverCard {...defaults} {...props}>
        <HoverCard.Target>
          <Anchor href="#station">North Jetty</Anchor>
        </HoverCard.Target>
        <HoverCard.Dropdown>Sampled twice a day.</HoverCard.Dropdown>
      </HoverCard>
      <Text id="station" mt="sm" tabIndex={-1}>
        North Jetty has readings at dawn and dusk.
      </Text>
    </>
  );
}
