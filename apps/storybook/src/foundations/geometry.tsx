import { Button, Code, Group, SimpleGrid, Stack, Text, Title } from "@aquarelle-ui/react";
import { breakpoints, controlHeights, controlPaddings, radii, shadows, spacing } from "@aquarelle-ui/tokens";

import { scales } from "../catalog/token-roles";
import { Chapter } from "../reference";
import { TokenName } from "./token-name";

export function Geometry() {
  return (
    <Chapter
      section="Foundations"
      title="Spacing and radius"
      description="Use the smallest gap that makes a relationship clear. Reserve generous space for a change of subject."
    >
      <div className="plate">
        <div className="aq-prose">
          <h2>Spacing</h2>
          <p>
            Keep labels close to hints. Leave space around an input for its focus ring. Use a larger gap between
            sections than between fields. Inside a box, keep every gap smaller than its padding. Let the parent set the
            gap so margins and padding do not add up.
          </p>
        </div>
        <Stack mt="sm">
          {Object.entries(spacing).map(([name, value]) => (
            <Group key={name} wrap="nowrap">
              <div aria-hidden="true" style={{ flex: "0 0 var(--aq-space-3xl)" }}>
                <div style={{ height: "var(--aq-space-sm)", width: value, background: "var(--aq-accent-fill)" }} />
              </div>
              <div>
                <TokenName name={"--aq-space-" + name} value={value} />
                <Text>{scales.space?.uses[name]}</Text>
              </div>
            </Group>
          ))}
        </Stack>
      </div>
      <div className="plate">
        <Title order={2}>Radius</Title>
        <SimpleGrid cols={{ base: 2, sm: 5 }}>
          {Object.entries(radii).map(([name, value]) => (
            <div
              dir="ltr"
              className="scale-tile"
              style={{ borderRadius: value, borderColor: "var(--aq-border-control)" }}
              key={name}
            >
              --aq-radius-{name}
              <br />
              {value}
            </div>
          ))}
        </SimpleGrid>
      </div>
      <div className="plate">
        <Title order={2}>Elevation</Title>
        <SimpleGrid className="elevation" cols={{ base: 1, sm: 3 }}>
          {Object.entries(shadows.light).map(([name, value]) => (
            <Stack
              gap="xs"
              key={name}
              dir="ltr"
              className="scale-tile"
              style={{ boxShadow: "var(--aq-shadow-" + name + ")" }}
            >
              <strong>--aq-shadow-{name}</strong>
              <Text inherit darkHidden c="text-muted">
                {value}
              </Text>
              <Text inherit lightHidden c="text-muted">
                {shadows.dark[name as keyof typeof shadows.dark]}
              </Text>
            </Stack>
          ))}
        </SimpleGrid>
      </div>
      <div className="plate">
        <Title order={2}>Control size</Title>
        <p className="aq-prose hint">
          The space beside the label of a button is about a third of its height. A field of the same size is as high as
          the button, so a row lines up.
        </p>
        <SimpleGrid cols={{ base: 2, sm: 5 }}>
          {Object.entries(controlHeights).map(([key, height]) => (
            <Stack key={key} gap="xs" align="start" justify="flex-end">
              <Button size={key}>Save</Button>
              <TokenName name={"--aq-control-" + key} value={height} />
              <TokenName
                name={"--aq-control-padding-" + key}
                value={controlPaddings[key as keyof typeof controlPaddings]}
              />
            </Stack>
          ))}
        </SimpleGrid>
      </div>
      <div className="plate">
        <Title order={2}>Breakpoints</Title>
        <Group gap="xs">
          {Object.entries(breakpoints).map(([key, value]) => (
            <Code key={key}>
              {key} ({value})
            </Code>
          ))}
        </Group>
      </div>
    </Chapter>
  );
}
