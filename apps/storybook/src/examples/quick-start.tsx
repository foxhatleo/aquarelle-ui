import "@aquarelle-ui/react/styles.css";
import { AquarelleProvider, Button, Group, Stack, TextInput } from "@aquarelle-ui/react";

export function App() {
  return (
    <AquarelleProvider accent="aqua" defaultAppearance="system">
      <NewCollection />
    </AquarelleProvider>
  );
}
export function NewCollection() {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.currentTarget.reset();
      }}
    >
      <Stack>
        <TextInput name="title" label="Collection title" placeholder="e.g. Tide pools of the north coast" required />
        <Group>
          <Button type="reset" variant="default">
            Clear
          </Button>
          <Button type="submit">Create collection</Button>
        </Group>
      </Stack>
    </form>
  );
}
