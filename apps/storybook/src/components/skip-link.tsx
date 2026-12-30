import { Anchor, SkipLink, Stack, Text, Title } from "@aquarelle-ui/react";

export const defaults = { href: "#report", children: "Skip to report" } as const;
export function Example(props: Partial<Parameters<typeof SkipLink>[0]> = {}) {
  return (
    <Stack gap="sm" align="start" pt="var(--aq-control-sm)">
      <SkipLink {...defaults} {...props} />
      <Text>
        <bdi>Tab to reveal the skip link.</bdi>
      </Text>
      <Anchor href="#report">Contents</Anchor>
      <Title order={2} tabIndex={-1} id="report">
        Station report
      </Title>
    </Stack>
  );
}
