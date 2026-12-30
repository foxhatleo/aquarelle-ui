import { Stack, Group, Button, Text, Title } from "@aquarelle-ui/react";
import { Chat, type ChatStream } from "@aquarelle-ui/react/chat";
import { DiffViewer, CodeBlock } from "@aquarelle-ui/react/code";
import { Figure, TableOfContents } from "@aquarelle-ui/react/editorial";
import { Disclosure } from "@aquarelle-ui/react/motion";
import { useState } from "react";

function reviewTitle(applied: boolean | undefined) {
  return applied ? "Applied correction" : "Review";
}
const sections = (applied: boolean | undefined) => [
  { id: "gauge", label: "Gauge log" },
  { id: "review", label: reviewTitle(applied) },
  { id: "question", label: "Ask about the report" },
];
const readings = [
  { time: "04:00", depth: 38 },
  { time: "05:00", depth: 25 },
  { time: "06:00", depth: 16 },
];
const last = readings.at(-1)!;
const draft = 61;
const csv = ["time,depth_cm", ...readings.map((row) => row.time + "," + row.depth)].join("\n") + "\n";
const suggestions = ["Which reading confirms the correction?", "What was the depth at 05:00?"];
const labels = {
  empty: "Ask about 04:00, 05:00, 06:00 or the correction.",
  placeholder: "Ask about the report…",
};
function consult(applied: boolean): ChatStream {
  return async function* ({ prompt }) {
    const time = prompt.match(/\b\d{1,2}:\d{2}\b/)?.[0]?.padStart(5, "0");
    const reading = readings.find((row) => row.time === time);
    if (reading) {
      yield `At ${reading.time} the gauge read ${reading.depth} cm.`;
      yield { type: "citation", title: "Check the gauge log for " + reading.time, href: "#gauge" };
      return;
    }
    if (time || !/draft|report|correction|transcri|confirm/i.test(prompt)) {
      yield "This log covers 04:00, 05:00 and 06:00. Ask about a time or the draft correction.";
      return;
    }
    yield applied ? "The corrected draft matches the log. " : "The draft transposes two digits. ";
    yield `At ${last.time} the gauge read ${last.depth} cm. The original draft listed ${draft} cm.`;
    yield { type: "citation", title: "Check the gauge log for " + last.time, href: "#gauge" };
  };
}

function GaugeLog() {
  const [expanded, set] = useState(false);
  const maximum = Math.max(...readings.map((row) => row.depth));
  return (
    <Stack>
      <Title order={3} id="gauge" tabIndex={-1}>
        Gauge log
      </Title>
      <Figure caption="Water depth at North Jetty on 16 March, measured in centimetres.">
        <ol
          dir="ltr"
          className="aq-tabular"
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "grid",
            gridAutoFlow: "column",
            gridAutoColumns: "minmax(0,1fr)",
          }}
        >
          {readings.map(({ time, depth }) => (
            <li key={time} style={{ textAlign: "center" }}>
              <Stack
                justify="end"
                align="center"
                gap="xs"
                style={{ minHeight: "10rem", borderBottom: "1px solid var(--aq-border-control)" }}
              >
                <Text fw={600}>{depth} cm</Text>
                <div
                  aria-hidden="true"
                  style={{
                    background: "var(--aq-accent-fill)",
                    border: "1px solid var(--aq-accent)",
                    height: (depth / maximum) * 7 + "rem",
                    width: "40%",
                    maxWidth: "5rem",
                  }}
                />
              </Stack>
              <Text component="time" display="block" mt="xs">
                {time}
              </Text>
            </li>
          ))}
        </ol>
      </Figure>
      <Disclosure label="Original station record" expanded={expanded} onExpandedChange={set} effect="slide">
        <CodeBlock filename="jetty.csv" labels={{ copy: "Copy CSV" }} source={csv} wrap showWrapControl={false} />
      </Disclosure>
    </Stack>
  );
}
function Correction({ applied, apply }: { applied: boolean | undefined; apply: (value: boolean) => void }) {
  return (
    <Stack>
      <Stack gap="xs">
        <Title order={3} tabIndex={-1} id="review">
          {reviewTitle(applied)}
        </Title>
        <Text>
          The draft lists {applied ? last.depth : draft} cm at {last.time}.
        </Text>
      </Stack>
      <DiffViewer
        filename="report.txt"
        labels={{ copy: "Copy changes", region: "Correction to the draft" }}
        wrap
        showWrapControl={false}
        source={`- ${draft} cm at ${last.time}\n+ ${last.depth} cm at ${last.time}`}
      />
      <Group>
        {/* The changes are on the page and the button takes them back, so it needs no confirmation. */}
        <Button variant={applied ? "default" : "filled"} onClick={() => apply(!applied)}>
          {applied ? "Undo correction" : "Apply correction"}
        </Button>
        <output>{applied === undefined ? "" : applied ? "Correction recorded" : "Correction undone"}</output>
      </Group>
    </Stack>
  );
}
export function Example() {
  const [applied, apply] = useState<boolean>();
  return (
    <article id="report">
      <Stack gap="lg">
        <header>
          <Title order={2}>The morning tide</Title>
          <Text c="text-muted" mb="sm">
            Field report 08 from North Jetty, 16 March
          </Text>
          <TableOfContents items={sections(applied)} />
        </header>
        <GaugeLog />
        <Correction applied={applied} apply={apply} />
        <Stack gap="xs">
          <Title order={3} tabIndex={-1} id="question">
            Ask about the report
          </Title>
          <Chat stream={consult(!!applied)} labels={labels} suggestions={suggestions} />
        </Stack>
      </Stack>
    </article>
  );
}
