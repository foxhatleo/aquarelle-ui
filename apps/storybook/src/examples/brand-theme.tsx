import {
  Anchor,
  AquarelleProvider,
  Button,
  Checkbox,
  Group,
  Stack,
  type AquarelleProviderProps,
} from "@aquarelle-ui/react";
import { contrastIssues, semanticColors, type Palette } from "@aquarelle-ui/tokens";

// Ten opaque colors from pale to deep. Light fills a button with the seventh, dark with the fifth.
const lupin = [
  "#f5f3ff",
  "#e6e1ff",
  "#cec4ff",
  "#b5a7ff",
  "#9f8cff",
  "#8871f2",
  "#5a45b8",
  "#49379b",
  "#382a78",
  "#291f56",
] as const satisfies Palette;

// The provider refuses a ramp that is hard to read. This list names the pairs to fix and is empty when all are fine.
export const issues = (["light", "dark"] as const).flatMap((scheme) => contrastIssues(semanticColors(lupin, scheme)));

// Keep it outside the component, so that a render does not build the theme again.
export const brand = {
  accent: lupin,
  extendTheme: { components: { Button: { defaultProps: { size: "lg" } } } },
} satisfies Partial<AquarelleProviderProps>;

export function App() {
  return (
    <AquarelleProvider {...brand}>
      <Sharing />
    </AquarelleProvider>
  );
}

export function Sharing() {
  return (
    <Stack align="flex-start">
      <Checkbox label="Share with the survey team" defaultChecked />
      <Anchor href="#sharing">Who can see this collection?</Anchor>
      <Group>
        <Button variant="default">Cancel</Button>
        <Button variant="light">Save a copy</Button>
        <Button>Save changes</Button>
      </Group>
    </Stack>
  );
}
