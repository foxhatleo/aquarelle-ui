import { Button, Group, SegmentedControl, useAquarelle, type Appearance } from "@aquarelle-ui/react";

const choices: { value: Appearance; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function AppearanceToggle() {
  const { appearance, setAppearance, resetAppearance } = useAquarelle();
  return (
    <Group>
      <SegmentedControl aria-label="Appearance" data={choices} value={appearance} onChange={setAppearance} />
      <Button variant="subtle" onClick={resetAppearance}>
        Reset to the system setting
      </Button>
    </Group>
  );
}
