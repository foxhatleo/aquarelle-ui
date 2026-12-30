import { Button, NavLink, Stack, Text, TextInput, Title } from "@aquarelle-ui/react";
import { NotificationQueue, type NotificationHandle } from "@aquarelle-ui/react/feedback";
import { AppShell, PageHeader, SplitView, CommandPalette } from "@aquarelle-ui/react/workspace";
import { useLayoutEffect, useRef, useState, type Ref, type RefObject } from "react";

const notes = [
  {
    id: "NW-041",
    folder: "Survey log",
    station: "North Jetty",
    day: 16,
    subject: "A falling tide",
    body: "The bottom step was dry when we arrived at 05:40. Half an hour later the water had fallen another three centimetres.",
  },
  {
    id: "NW-037",
    folder: "Survey log",
    station: "Salt Marsh",
    day: 12,
    subject: "Nesting lapwings",
    body: "Three pairs of lapwings are nesting on the upper bank. Count from the footbridge this week to keep the path clear.",
  },
  {
    id: "NW-029",
    folder: "Equipment",
    station: "South Pier",
    day: 8,
    subject: "Replacement sensor",
    body: "The replacement sensor arrived on the noon ferry. We’ll compare it with the old gauge for two days before taking it out to the pier.",
  },
];
type Note = (typeof notes)[number];
const all = "All notes";
const folders = [all, ...new Set(notes.map((note) => note.folder))];
const origin = ({ station, day }: Note) => `${station}, ${day} March`;

function Folders({ current, onChoose }: { current: string; onChoose: (name: string) => void }) {
  return (
    <Stack gap="2xs">
      <Text fw={600} mb="2xs">
        Estuary
      </Text>
      {folders.map((name) => (
        <NavLink
          key={name}
          component="button"
          type="button"
          active={name === current}
          aria-current={name === current ? "true" : undefined}
          label={name}
          onClick={() => onChoose(name)}
        />
      ))}
    </Stack>
  );
}

interface NoteListProps {
  items: readonly Note[];
  current: Note | undefined;
  /** The button of each note, so that focus can move to one. */
  rows: RefObject<Map<string, HTMLButtonElement>>;
  onRead: (note: Note) => void;
}
function NoteList({ items, current, rows, onRead }: NoteListProps) {
  return (
    <Stack gap="2xs">
      {items.map((item) => (
        <NavLink
          key={item.id}
          component="button"
          type="button"
          active={item === current}
          aria-pressed={item === current}
          label={item.subject}
          description={origin(item)}
          ref={(el) => {
            if (el) rows.current.set(item.id, el);
            else rows.current.delete(item.id);
          }}
          onClick={() => onRead(item)}
        />
      ))}
    </Stack>
  );
}

interface NoteReaderProps {
  note: Note;
  /** Only a narrow page needs a way back, because it shows one pane at a time. */
  compact: boolean;
  backRef: Ref<HTMLButtonElement>;
  onBack: () => void;
  onArchive: () => void;
}
function NoteReader({ note, compact, backRef, onBack, onArchive }: NoteReaderProps) {
  return (
    <Stack align="flex-start">
      {compact && (
        <Button ref={backRef} variant="default" onClick={onBack}>
          Back to list
        </Button>
      )}
      <Stack gap="xs">
        <Stack gap="2xs">
          <Text c="text-muted">{origin(note)}</Text>
          <Title order={3}>{note.subject}</Title>
        </Stack>
        <Text lh="var(--aq-reading-leading)">{note.body}</Text>
      </Stack>
      <Button variant="default" onClick={onArchive}>
        Archive note
      </Button>
    </Stack>
  );
}

interface FinderProps {
  items: readonly Note[];
  onOpen: (note: Note) => void;
  onArchive: (note: Note) => void;
}
/** Finds a note by its subject, station or folder. A station leads to the note before any action on it. */
function Finder({ items, onOpen, onArchive }: FinderProps) {
  return (
    <CommandPalette
      shortcut
      labels={{ search: "Find a note or action", noMatches: "No matching notes or actions" }}
      commands={[
        ...items.map((note) => ({
          id: "open-" + note.id,
          label: "Go to " + note.subject,
          keywords: note.station + " " + note.folder,
          run: () => onOpen(note),
        })),
        ...items.map((note) => ({
          id: "archive-" + note.id,
          label: "Archive " + note.subject,
          run: () => onArchive(note),
        })),
      ]}
    />
  );
}

