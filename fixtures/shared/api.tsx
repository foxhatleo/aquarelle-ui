import {
  Fieldset,
  Input,
  InputLabel,
  InputWrapper,
  type InputWrapperProps,
  NativeSelect,
  Autocomplete,
  Checkbox,
  CheckboxGroup,
  Chip,
  ColorInput,
  MultiSelect,
  NumberInput,
  PasswordInput,
  Radio,
  type RootProps,
  ScrollRegion,
  SkipLink,
  StatusIndicator,
  Select,
  Switch,
  TagsInput,
  TextInput,
  type TextInputProps,
  Button,
  type ButtonProps,
  type AquarelleProviderProps,
  type ColorRole,
  type CompleteLabels,
  type Labels,
  EmptyState,
  type EmptyStateProps,
  Menu,
  MenuItem,
  RangeSlider,
  type RangeSliderProps,
  Table,
  TableTd,
  Tabs,
  TabsList,
  useDisclosure,
} from "@aquarelle-ui/react";
import {
  ChatMessage,
  Composer,
  Transcript,
  Chat,
  useChatSession,
  type ChatActions,
  type ChatAttachment,
  type ChatMessageProps,
  type ChatPart,
  type ChatProps,
  type FilePart,
  type StreamReason,
} from "@aquarelle-ui/react/chat";
import {
  CodeBlock,
  CodeTabs,
  DiffViewer,
  LogViewer,
  type CodeBlockProps,
  type CodeToken,
  type DiffViewerProps,
  type LogViewerProps,
} from "@aquarelle-ui/react/code";
import {
  CollectionToolbar,
  type CollectionToolbarProps,
  type Column,
  DataTable,
  type LatestQueryState,
  type TableResult,
} from "@aquarelle-ui/react/data";
import { Callout, Figure, ReadingProgress, TableOfContents } from "@aquarelle-ui/react/editorial";
import {
  ConfirmDialog,
  type ConfirmDialogProps,
  type NotificationHandle,
  NotificationQueue,
} from "@aquarelle-ui/react/feedback";
import {
  AsyncChoice,
  DateField,
  DateRange,
  ErrorSummary,
  SaveBar,
  UploadQueue,
  type ChoiceLabels,
  type DateFieldLabels,
  type DateFieldProps,
  type DateLabels,
  type SaveLabels,
  type SummaryLabels,
  type UploadItem,
  type UploadLabels,
  type UploadQueueProps,
} from "@aquarelle-ui/react/forms";
import { Disclosure, Reveal } from "@aquarelle-ui/react/motion";
import {
  AppearanceScript,
  appearanceScript,
  getDocumentProps,
  highlightCode,
  initialQuery,
  queryRows,
} from "@aquarelle-ui/react/ssr";
import { AppShell, type AppShellProps, CommandPalette, PageHeader, SplitView } from "@aquarelle-ui/react/workspace";
import { createRef } from "react";

