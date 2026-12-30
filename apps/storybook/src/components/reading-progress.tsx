import { ScrollRegion, Stack, Text, Title } from "@aquarelle-ui/react";
import { ReadingProgress } from "@aquarelle-ui/react/editorial";

export const defaults = { articleId: "reading-sample", value: 48, label: "Report progress" };
export function Example(props: Parameters<typeof ReadingProgress>[0] = defaults) {
  return (
    <Stack gap="md">
      <ReadingProgress {...props} />
      <Stack component="article" gap="xs" id={props.articleId}>
        <Title order={2}>Shoreline report</Title>
        <Text>
          <bdi>The survey covers both sides of the harbor.</bdi>
        </Text>
      </Stack>
    </Stack>
  );
}

const stations = [
  [
    "North Jetty",
    "The lowest steps were still under water at dawn. We tied a new staff gauge to the inside of the pier, where the pilings shelter it from waves.",
  ],
  [
    "East Pier",
    "At ten past six the first ferry left a wake high enough to cover both painted markers. We waited for the water to settle and recorded the next three readings.",
  ],
  [
    "Salt Marsh",
    "A line of eelgrass marks the upper reach of the spring tide. We measured the distance to the nearest pool from the footbridge to avoid disturbing nesting birds.",
  ],
  [
    "West Sound",
    "On the far side of the harbor a narrow channel emptied slowly. The last pool stayed connected to open water for almost an hour after the jetty steps dried.",
  ],
  [
    "South Lock",
    "A second team took readings from the lock wall. The staff here is marked in millimetres. We converted each value to centimetres before comparing the two notebooks.",
  ],
  [
    "Old Harbour",
    "Back at the landing we compared both survey routes. The sheltered stations agreed within two centimetres. The exposed pier needs a second visit between ferries.",
  ],
] as const;

function Notes() {
  return (
    <>
      <h1>Following the tide</h1>
      <p>
        From the first ferry to low water, the team followed the shoreline between six stations. Scroll through the log
        to track your progress.
      </p>
      {stations.map(([name, note]) => (
        <section key={name}>
          <h2>{name}</h2>
          <p>{note}</p>
        </section>
      ))}
    </>
  );
}
export function FieldReport() {
  return (
    <article className="aq-prose" id="field-report" style={{ marginInline: "auto" }}>
      {/* The bar is left out of print. Without a fill or space of its own, nothing of this row is printed either. */}
      <div style={{ position: "sticky", insetBlockStart: 0 }}>
        <ReadingProgress articleId="field-report" label="Survey progress" />
      </div>
      <Notes />
    </article>
  );
}
export function PaneReport() {
  return (
    <Stack gap="sm">
      <ReadingProgress articleId="pane-report" label="Survey progress" />
      <ScrollRegion label="Field report" style={{ maxBlockSize: "24rem" }}>
        <article className="aq-prose" id="pane-report">
          <Notes />
        </article>
      </ScrollRegion>
    </Stack>
  );
}