export function Example() {
  const [term, search] = useState("");
  const [folder, filter] = useState(all);
  const [selected, select] = useState(notes[0]!);
  const [archived, store] = useState<readonly string[]>([]);
  const [size, set] = useState(42);
  const [compact, setCompact] = useState(false);
  const [pane, setPane] = useState<"primary" | "secondary">("primary");
  const items = useRef(new Map<string, HTMLButtonElement>());
  const back = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const notices = useRef<NotificationHandle>(null);
  const inbox = notes.filter((item) => !archived.includes(item.id));
  const visible = inbox.filter(
    (item) =>
      (folder === all || item.folder === folder) &&
      [item.station, item.subject, item.body].some((value) => value.toLowerCase().includes(term.trim().toLowerCase())),
  );
  const note = visible.includes(selected) ? selected : visible[0];
  const reading = compact && pane === "secondary" && !!note;
  // Focus only after the destination exists and its pane is visible.
  const pending = useRef<"list" | "note" | null>(null);
  const focusSearch = () => list.current?.querySelector("input")?.focus();
  useLayoutEffect(() => {
    if (pending.current === "note" && compact) back.current?.focus();
    if (pending.current === "list") {
      const row = note && items.current.get(note.id);
      if (row) row.focus();
      else focusSearch();
      // The notice covers the end of a small screen, so bring the row to its middle.
      if (compact) row?.scrollIntoView({ block: "center" });
    }
    pending.current = null;
  });
  function read(item: Note) {
    select(item);
    if (compact && pane === "primary") {
      pending.current = "note";
      setPane("secondary");
    }
  }
  function showList() {
    pending.current = "list";
    setPane("primary");
  }
  function show(name: string) {
    setPane("primary");
    filter(name);
    search("");
    select(inbox.find((item) => item.folder === name) ?? notes[0]!);
  }
  function restore(item: Note) {
    store((ids) => ids.filter((id) => id !== item.id));
    // Show it, even if the reader has moved to another folder since.
    filter((current) => (current === item.folder ? current : all));
    search("");
    select(item);
    showList();
  }
  function archive(item: Note) {
    store((ids) => [...ids, item.id]);
    // Continue with the note that takes its place, or with the last one.
    if (item === note) select(visible[visible.indexOf(item) + 1] ?? visible.at(-2) ?? item);
    showList();
    notices.current?.push({
      id: item.id,
      tone: "success",
      message: item.subject + " archived",
      action: { label: "Undo", run: () => restore(item) },
    });
  }
  const folderLinks = (close: () => void) => (
    <Folders
      current={folder}
      onChoose={(name) => {
        show(name);
        close();
      }}
    />
  );
  return (
    <>
      <AppShell sidebar={folderLinks}>
        {(navigation) => (
          <Stack>
            {/* On a narrow page an open note needs the room. Its palette stays mounted for the shortcut. */}
            <div hidden={reading}>
              <PageHeader
                order={2}
                title={folder === all ? "March notes" : folder}
                description={visible.length === 1 ? "1 field note" : visible.length + " field notes"}
                actions={
                  <>
                    {navigation}
                    <Finder
                      items={inbox}
                      onOpen={(item) => {
                        filter(all);
                        search("");
                        read(item);
                      }}
                      onArchive={archive}
                    />
                  </>
                }
              />
            </div>
            <SplitView
              label="Notes width"
              compactPane={reading ? "secondary" : "primary"}
              onCompactChange={(next) => {
                if (!next && pane === "secondary") {
                  if (document.activeElement === back.current) pending.current = "list";
                  setPane("primary");
                }
                setCompact(next);
              }}
              size={size}
              onSizeChange={set}
              primary={
                <Stack ref={list}>
                  <TextInput
                    type="search"
                    label="Filter notes"
                    value={term}
                    onChange={(event) => search(event.currentTarget.value)}
                  />
                  {!visible.length &&
                    (term.trim() ? (
                      <>
                        <Text>No notes match this search.</Text>
                        <Button
                          variant="default"
                          onClick={() => {
                            search("");
                            focusSearch();
                          }}
                        >
                          Clear search
                        </Button>
                      </>
                    ) : (
                      <Text>{folder === all ? "No notes left to read." : `No notes in ${folder}.`}</Text>
                    ))}
                  {!!visible.length && <NoteList items={visible} current={note} rows={items} onRead={read} />}
                </Stack>
              }
            >
              {note && (
                <NoteReader
                  note={note}
                  compact={compact}
                  backRef={back}
                  onBack={showList}
                  onArchive={() => archive(note)}
                />
              )}
            </SplitView>
          </Stack>
        )}
      </AppShell>
      {/* Archiving can start in either pane, so its Undo floats above both. */}
      <NotificationQueue placement="bottom-end" label="Archived notes" handleRef={notices} />
    </>
  );
}