const options: AquarelleProviderProps = {
  accent: "iris",
  radius: "sm",
  defaultAppearance: "system",
  locale: "fr",
  labels: {
    close: "Fermer",
    chat: { failed: (error) => `Échec : ${String(error)}`, approveTool: (name, approve) => `${approve} ${name}` },
  },
  colors: { light: { accent: "#214267" } },
  children: null,
};
const button: ButtonProps = { loading: true };
const ref = createRef<HTMLAnchorElement>();
export const link = (
  <Button component="a" href="/drafts" ref={ref} {...button}>
    Drafts
  </Button>
);
const range: RangeSliderProps = {
  defaultValue: [12, 58],
  pushOnOverlap: false,
  thumbProps: (index) => ({ "aria-label": index === 0 ? "Minimum" : "Maximum" }),
};
export const rangeInput = <RangeSlider {...range} ref={createRef<HTMLDivElement>()} />;
const queue = createRef<NotificationHandle>();
const list = createRef<HTMLOListElement>();
export const notices = (
  <NotificationQueue labels={{ empty: "All caught up" }} ref={list} handleRef={queue} data-testid="notes" />
);
export const notify = () => queue.current?.push({ id: "saved", message: "Saved", tone: "success" });
// @ts-expect-error The ref is the list. Notices are added through handleRef.
export const oldNotices = <NotificationQueue ref={queue} />;
const readings: Column<{ depth?: number }>[] = [
  {
    id: "depth",
    label: "Depth",
    value: (row) => row.depth,
    align: "end",
    nowrap: true,
    width: "8rem",
    rowHeader: false,
  },
  { id: "tide", label: "Tide", value: () => null, searchValue: () => "Low", compare: () => 0 },
];
const place: RootProps<never> = { className: "wide", style: { gridArea: "notes" }, id: "notes", "aria-label": "Notes" };
export const placed = (
  <>
    <EmptyState title="" order={2} {...place} ref={createRef<HTMLElement>()}>
      No readings yet.
    </EmptyState>
    <ScrollRegion label="Samples" {...place} ref={createRef<HTMLDivElement>()}>
      Depths
    </ScrollRegion>
    <SkipLink href="#notes" {...place} ref={createRef<HTMLAnchorElement>()}>
      Skip
    </SkipLink>
    <StatusIndicator tone="info" {...place}>
      Verified
    </StatusIndicator>
    <CommandPalette commands={[]} {...place} ref={createRef<HTMLDivElement>()} />
    <AppShell sidebar="Map" labels={{ navigation: "Areas" }} {...place} ref={createRef<HTMLDivElement>()}>
      <PageHeader title={<em>Readings</em>} {...place} ref={createRef<HTMLDivElement>()} />
      <SplitView label="List width" primary="Stations" {...place} ref={createRef<HTMLDivElement>()}>
        Depths
      </SplitView>
    </AppShell>
    <Reveal visible {...place} ref={createRef<HTMLDivElement>()}>
      Saved
    </Reveal>
    <Disclosure label="Record" effect="fade" {...place} ref={createRef<HTMLDivElement>()}>
      16 cm
    </Disclosure>
    <CollectionToolbar label="Filter" {...place} ref={createRef<HTMLDivElement>()} />
    <DataTable
      caption="Readings"
      columns={readings}
      rows={[{ depth: 4 }, {}]}
      getId={(row) => String(row.depth)}
      {...place}
      ref={createRef<HTMLDivElement>()}
    />
  </>
);
// @ts-expect-error Root attributes leave out events and native attributes such as title.
export const narrowRoot: RootProps = { title: "Notes" };
export const cleanForm = <SaveBar disabled />;
const emphasis = <em>Station N4</em>;
export const names = (
  <AppShell sidebar={(close) => <button onClick={close}>Close</button>}>
    <EmptyState title={emphasis} order={2}>
      No readings yet.
    </EmptyState>
    <ConfirmDialog tone="danger" title={emphasis} confirmLabel="Delete" onConfirm={() => {}}>
      Its readings go too.
    </ConfirmDialog>
    <ErrorSummary title={emphasis} errors={[]} />
    <SaveBar pending />
  </AppShell>
);
// @ts-expect-error Work in progress is pending.
export const oldSaveBar = <SaveBar busy />;
const sent = async () => {};
const hear = (items: readonly UploadItem[]) => items.length;
// A form library hands over an error that can be undefined.
const fieldState = { error: undefined, required: true, disabled: false, description: emphasis };
export const fieldStates = (
  <>
    <DateField label="Date" {...fieldState} />
    <DateRange label="Period" {...fieldState} />
    <AsyncChoice label="Station" load={async () => []} {...fieldState} />
    <AsyncChoice label="Station" load={async () => []} defaultChoices={[{ value: "NW", label: "North Jetty" }]} />
    <UploadQueue label="Photos" upload={sent} onItemsChange={hear} {...fieldState} />
  </>
);
export const placedFields = (
  <>
    <DateField label="Date" labels={{ calendar: "Calendrier" }} {...place} ref={createRef<HTMLDivElement>()} />
    <DateRange
      label="Period"
      labels={{ start: "Du", end: "Au", nextMonth: "Mois suivant" }}
      {...place}
      ref={createRef<HTMLDivElement>()}
    />
    <ErrorSummary errors={[]} {...place} ref={createRef<HTMLElement>()} />
    <SaveBar labels={{ save: "Enregistrer" }} {...place} ref={createRef<HTMLDivElement>()} />
  </>
);
// An application can keep the words of each form component in a file of its own.
const choiceLabels: ChoiceLabels = { search: "Chercher une station", selected: (name) => `Choix : ${name}` };
const dayLabels: DateFieldLabels = { calendar: "Calendrier", tooEarly: (date) => `À partir du ${date}` };
const dateLabels: DateLabels = { start: "Du", end: "Au" };
const uploadLabels: UploadLabels = { add: "Ajouter des fichiers", retryFile: (name, retry) => `${retry} ${name}` };
const summaryLabels: SummaryLabels = { title: "Vérifiez ces champs" };
const saveLabels: SaveLabels = { save: "Enregistrer" };
export const formLabels: Labels = {
  asyncChoice: choiceLabels,
  dateField: dayLabels,
  dateRange: dateLabels,
  uploadQueue: uploadLabels,
  errorSummary: summaryLabels,
  saveBar: saveLabels,
};
// @ts-expect-error The texts of a component are its labels.
export const oldLabels = <SaveBar saveLabel="Enregistrer" />;
// @ts-expect-error A heading level is an order, as on Title.
export const oldEmptyState: EmptyStateProps["headingLevel"] = 2;
// @ts-expect-error Words are labels, so that the provider can translate them.
export const oldCancel: ConfirmDialogProps["cancelLabel"] = "Keep";
// @ts-expect-error A dangerous action has a tone.
export const oldDialog: ConfirmDialogProps["destructive"] = true;
// @ts-expect-error The sidebar is a node or a function.
export const oldShell: AppShellProps["renderSidebar"] = null;
export const contracts = [
  options,
  Menu.Item === MenuItem,
  Table.Td === TableTd,
  Tabs.List === TabsList,
  useDisclosure,
] as const;

