import { Paper, Stack, Text, Title } from "@aquarelle-ui/react";
import { AppShell } from "@aquarelle-ui/react/workspace";

export const defaults = {
  labels: { navigation: "Collections" },
  children: "12 observations in June",
  sidebar: "North Jetty",
};
export function Example(props: Parameters<typeof AppShell>[0] = defaults) {
  const shell = (
    <AppShell {...props}>
      <Stack gap="xs">
        <Title order={3}>Survey log</Title>
        <div>
          <bdi>{typeof props.children === "function" ? defaults.children : props.children}</bdi>
        </div>
        <Text>
          <bdi>The team completed its morning survey at low tide.</bdi>
        </Text>
      </Stack>
    </AppShell>
  );
  if (props.fullPage) return shell;
  return <Paper withBorder>{shell}</Paper>;
}
