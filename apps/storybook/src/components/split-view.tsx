import { Paper, Stack, Title } from "@aquarelle-ui/react";
import { SplitView } from "@aquarelle-ui/react/workspace";

export const defaults = {
  primary: "Stations",
  children: "12 records at North Jetty",
  label: "Station list width",
  defaultSize: 35,
};
export function Example(props: Parameters<typeof SplitView>[0] = defaults) {
  return (
    <Paper withBorder>
      <SplitView
        {...props}
        primary={
          <Stack gap="xs">
            <Title order={4}>{props.primary}</Title>
            <strong>North Jetty</strong>
            <span>South Bank</span>
            <span>East Pier</span>
          </Stack>
        }
      >
        <Stack gap="xs">
          <span>
            <bdi>{props.children}</bdi>
          </span>
          <span>
            <bdi>Latest reading at 06:00 UTC</bdi>
          </span>
        </Stack>
      </SplitView>
    </Paper>
  );
}