// @ts-expect-error Accent names are finite.
export const invalidAccent: AquarelleProviderProps["accent"] = "bright";
// @ts-expect-error Custom ramps must supply all ten steps.
export const invalidPalette: AquarelleProviderProps["accent"] = ["#112233"];
// @ts-expect-error Semantic roles are explicit.
export const invalidRole: ColorRole = "favorite";
// @ts-expect-error White follows the raised surface role.
export const invalidWhite: AquarelleProviderProps["extendTheme"] = { white: "#ffffff" };
// @ts-expect-error Black follows the text role.
export const invalidBlack: AquarelleProviderProps["extendTheme"] = { black: "#000000" };
// @ts-expect-error Native props retain their upstream types.
export const invalidButton: ButtonProps = { loading: 1 };

export const rtlDocument = getDocumentProps({ direction: "rtl" });
export const bootstrap = <AppearanceScript defaultAppearance="system" />;
export const bootstrapText: string = appearanceScript({ defaultAppearance: "dark" });
// @ts-expect-error One owner of the appearance.
export const invalidOwner: AquarelleProviderProps = { appearance: "dark", defaultAppearance: "dark", children: null };
// @ts-expect-error The document has the same single owner.
getDocumentProps({ appearance: "dark", defaultAppearance: "light" });

