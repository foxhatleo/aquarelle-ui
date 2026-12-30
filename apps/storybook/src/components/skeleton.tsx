import { Avatar, Card, Group, Skeleton, Stack, Text, VisuallyHidden } from "@aquarelle-ui/react";

export const defaults = { visible: true, width: "40%" };
// Each bar takes the space of one line of text.
const line = { h: "0.6lh", my: "0.2lh" };
export function Example({ visible = true, ...title }: Partial<Parameters<typeof Skeleton>[0]> = defaults) {
  return (
    <Card withBorder maw="24rem" aria-busy={visible}>
      <output>
        <VisuallyHidden>{visible && "Loading the observation"}</VisuallyHidden>
      </output>
      <Group align="start" gap="sm" wrap="nowrap">
        {visible ? (
          <>
            <Skeleton circle height={40} flex="none" />
            <Stack gap={0} flex={1}>
              <Skeleton {...line} {...title} />
              <Skeleton {...line} />
              <Skeleton {...line} w="75%" />
            </Stack>
          </>
        ) : (
          <>
            <Avatar size={40}>NJ</Avatar>
            <div>
              <Text fw={600}>North Jetty</Text>
              <Text>Water reached the lower path at dawn. Twelve lapwings stayed.</Text>
            </div>
          </>
        )}
      </Group>
    </Card>
  );
}
