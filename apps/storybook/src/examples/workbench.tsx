import {
  Button,
  Drawer,
  EmptyState,
  Group,
  ScrollRegion,
  Select,
  SimpleGrid,
  Stack,
  StatusIndicator,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@aquarelle-ui/react";
import { useRef, useState } from "react";

type Status = "pending" | "approved" | "changes";
interface Note {
  id: string;
  title: string;
  station: string;
  observer: string;
  date: string;
  measurements: readonly (readonly [name: string, value: string])[];
  body: string;
  status: Status;
  /** What the reviewer writes to the observer. */
  reply: string;
}
const records: Note[] = [
  {
    id: "NW-021",
    title: "The channel at dawn",
    station: "East Pier",
    observer: "Mara Holt",
    date: "14 March 2027",
    measurements: [
      ["Water level", "1.2 m"],
      ["Water temperature", "7.4 °C"],
    ],
    body: "The channel was calm at first light. Two boats left before the reading, so I waited until the gauge had settled.",
    status: "pending",
    reply: "",
  },
  {
    id: "NW-022",
    title: "A second stand of eelgrass",
    station: "East Pier",
    observer: "Mara Holt",
    date: "15 March 2027",
    measurements: [
      ["Length of the stand", "18 m"],
      ["Depth at low water", "60 cm"],
    ],
    body: "Just beyond the ferry slip, a new ribbon of eelgrass follows the edge of the channel.",
    status: "approved",
    reply: "",
  },
  {
    id: "NW-023",
    title: "Wintering birds",
    station: "Reef",
    observer: "Ines Duarte",
    date: "16 March 2027",
    measurements: [
      ["Brent geese", "46"],
      ["Water level", "0.4 m"],
    ],
    body: "I counted 46 brent geese on the outer reef at low water. They fed on the eelgrass until the tide turned.",
    status: "pending",
    reply: "",
  },
  {
    id: "NW-024",
    title: "After the spring tides",
    station: "Reef",
    observer: "Ines Duarte",
    date: "18 March 2027",
    measurements: [
      ["Beach width", "31 m"],
      ["Height of the wrack line", "2.1 m"],
    ],
    body: "The highest tide left its wrack line two metres above the last one. The marker posts are still in place.",
    status: "pending",
    reply: "",
  },
];
const statuses = {
  pending: ["warning", "Pending"],
  approved: ["success", "Approved"],
  changes: ["info", "Changes requested"],
} as const;
function ReviewStatus({ status }: { status: Status }) {
  const [tone, label] = statuses[status];
  return <StatusIndicator tone={tone}>{label}</StatusIndicator>;
}
function totals(items: readonly Note[]) {
  const count = (status: Status) => items.filter((item) => item.status === status).length;
  const [pending, approved, changes] = [count("pending"), count("approved"), count("changes")];
  const start = `${items.length} records in total, ${pending} pending`;
  return changes
    ? `${start}, ${approved} approved and ${changes} with changes requested`
    : `${start} and ${approved} approved`;
}

function QueueTable({ items, onOpen }: { items: readonly Note[]; onOpen: (item: Note) => void }) {
  return (
    <ScrollRegion label="Survey records">
      <Table verticalSpacing="sm">
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col" visibleFrom="xs">
              Record
            </Table.Th>
            <Table.Th scope="col">Field note</Table.Th>
            <Table.Th scope="col" visibleFrom="xs">
              Station
            </Table.Th>
            <Table.Th scope="col" visibleFrom="xs">
              Status
            </Table.Th>
            <Table.Th scope="col" ta="end">
              Action
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {items.map((item) => (
            <Table.Tr key={item.id}>
              <Table.Td visibleFrom="xs">
                <bdi className="aq-identifier">{item.id}</bdi>
              </Table.Td>
              <Table.Th scope="row">
                {item.title}
                <Group gap="xs" mt="xs" hiddenFrom="xs">
                  <Text c="text-muted">
                    <bdi className="aq-identifier">{item.id}</bdi>, {item.station}
                  </Text>
                  <ReviewStatus status={item.status} />
                </Group>
              </Table.Th>
              <Table.Td visibleFrom="xs">{item.station}</Table.Td>
              <Table.Td visibleFrom="xs">
                <ReviewStatus status={item.status} />
              </Table.Td>
              <Table.Td ta="end">
                <Button
                  id={"review-" + item.id}
                  variant={item.status === "pending" ? "light" : "default"}
                  aria-label={(item.status === "pending" ? "Review " : "View ") + item.title}
                  onClick={(event) => {
                    // Safari does not focus a clicked button, and focus returns to it when the panel closes.
                    event.currentTarget.focus();
                    onOpen(item);
                  }}
                >
                  {item.status === "pending" ? "Review" : "View"}
                </Button>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </ScrollRegion>
  );
}

function Evidence({ note }: { note: Note }) {
  const rows = [["Station", note.station], ["Observer", note.observer], ["Date", note.date], ...note.measurements];
  return (
    <>
      <Table>
        <Table.Tbody>
          <Table.Tr>
            <Table.Th scope="row">Record</Table.Th>
            <Table.Td>
              <bdi className="aq-identifier">{note.id}</bdi>
            </Table.Td>
          </Table.Tr>
          {rows.map(([name, value]) => (
            <Table.Tr key={name}>
              <Table.Th scope="row">{name}</Table.Th>
              <Table.Td>
                <bdi>{value}</bdi>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <Text>{note.body}</Text>
    </>
  );
}
interface DecisionProps {
  reply: string;
  onReply: (reply: string) => void;
  onDecide: (status: Status) => void;
}
function Decision({ reply, onReply, onDecide }: DecisionProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [asked, ask] = useState(false);
  const missing = !reply.trim();
  return (
    <>
      <Textarea
        ref={field}
        label="Note for the observer"
        description="Needed when you request changes."
        autosize
        minRows={3}
        mt="md"
        value={reply}
        onChange={(event) => onReply(event.currentTarget.value)}
        error={asked && missing && "Say what the observer should change."}
      />
      <div className="aq-dialog-footer">
        <Button
          variant="default"
          onClick={() => {
            if (!missing) return onDecide("changes");
            ask(true);
            field.current?.focus();
          }}
        >
          Request changes
        </Button>
        <Button onClick={() => onDecide("approved")}>Approve</Button>
      </div>
    </>
  );
}

function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      order={2}
      title="No matching field notes"
      action={
        <Button variant="default" onClick={onClear}>
          Clear filters
        </Button>
      }
    >
      Try another title, record number or station.
    </EmptyState>
  );
}

const outcomes = {
  pending: (title: string) => title + " is pending again.",
  approved: (title: string) => title + " approved.",
  changes: (title: string) => "Changes requested for " + title + ".",
};
// A column keeps the buttons of a short review at the bottom of the panel. In an app, keep these rules in its stylesheet.
const column = `.review-panel, .review-panel-body { display: flex; flex-direction: column }
.review-panel-body { flex-grow: 1 }`;
export function Workbench({ initialSearch = "" }: { initialSearch?: string }) {
  const find = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState(false);
  const [items, setItems] = useState(records);
  const [query, search] = useState(initialSearch);
  const [site, setSite] = useState<string | null>("All");
  // The panel works on its own copy, so its content stays the same while it closes.
  const [current, select] = useState<Note>();
  const [message, report] = useState("");
  const [previous, remember] = useState<Note>();
  const term = query.trim().toLowerCase();
  const matches = items.filter(
    (item) =>
      (site === "All" || item.station === site) &&
      [item.title, item.id, item.station].some((text) => text.toLowerCase().includes(term)),
  );
  function store(note: Note) {
    setItems(items.map((item) => (item.id === note.id ? note : item)));
  }
  function decide(note: Note, status: Status) {
    store({ ...note, status });
    report(outcomes[status](note.title));
    remember(status === "pending" ? undefined : note);
  }
  return (
    <Stack gap="lg">
      <div>
        <Title>Review queue</Title>
        <Text c="text-muted" mt="xs">
          {totals(items)}
        </Text>
      </div>
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput
          ref={find}
          label="Find by title, record or station"
          type="search"
          value={query}
          onChange={(event) => search(event.currentTarget.value)}
        />
        <Select
          label="Station"
          data={["All", "East Pier", "Reef"]}
          allowDeselect={false}
          value={site}
          onChange={setSite}
        />
      </SimpleGrid>
      <Stack gap="xs">
        {/* As high as Undo, so that the table stays in place when it appears. */}
        <Group justify="space-between" gap="xs" mih="var(--aq-control-xs)">
          <output>
            {matches.length} {matches.length === 1 ? "matching record" : "matching records"}
          </output>
          <Group gap="xs">
            <output>{message}</output>
            {previous && (
              <Button
                size="xs"
                variant="subtle"
                onClick={() => {
                  decide(previous, "pending");
                  (document.getElementById("review-" + previous.id) ?? find.current)?.focus();
                }}
              >
                Undo
              </Button>
            )}
          </Group>
        </Group>
        {matches.length ? (
          <QueueTable
            items={matches}
            onOpen={(item) => {
              select(item);
              setOpened(true);
            }}
          />
        ) : (
          <NoMatches
            onClear={() => {
              search("");
              setSite("All");
              find.current?.focus();
            }}
          />
        )}
      </Stack>
      <Drawer
        position="right"
        title={current?.title}
        opened={opened}
        onClose={() => {
          // The close button still works while the panel leaves after a decision, which must stay.
          if (opened && current) store(current);
          setOpened(false);
        }}
        classNames={{ content: "review-panel", body: "review-panel-body" }}
      >
        <style href="review-panel" precedence="low">
          {column}
        </style>
        {current && (
          <Stack>
            <Evidence note={current} />
            {current.status !== "pending" && (
              <div>
                <ReviewStatus status={current.status} />
                {current.reply && <Text mt="xs">{current.reply}</Text>}
              </div>
            )}
          </Stack>
        )}
        {current?.status === "pending" && (
          <Decision
            reply={current.reply}
            onReply={(reply) => select({ ...current, reply })}
            onDecide={(status) => {
              decide(current, status);
              setOpened(false);
            }}
          />
        )}
      </Drawer>
    </Stack>
  );
}
