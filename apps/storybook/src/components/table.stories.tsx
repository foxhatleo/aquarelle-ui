import { Stack, Table, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./table";
export default {
  title: "Components/Data display/Table",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Table",
      Example,
      description: "Show comparable values in a compact, semantic table.",
      guidance: "Use a caption and column headers. Align figures to the end so that people can compare them.",
      accessibility: "Set `scope` on every header. Wrap wide content in a named scrolling region.",
      alternatives: { DataTable: "people search, sort or select the records", List: "each item is one line of text" },
      related: ["DataTable", "ScrollRegion"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Table", Example, defaults, []) } satisfies StoryObj;

const guidance = {
  TableCaption: "The caption names the dataset. Change its text in Controls.",
  TableScrollContainer: "Scroll across the survey to compare observations without moving the page.",
  TableThead: "The header groups the column names above the readings.",
  TableTh: "A header cell names the column below it. Try a longer label in Controls.",
  TableTbody: "The body holds station records, separate from the total.",
  TableTr: "The first row keeps North Jetty and its sample count together.",
  TableTd: "The first numeric cell holds the North Jetty count. Edit it to update the total.",
  TableTfoot: "The footer summarizes the counts for all three stations.",
};
type Part = keyof typeof guidance;
const emphasis = { backgroundColor: "var(--aq-accent-subtle)", color: "var(--aq-on-accent-subtle)" };

function SurveyTable({ part, args }: { part: Part; args: Record<string, unknown> }) {
  const selected = (name: Part) => (name === part ? { style: emphasis, ...args } : {});
  const caption = part === "TableCaption" ? String(args.children) : "June survey";
  const label = part === "TableTh" ? String(args.children) : "Station";
  const first = part === "TableTd" ? Number(args.children) : 12;
  const rows = [
    ["North Jetty", Number.isFinite(first) ? first : 0, "16 June", "Low water"],
    ["Salt Marsh", 8, "18 June", "High water"],
    ["East Pier", 5, "20 June", "Falling tide"],
  ] as const;
  const wide = part === "TableScrollContainer";
  const table = (
    <Table className="aq-tabular">
      <Table.Caption {...selected("TableCaption")}>{caption}</Table.Caption>
      <Table.Thead {...selected("TableThead")}>
        <Table.Tr>
          <Table.Th scope="col" {...selected("TableTh")}>
            {label}
          </Table.Th>
          <Table.Th scope="col" ta="end">
            Samples
          </Table.Th>
          {wide && (
            <>
              <Table.Th scope="col">Last visit</Table.Th>
              <Table.Th scope="col">Conditions</Table.Th>
            </>
          )}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody {...selected("TableTbody")}>
        {rows.map(([station, count, day, tide], index) => (
          <Table.Tr key={station} {...(index === 0 ? selected("TableTr") : {})}>
            <Table.Th scope="row">{station}</Table.Th>
            <Table.Td ta="end" {...(index === 0 ? selected("TableTd") : {})}>
              {count}
            </Table.Td>
            {wide && (
              <>
                <Table.Td>{day}</Table.Td>
                <Table.Td>{tide}</Table.Td>
              </>
            )}
          </Table.Tr>
        ))}
      </Table.Tbody>
      <Table.Tfoot {...selected("TableTfoot")}>
        <Table.Tr>
          <Table.Th scope="row">Total</Table.Th>
          <Table.Td ta="end">{rows.reduce((sum, row) => sum + row[1], 0)}</Table.Td>
          {wide && <Table.Td colSpan={2} />}
        </Table.Tr>
      </Table.Tfoot>
    </Table>
  );
  return (
    <Stack gap="sm" style={{ maxInlineSize: "var(--aq-measure-form)" }}>
      <Text c="text-muted">{guidance[part]}</Text>
      {wide ? (
        <Table.ScrollContainer
          type="native"
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Native mode fixes the scroll viewport to a div.
          role="region"
          aria-label="June survey"
          tabIndex={0}
          minWidth={640}
          {...args}
        >
          {table}
        </Table.ScrollContainer>
      ) : (
        table
      )}
    </Stack>
  );
}

function partStory(name: Part, initial: Record<string, unknown> = {}) {
  return story(name, (args: Record<string, unknown>) => <SurveyTable part={name} args={args} />, initial);
}

export const TableCaption = {
  ...partStory("TableCaption", { children: "Samples by station in June" }),
  name: "TableCaption",
  tags: ["!dev"],
};
export const TableScrollContainer = {
  ...partStory("TableScrollContainer", { minWidth: 640 }),
  name: "TableScrollContainer",
  tags: ["!dev"],
};
export const TableTbody = { ...partStory("TableTbody"), name: "TableTbody", tags: ["!dev"] };
export const TableTd = { ...partStory("TableTd", { children: 12 }), name: "TableTd", tags: ["!dev"] };
export const TableTfoot = { ...partStory("TableTfoot"), name: "TableTfoot", tags: ["!dev"] };
export const TableTh = { ...partStory("TableTh", { children: "Station" }), name: "TableTh", tags: ["!dev"] };
export const TableThead = { ...partStory("TableThead"), name: "TableThead", tags: ["!dev"] };
export const TableTr = { ...partStory("TableTr"), name: "TableTr", tags: ["!dev"] };
export const TableDataRenderer = {
  ...story(
    "Table.DataRenderer",
    (props: Record<string, unknown>) => (
      <Table>
        <Table.DataRenderer data={{ caption: "Depth", head: ["Site", "Depth"], body: [["Pier", "9 cm"]] }} {...props} />
      </Table>
    ),
    {},
    [],
  ),
  name: "Table.DataRenderer",
  tags: ["!dev"],
};
