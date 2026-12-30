import { ScrollRegion, Stack, Text, Title } from "@aquarelle-ui/react";
import { TableOfContents } from "@aquarelle-ui/react/editorial";

export const defaults = {
  items: [
    { id: "first-visit", label: "First visit" },
    { id: "findings", label: "Findings" },
  ],
  label: "Report sections",
};
export function Example(props: Parameters<typeof TableOfContents>[0] = defaults) {
  return (
    <>
      <TableOfContents {...props} />
      {props.items.map((item) => (
        <Title order={2} my="md" tabIndex={-1} id={item.id} key={item.id}>
          {item.label}
        </Title>
      ))}
    </>
  );
}

const report = [
  ["Arrival", "The lowest steps were still under water at dawn. We tied a new staff gauge to the inside of the pier."],
  ["Readings", "The water fell from 38 to 16 centimetres between four and six. The ferry wake reached both markers."],
  ["Wildlife", "Two herons stayed on the outer rocks until the channel was dry. Eelgrass marks the last spring tide."],
  ["Next visit", "The exposed pier needs a second reading between two ferries."],
] as const;
const place = (title: string) => "tide-" + title.toLowerCase().replace(" ", "-");
export function PaneReport() {
  return (
    <Stack gap="sm">
      <TableOfContents items={report.map(([title]) => ({ id: place(title), label: title }))} label="Tide report" />
      <ScrollRegion label="Tide report" style={{ maxBlockSize: "18rem" }}>
        <Stack gap="xl">
          {report.map(([title, text]) => (
            <Stack component="section" gap="xs" key={title}>
              <Title order={2} tabIndex={-1} id={place(title)}>
                {title}
              </Title>
              <Text>{text}</Text>
            </Stack>
          ))}
        </Stack>
      </ScrollRegion>
    </Stack>
  );
}
