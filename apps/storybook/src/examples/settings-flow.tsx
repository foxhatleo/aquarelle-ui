import { ActionIcon, Group, Stack, Text, TextInput } from "@aquarelle-ui/react";
import { ConfirmDialog } from "@aquarelle-ui/react/feedback";
import {
  FormSection,
  ErrorSummary,
  SaveBar,
  DateRange,
  AsyncChoice,
  UploadQueue,
  type Upload,
  type UploadItem,
  type FieldError,
  type Dates,
  useUploads,
} from "@aquarelle-ui/react/forms";
import { useState, useRef } from "react";

interface Attachment {
  id: string;
  name: string;
}
interface Survey {
  title: string;
  dates: Dates;
  station: string | null;
  attached: readonly Attachment[];
}
interface Issue extends FieldError {
  field: "Survey name" | "Sampling period" | "Field notes";
}

const blank: Survey = {
  title: "",
  dates: { start: "2027-03-13", end: "2027-03-15" },
  station: "East Bank",
  attached: [],
};
const stored = "Schedule saved";
const rejected = "Could not save. Your changes are still here.";
const tones: Record<string, "success" | "danger"> = { [stored]: "success", [rejected]: "danger" };
const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const transfer: Upload = async (_, { signal, report }) => {
  for (let n = 1; n <= 10; n++) {
    await pause(150);
    signal.throwIfAborted();
    report(n * 10);
  }
};
async function storeSurvey(_survey: Survey) {
  // Send the survey to your server here. Reject when it was not stored.
  await pause(600);
}
async function stations(term: string) {
  await pause(term === "s" ? 600 : 80);
  return ["South Pier", "East Bank", "North Jetty"]
    .filter((label) => label.toLowerCase().includes(term.toLowerCase()))
    .map((label) => ({ label, value: label }));
}
// Calendar dates have no time zone, so read and write them in the same one.
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

function findIssues({ title, dates: { start, end } }: Survey, items: readonly UploadItem[]) {
  const issues: Issue[] = [];
  const period = (id: string, message: string) => issues.push({ field: "Sampling period", id, message });
  const notes = (message: string) => issues.push({ field: "Field notes", id: "notes", message });
  if (!title.trim()) issues.push({ field: "Survey name", id: "survey-title", message: "Enter a survey name." });
  if (!start) period("survey", "Enter the first sampling day.");
  else if (!end) period("survey-end", "Enter the last sampling day.");
  else if (start > end) period("survey-end", `Through must be on or after ${day.format(new Date(start))}.`);
  if (items.some((item) => item.validationError)) notes("Remove empty files before saving.");
  else if (items.some((item) => item.status === "cancelled" || item.status === "failed"))
    notes("Retry or remove unfinished files.");
  else if (items.some((item) => item.status !== "complete")) notes("Wait for the uploads to finish.");
  return issues;
}

