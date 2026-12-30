import { Card, Image, Text, Title } from "@aquarelle-ui/react";

export const defaults = { withBorder: true } as const;
export function Example(props: Partial<Parameters<typeof Card<"div">>[0]> = {}) {
  return (
    <Card {...defaults} style={{ gap: "var(--card-padding)" }} {...props}>
      <Card.Section>
        <Image src="./photos/jetty.webp" alt="A long jetty with white railings above a rocky shore" h={160} />
      </Card.Section>
      <div>
        <Title order={2} size="h3">
          North Jetty
        </Title>
        <Text>12 observations</Text>
      </div>
    </Card>
  );
}
