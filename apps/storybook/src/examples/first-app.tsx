import "@aquarelle-ui/react/styles.css";
import { AquarelleProvider, Button, Group } from "@aquarelle-ui/react";

export function App() {
  return (
    <AquarelleProvider accent="rose" defaultAppearance="system">
      <Group>
        <Button variant="default">Cancel</Button>
        <Button>Save changes</Button>
      </Group>
    </AquarelleProvider>
  );
}