export const partial: Labels = { close: "Fermer", dataTable: { next: "Suivant" }, codeBlock: { copy: "Copier" } };
const codeBlock: CompleteLabels["codeBlock"] = {
  wrap: "Renvoi à la ligne",
  copy: "Copier",
  copySample: (sample, copy) => `${copy} ${sample}`,
  copied: "Copié",
  failed: "Copiez le code à la main.",
  directionWarning: "Contient des marques de direction.",
  region: "Exemple",
};
export const logLabels: Labels["logViewer"] = { copy: "Copier", range: (visible, total) => `${visible} / ${total}` };
export const log = <LogViewer lines={[]} labels={{ ...logLabels, wrap: "Renvoi à la ligne" }} />;
// @ts-expect-error The range is a label, so that the provider can translate it.
export const oldRange: LogViewerProps["formatRange"] = () => "";
// @ts-expect-error A complete translation has to name every string.
export const incomplete: CompleteLabels["codeBlock"] = { copy: "Copier" };
// @ts-expect-error A complete translation has to cover every component.
export const missing: CompleteLabels = { ...partial, codeBlock };
export const depths = queryRows([4], [], initialQuery, 10, { locale: "fr", matchAccents: true });
export const toolbar: CollectionToolbarProps = { label: "Filter stations", search: "", onSearchChange: () => {} };
export const speaker: ChatMessageProps["message"]["author"] = "assistant";
export const parts: ChatPart[] = [
  { type: "reasoning", text: "Both were measured at low tide." },
  { type: "file", name: "depths.csv", mediaType: "text/csv", href: "https://example.org/depths.csv" },
  { type: "tool", name: "Lookup", status: "success", input: { station: 4 }, output: [16] },
  { type: "data-chart", id: "depths", data: { points: 18 } },
];
export const question: ChatPart = {
  type: "tool",
  id: "4",
  name: "Delete station 4",
  status: "awaiting",
  approvalId: "delete-4",
};
// @ts-expect-error A choice needs an ID that names the operation for good.
export const nameless: ChatPart = { type: "tool", id: "4", name: "Delete station 4", status: "awaiting" };
// @ts-expect-error The application reports on an approved tool by its ID.
export const loose: ChatPart = { type: "tool", name: "Delete station 4", status: "awaiting", approvalId: "delete-4" };
export const denied: ChatPart = { type: "tool", name: "Delete station 4", status: "denied" };
export const attachment: ChatAttachment = { type: "file", id: "depths", name: "depths.csv" };
// @ts-expect-error The composer needs an ID to remove a file.
export const anonymous: ChatAttachment = { type: "file", name: "depths.csv" };
// @ts-expect-error Data of the application needs a name of its own.
export const unnamedData: ChatPart = { type: "chart", data: 1 };
// @ts-expect-error A file has to be named.
export const unnamedFile: FilePart = { type: "file", href: "#depths" };
export function textOf(part: ChatPart): string {
  switch (part.type) {
    case "text":
    case "reasoning":
      return part.text;
    case "code":
      return part.source;
    case "citation":
      return part.title;
    case "file":
    case "tool":
      return part.name;
    default: {
      const own: `data-${string}` = part.type;
      return own + JSON.stringify(part.data);
    }
  }
}
export function rowsOf(state: LatestQueryState<TableResult<string>>) {
  if (state.status === "failed") throw state.error;
  return state.status === "ready" ? state.data.rows : [];
}
// @ts-expect-error A props type carries the name of its component.
export type { MessageProps } from "@aquarelle-ui/react/chat";
// @ts-expect-error A props type carries the name of its component.
export type { ToolbarProps } from "@aquarelle-ui/react/data";
// @ts-expect-error A page of rows is a TableResult.
export type { Result } from "@aquarelle-ui/react/data";