const line = "1px solid var(--aq-border)";
/** The files of the last save, in the look of the upload queue. New ones stay in the queue until the next. */
function Attachments({ files, onRemove }: { files: readonly Attachment[]; onRemove: (id: string) => void }) {
  if (!files.length) return null;
  return (
    <Stack gap="xs">
      <Text fw={500} id="attached">
        Attached files
      </Text>
      <Stack
        component="ul"
        gap={0}
        m={0}
        p={0}
        style={{ border: line, borderRadius: "var(--aq-radius-control)", listStyleType: '""' }}
        aria-labelledby="attached"
      >
        {files.map(({ id, name }, i) => (
          <Group
            key={id}
            component="li"
            p="sm"
            gap="xs"
            wrap="nowrap"
            style={{ borderBlockStart: i ? line : undefined }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="var(--aq-text-muted)"
              style={{ flex: "none" }}
            >
              <path d="M5 3h9l5 5v13H5zM14 3v5h5" strokeWidth="2.25" strokeLinejoin="round" />
            </svg>
            <Text flex={1} miw={0} style={{ overflowWrap: "anywhere" }}>
              <bdi>{name}</bdi>
            </Text>
            <ActionIcon
              size="input-xs"
              variant="subtle"
              color="neutral"
              aria-label={"Remove " + name}
              title={"Remove " + name}
              onClick={() => onRemove(id)}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor">
                <path d="M2.5 4h11M6 4V2.5h4V4M4 4v9.5h8V4M6.75 6.5v4.5m2.5-4.5v4.5" strokeWidth="1.5" />
              </svg>
            </ActionIcon>
          </Group>
        ))}
      </Stack>
    </Stack>
  );
}

function useSurvey(send: (survey: Survey) => Promise<void>) {
  const files = useUploads(transfer, (file) =>
    file.size ? undefined : "Empty file. Remove it and choose a file with data.",
  );
  const [draft, edit] = useState(blank);
  const [saved, remember] = useState<Survey>();
  const [pending, wait] = useState(false);
  const [failed, fail] = useState(false);
  const [outcome, conclude] = useState("");
  const dirty = files.items.length > 0 || JSON.stringify(draft) !== JSON.stringify(saved ?? blank);

  async function save() {
    wait(true);
    const added = files.items.map(({ id, file }) => ({ id, name: file.name }));
    const attach = (survey: Survey) => ({ ...survey, attached: [...survey.attached, ...added] });
    try {
      await send(attach(draft));
      remember(attach(draft));
      // Keep what was typed in the meantime. It becomes the next change.
      edit(attach);
      for (const { id } of added) files.onRemove(id);
      conclude(stored);
      fail(false);
    } catch {
      // Every edit and file is still in the form, so the next attempt can send them again.
      fail(true);
    } finally {
      wait(false);
    }
  }
  function discard() {
    conclude(dirty ? "Changes discarded" : "No changes to discard");
    edit(saved ?? blank);
    files.onReset();
    fail(false);
  }
  return {
    files,
    draft,
    change: (part: Partial<Survey>) => edit((survey) => ({ ...survey, ...part })),
    pending,
    // A new survey can always be submitted, so that the form can say what is missing.
    unchanged: !!saved && !dirty,
    status: pending ? "Saving…" : !dirty ? outcome : failed ? rejected : "Unsaved changes",
    save,
    discard,
  };
}

export function Example({ send = storeSurvey }: { send?: (survey: Survey) => Promise<void> }) {
  const { files, draft, change, pending, unchanged, status, save, discard } = useSurvey(send);
  const [reported, report] = useState<readonly Issue[]>([]);
  const [asking, ask] = useState(false);
  const summary = useRef<HTMLElement>(null);
  const issues = findIssues(draft, files.items);
  // After a failed attempt, the message beside a field follows every edit.
  const current = (field: Issue["field"]) =>
    reported.length ? issues.find((issue) => issue.field === field) : undefined;
  const period = current("Sampling period");
  function reset() {
    report([]);
    discard();
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || unchanged) return;
        report(issues);
        if (issues.length) requestAnimationFrame(() => summary.current?.focus());
        else void save();
      }}
      onReset={(e) => {
        e.preventDefault();
        if (!files.items.length) return reset();
        // Safari does not focus a clicked button, and focus returns to it when the dialog closes.
        e.currentTarget.querySelector<HTMLElement>("[type=reset]")?.focus();
        ask(true);
      }}
    >
      <Stack>
        <Stack gap="lg">
          {/* The list keeps its entries until the next attempt, so correcting one does not move the form. */}
          <ErrorSummary
            ref={summary}
            errors={reported.map((issue) =>
              current(issue.field) ? issue : { ...issue, message: issue.field + " fixed" },
            )}
          />
          <FormSection
            title="Survey details"
            order={2}
            description="Fields marked * are required. Use local dates for the monitoring station."
          >
            <TextInput
              required
              id="survey-title"
              label="Survey name"
              value={draft.title}
              onChange={(e) => change({ title: e.currentTarget.value })}
              error={current("Survey name")?.message}
            />
            <DateRange
              required
              label="Sampling period"
              id="survey"
              value={draft.dates}
              errorField={period?.id === "survey" ? "start" : "end"}
              onChange={(dates) => change({ dates })}
              error={period?.message}
            />
            <AsyncChoice
              name="station"
              label="Station"
              labels={{ search: "Find a station" }}
              load={stations}
              value={draft.station}
              onChange={(station) => change({ station })}
              getChoiceLabel={(value) => value}
            />
          </FormSection>
          <Stack>
            <UploadQueue
              id="notes"
              label="Field notes"
              error={current("Field notes")?.message}
              // The running save takes the files that are here now.
              disabled={pending}
              {...files}
            />
            <Attachments
              files={draft.attached}
              onRemove={(removed) => {
                document.getElementById("notes")?.focus();
                change({ attached: draft.attached.filter(({ id }) => id !== removed) });
              }}
            />
          </Stack>
        </Stack>
        <SaveBar
          labels={{ reset: "Discard changes" }}
          disabled={unchanged}
          pending={pending}
          status={status}
          statusTone={tones[status]}
        />
      </Stack>
      <ConfirmDialog
        title="Discard unsaved files?"
        confirmLabel="Discard"
        tone="danger"
        opened={asking}
        onOpenedChange={ask}
        onConfirm={reset}
      >
        Files added since the last save will be removed and their uploads stopped. Your other edits are lost too.
      </ConfirmDialog>
    </form>
  );
}
