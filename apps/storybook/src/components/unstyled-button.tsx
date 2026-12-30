import { Box, Flex, UnstyledButton } from "@aquarelle-ui/react";

export const defaults = {
  className: "station-tile",
  w: "100%",
  maw: 288,
  p: "md",
  fz: "sm",
  bd: "1px solid border-control",
  bdrs: "md",
} as const;

// Style props cannot answer the pointer. In an app, keep these rules in its stylesheet.
const states = `.station-tile {
  background: var(--aq-surface-raised);
  @media (hover: hover) {
    &:hover { background: var(--aq-surface-hover); }
  }
  &:active { background: var(--aq-surface-pressed); }
  &:disabled { background: none; color: var(--aq-text-disabled); }
}`;

export function Example(props: Partial<Parameters<typeof UnstyledButton<"button">>[0]> = {}) {
  return (
    <>
      <style href="station-tile" precedence="low">
        {states}
      </style>
      <UnstyledButton {...defaults} {...props}>
        <Flex component="span" align="center" justify="space-between" gap="md">
          <span>
            <Box component="strong" display="block" fw="var(--aq-weight-strong)">
              North Jetty
            </Box>
            Last reading at 09:40
          </span>
          <bdi>16&nbsp;cm</bdi>
        </Flex>
      </UnstyledButton>
    </>
  );
}