const field = createRef<HTMLInputElement>();
export const fields = (
  <>
    <TextInput ref={field} label="Station" component="input" data-testid="station" />
    <PasswordInput ref={field} defaultVisible onVisibilityChange={(visible: boolean) => visible} />
    <Autocomplete ref={field} data={["North Jetty"]} onChange={(value: string) => value} />
    <TagsInput ref={field} onChange={(values: string[]) => values} />
    <ColorInput ref={field} defaultDropdownOpened withPickerDialog={false} />
    <Checkbox ref={field} label="Checked" onChange={(event) => event.currentTarget.checked} />
    <Chip ref={field}>Salt marsh</Chip>
    <Checkbox.Group>
      <Checkbox.Card>
        <Checkbox.Indicator />
      </Checkbox.Card>
    </Checkbox.Group>
    <Select data={[{ value: 4, label: "Depth 4" }]} onChange={(depth: number | null) => depth} />
    <MultiSelect data={["a", "b"] as const} onChange={(values: ("a" | "b")[]) => values} />
    <NumberInput<bigint> onChange={(value: bigint | string) => value} />
  </>
);
const wrapper: InputWrapperProps = { label: "Depth", description: "At the pole", error: "Too deep" };
export const customField = (
  <Fieldset legend="Site" ref={createRef<HTMLFieldSetElement>()}>
    <InputWrapper {...wrapper}>
      <Input component="button" ref={createRef<HTMLButtonElement>()} error />
    </InputWrapper>
    <InputLabel htmlFor="station">Station</InputLabel>
    <NativeSelect id="station" data={["North Jetty"]} onChange={(event) => event.currentTarget.value} />
  </Fieldset>
);
// Mantine's types cannot name an exported preset when a consumer emits declarations, so these stay local.
const Station = TextInput.withProps({ label: "Station" });
export const station = <Station ref={field} />;
const fieldTheme = [TextInput.extend({ defaultProps: { size: "lg" } }), Checkbox.Group === CheckboxGroup];
export const fieldThemeEntries = fieldTheme.length;
// React cannot put content in an input element, so none of these may compile.
// @ts-expect-error Text is a value, not a child.
export const textChild = <TextInput>North Jetty</TextInput>;
// @ts-expect-error Text is a value, not a child.
export const presetChild = <Station>North Jetty</Station>;
// @ts-expect-error Text is a value, not a child.
export const passwordChild = <PasswordInput>secret</PasswordInput>;
// @ts-expect-error Options belong in data.
export const autocompleteChild = <Autocomplete>North Jetty</Autocomplete>;
// @ts-expect-error Tags belong in value.
export const tagsChild = <TagsInput>North Jetty</TagsInput>;
// @ts-expect-error A color is a value, not a child.
export const colorChild = <ColorInput>aqua</ColorInput>;
// @ts-expect-error Options belong in data.
export const selectChild = <Select>North Jetty</Select>;
// @ts-expect-error Options belong in data.
export const multiSelectChild = <MultiSelect>North Jetty</MultiSelect>;
// @ts-expect-error A number is a value, not a child.
export const numberChild = <NumberInput>4</NumberInput>;
// @ts-expect-error The dialog is on or off. Its open state belongs to the reader.
export const colorDialog = <ColorInput withPickerDialog="open" />;
const html = { dangerouslySetInnerHTML: { __html: "" } };
// @ts-expect-error An input holds no markup.
export const textMarkup: TextInputProps["dangerouslySetInnerHTML"] = html.dangerouslySetInnerHTML;
// @ts-expect-error An input holds no markup.
export const checkboxMarkup = <Checkbox dangerouslySetInnerHTML={html.dangerouslySetInnerHTML} />;
// @ts-expect-error An input holds no markup.
export const radioMarkup = <Radio dangerouslySetInnerHTML={html.dangerouslySetInnerHTML} />;
// @ts-expect-error An input holds no markup.
export const switchMarkup = <Switch dangerouslySetInnerHTML={html.dangerouslySetInnerHTML} />;
// @ts-expect-error An input holds no markup.
export const chipMarkup = <Chip dangerouslySetInnerHTML={html.dangerouslySetInnerHTML} />;

const panel = createRef<HTMLDivElement>();
export const reading = (
  <>
    <Callout ref={panel} title="Before sampling" id="note" data-testid="note">
      Rinse the probe.
    </Callout>
    <Figure ref={createRef<HTMLElement>()} caption="Depth" className="wide">
      16 cm
    </Figure>
    <TableOfContents ref={createRef<HTMLElement>()} items={[]} style={{ insetBlockStart: 0 }} />
    <ReadingProgress ref={createRef<HTMLProgressElement>()} articleId="note" aria-describedby="note" />
    <CodeBlock ref={panel} source="" defaultWrap data-testid="code" />
    <DiffViewer ref={panel} source="" wrap onWrapChange={() => {}} data-testid="diff" />
    <LogViewer ref={panel} lines={[]} aria-label="Import" data-testid="log" />
    <CodeTabs ref={panel} label="Files" files={[{ filename: "a.csv", source: "", ref: panel, "data-testid": "a" }]} />
  </>
);
export const tokens: Promise<CodeToken[]> = highlightCode("const depth = 16;", "ts");
export const tones: CodeToken[] = [{ text: "read", tone: "function" }, { text: "Tide", tone: "type" }, { text: ";" }];
export const plainBlock: CodeBlockProps = { source: "", language: "TSX", highlight: false, tokens: tones };
// @ts-expect-error A log is not source code.
export const invalidLog: LogViewerProps = { lines: [], highlight: true };
// @ts-expect-error The diff decides the pieces and their colors.
export const invalidDiff: DiffViewerProps = { source: "", tokens: [] };
export const features = [
  Chat,
  CodeBlock,
  DataTable,
  TableOfContents,
  ConfirmDialog,
  DateField,
  DateRange,
  Disclosure,
  SplitView,
] as const;
// @ts-expect-error One owner per wrap setting.
export const invalidWrap: CodeBlockProps = { source: "", wrap: true, defaultWrap: false };
// @ts-expect-error A controlled session requires its actions.
export const invalidChat: ChatProps = { session: { messages: [], status: "idle" } };
// @ts-expect-error One owner for the files of a question.
export const twoOwners: ChatProps = { stream: async function* () {}, attachments: [], defaultAttachments: [] };
// @ts-expect-error One owner for a date.
export const twoDates: DateFieldProps = { label: "Date", value: "2027-03-13", defaultValue: "2027-03-14" };
// @ts-expect-error A single date is text, not a pair.
export const pairedDate: DateFieldProps = { label: "Date", value: { start: "", end: "" } };
export const heardDate: DateFieldProps = { label: "Date", onChange: (day) => day.slice(0, 4), min: "2027-03-01" };
// @ts-expect-error No second request owner in a controlled queue.
export const invalidQueue: UploadQueueProps = { items: [], upload: async () => {}, label: "Images" };
export const explainedQueue: UploadQueueProps = {
  label: "Images",
  upload: async () => {},
  concurrency: 5,
  describeError: (error, file) =>
    error instanceof RangeError ? { message: `${file.name} is over 10 MB.`, retryable: false } : undefined,
  labels: {
    fileStatus: (name, text) => `${text} (${name})`,
    filesChanged: (count, failed) => `${count - failed}/${count}`,
  },
};

export function Threads() {
  const { setMessages, ...actions } = useChatSession(async function* () {});
  const regenerate: NonNullable<ChatActions["onRegenerate"]> = actions.onRegenerate;
  // There is something to return to only after an edit without an answer.
  const restore: (() => void) | undefined = actions.onRestore;
  return (
    <>
      <button onClick={() => setMessages([{ id: "1", author: "user", parts: [] }])}>Yesterday</button>
      <button onClick={() => regenerate("2", { effort: "High" })}>Again</button>
      <button onClick={() => actions.onEdit("1", "Depth at noon?")}>Edit</button>
      <button disabled={!restore} onClick={restore}>
        Restore
      </button>
      <Chat {...actions} />
    </>
  );
}
export const reasons: StreamReason[] = ["send", "retry", "regenerate", "edit", "approval"];
// @ts-expect-error The chat has no such request.
export const strayReason: StreamReason = "resume";
export const external: ChatProps = {
  session: { messages: [], status: "idle" },
  onSend: (prompt, settings, attachments) => Boolean(prompt || settings?.effort || attachments?.length),
  onStop: () => {},
  onRetry: () => {},
  onEdit: (messageId, text) => [messageId.length, text.length],
  onRestore: undefined,
  onToolDecision: (approvalId: string, approved: boolean) => [approvalId.length, approved],
};
// @ts-expect-error The chat that owns its session goes on by itself.
export const strayDecision: ChatProps = { stream: async function* () {}, onToolDecision: () => {} };
// @ts-expect-error The chat that owns its session edits its own questions.
export const strayEdit: ChatProps = { stream: async function* () {}, onEdit: () => {} };
// @ts-expect-error The chat that owns its session replaces its own replies.
export const strayAction: ChatProps = { stream: async function* () {}, onRegenerate: () => {} };

export const placedChat = (
  <>
    <Chat {...external} {...place} ref={createRef<HTMLElement>()} />
    <Transcript messages={[]} {...place} ref={createRef<HTMLDivElement>()} />
    <Composer {...external} status="idle" {...place} ref={createRef<HTMLDivElement>()} />
    <ChatMessage message={{ id: "1", author: "user", parts: [] }} {...place} ref={createRef<HTMLElement>()} />
  </>
);
export const configured = (
  <Chat
    generateId={() => "message-" + Date.now()}
    onError={(error, { prompt }) => console.error(prompt, error)}
    labels={{ failed: (error) => (error instanceof Error ? error.message : "Reply failed") }}
    settings={{ model: "Local", effort: "High", citations: true }}
    controls={<button type="button">Options</button>}
    showAuthor
    renderMeta={(message) => message.settings?.model}
    attachments={[attachment]}
    onAttachmentsChange={(files: readonly ChatAttachment[]) => files.map(({ id }) => id)}
    onAttach={(files) => files.map((file: File) => file.name)}
    accept="image/*,.csv"
    stream={async function* ({ settings, attachments = [], approvals = [], reason, idempotencyKey }) {
      const again: boolean = reason === "retry" || reason === "regenerate";
      if (again) yield idempotencyKey.slice(0, 8);
      for (const { id, name, approved } of approvals)
        if (approved) yield { type: "tool", id, name, status: "success" } as const;
      yield String(settings?.effort) + attachments.length;
    }}
  />
);
