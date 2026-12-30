import type { ReactNode } from "react";

import "../src/workspace/styles.css";
import { Chat, ChatMessage, Composer, Transcript, type ChatPart, type Message } from "../src/chat/index.js";
import { CodeBlock, CodeTabs, DiffViewer, LogViewer } from "../src/code/index.js";
import { CollectionToolbar, DataTable, type TableQuery } from "../src/data/index.js";
import { Callout, Figure, ReadingProgress, TableOfContents } from "../src/editorial/index.js";
import { ConfirmDialog, NotificationQueue } from "../src/feedback/index.js";
import {
  AsyncChoice,
  DateField,
  DateRange,
  ErrorSummary,
  FormSection,
  SaveBar,
  UploadQueue,
  type Choice,
  type UploadStatus,
} from "../src/forms/index.js";
import { ColorInput, EmptyState, ScrollRegion, SkipLink, StatusIndicator } from "../src/index.js";
import { Disclosure, Reveal } from "../src/motion/index.js";
import { tones } from "../src/theme/tones.js";
import { AppShell, CommandPalette, PageHeader, SplitView } from "../src/workspace/index.js";
import { circled, circledLabels as labels } from "./circled.js";

interface State {
  show: ReactNode;
  /** The labels of the provider that have to be there. */
  expected: string[];
  /** The name of a button to press first. */
  press?: string;
}
const state = (show: ReactNode, ...expected: string[]): State => ({ show, expected });
const pressed = (press: string, next: State): State => ({ ...next, press });
const quiet = () => {};
/** Words of the application. */
const pier = circled("Pier");

const { all, clear, count, empty, hidden, loading, next, noMatches, page, position, previous, ...table } =
  labels.dataTable;
const rows = ["1", "2", "3"];
const stations = (props: { rows?: string[]; defaultQuery?: TableQuery; pending?: boolean }) => (
  <DataTable
    caption={circled("Stations")}
    columns={[{ id: "name", label: pier, value: (row: string) => row, sortable: true }]}
    rows={rows}
    getId={(row) => row}
    rowLabel={(row) => circled("Choose ") + row}
    pageSize={2}
    defaultSelection={["1", "3"]}
    {...props}
  />
);

const {
  colorInput: color,
  asyncChoice: choice,
  uploadQueue: upload,
  dateField,
  dateRange,
  codeBlock: code,
  logViewer: log,
  chat,
} = labels;
const found = rows.map((value) => ({ value, label: value }));
const search = (load: () => Promise<readonly Choice[]>, value: string | null = null, name?: string) => (
  <AsyncChoice label={pier} load={load} limit={2} value={value} getChoiceLabel={() => name} />
);
const statuses: UploadStatus[] = ["queued", "uploading", "complete", "failed", "cancelled"];
const files = statuses.map((status, i) => ({ id: status, file: new File(["1"], i + ".0"), status, progress: 0 }));

const say = (author: Message["author"], ...parts: ChatPart[]): Message => ({ id: author, author, parts });
const question = say("user", { type: "text", text: pier });
const waiting: ChatPart = { type: "tool", id: "a", approvalId: "a", name: pier, status: "awaiting" };
const outcomes = ["pending", "success", "failed", "stopped", "denied"] as const;
const reply: Message = {
  ...say(
    "assistant",
    { type: "reasoning", text: pier },
    { type: "code", source: "16" },
    // The host of an address is shown, so this one has no letters.
    { type: "citation", title: pier, href: "https://127.0.0.1/1" },
    { type: "file", name: pier, href: "https://127.0.0.1/2" },
    ...outcomes.map((status): ChatPart => ({ type: "tool", name: pier, status })),
  ),
  interrupted: true,
};
const actions = { onSend: () => true, onStop: quiet, onRetry: quiet };
const every = { onRetry: quiet, onRestore: quiet, onEdit: quiet, onRegenerate: quiet, onToolDecision: quiet };

const confirm = (onConfirm: () => Promise<void>) => (
  <ConfirmDialog defaultOpened title={pier} confirmLabel={pier} onConfirm={onConfirm} onError={quiet}>
    {pier}
  </ConfirmDialog>
);

/**
 * Every component of this package in the states that show its labels. Add a new component here. Some states are left
 * out, because one press does not reach them. These are a confirmation that takes longer than five seconds (`slow`,
 * `hide` and `resume`), a clipboard that refuses (`codeBlock.failed` and `chat.copyFailed`), changes of an upload queue
 * (`fileStatus` and `filesChanged`), a day that has to be typed (`noSuchDay`) or chosen first (`chooseEnd`), the empty
 * field and the news of the color dialog (`colorInput.none` and `colorInput.changed`), the way back to the end of a
 * transcript (`chat.latest` and `chat.newContent`), and
 * an edit that waits for the host (`chat.busy`).
 */
export const screens: Record<string, State[]> = {
  DataTable: [
    state(stations({}), table.search, count(3), page, position(1, 2), previous, next),
    state(stations({}), clear, all(3), table.selected(2), hidden(1)),
    state(stations({ rows: [] }), empty),
    state(stations({ defaultQuery: { search: "9", page: 1, sort: null } }), noMatches("9"), table.resetSearch),
    state(stations({ pending: true }), loading),
  ],
  CollectionToolbar: [state(<CollectionToolbar label={pier} />)],
  EmptyState: [
    state(
      <EmptyState title={pier} order={2}>
        {pier}
      </EmptyState>,
    ),
  ],
  ScrollRegion: [state(<ScrollRegion label={pier}>16</ScrollRegion>)],
  SkipLink: [state(<SkipLink href="#a">{pier}</SkipLink>)],
  StatusIndicator: tones.map((tone) => state(<StatusIndicator tone={tone}>{pier}</StatusIndicator>)),
  // The words of Mantine's own components are not here, but the dialog of this one is ours.
  ColorInput: [
    pressed(
      color.open,
      state(
        <ColorInput
          label={pier}
          format="rgba"
          defaultValue="rgba(34, 85, 136, 1)"
          swatches={["#225588"]}
          defaultDropdownOpened
        />,
        labels.hue,
        labels.alpha,
        color.position(75, 53),
        ...Object.entries(color).flatMap(([key, word]) =>
          typeof word === "string" && !["open", "none"].includes(key) ? [word] : [],
        ),
      ),
    ),
  ],
  DateField: [
    state(<DateField label={pier} />, dateField.calendar, dateField.empty),
    state(<DateField label={pier} defaultValue="2027-03-13" min="2027-04-01" />, dateField.tooEarly("April 1, 2027")),
    state(<DateField label={pier} defaultValue="2027-05-13" max="2027-04-01" />, dateField.tooLate("April 1, 2027")),
    pressed(dateField.calendar, state(<DateField label={pier} />, dateField.previousMonth, dateField.nextMonth)),
  ],
  DateRange: [
    state(<DateRange label={pier} required />, dateRange.start, dateRange.end, dateRange.empty),
    pressed(dateField.calendar, state(<DateRange label={pier} />, dateRange.chooseStart)),
  ],
  AsyncChoice: [
    state(
      search(() => new Promise(() => {})),
      choice.search,
      choice.loading,
    ),
    state(
      search(() => Promise.reject(new Error("Offline"))),
      choice.failure,
      choice.retry,
    ),
    state(
      search(async () => found, "9", pier),
      choice.selected(pier),
      choice.count(2, 3),
    ),
    state(
      search(async () => found, "9"),
      choice.unavailable,
      choice.more,
      choice.clear,
    ),
    state(
      search(async () => []),
      choice.noMatches,
    ),
    state(<AsyncChoice label={pier} load={async () => found} required />, choice.required),
  ],
  UploadQueue: [
    state(
      <UploadQueue
        label={pier}
        items={files}
        onAdd={quiet}
        onCancel={quiet}
        onRetry={quiet}
        onRemove={quiet}
        onReset={quiet}
      />,
      upload.add,
      upload.drop,
      upload.reset,
      ...statuses.map((status) => upload[status]),
      upload.cancelFile("0.0", upload.cancel),
      upload.retryFile("3.0", upload.retry),
      upload.removeFile("2.0", upload.remove),
    ),
  ],
  FormSection: [
    state(
      <FormSection title={pier} description={pier} order={2}>
        16
      </FormSection>,
    ),
  ],
  ErrorSummary: [state(<ErrorSummary errors={[{ id: "a", message: pier }]} />, labels.errorSummary.title)],
  SaveBar: [
    state(<SaveBar status={pier} statusTone="info" />, labels.saveBar.save, labels.saveBar.reset),
    state(<SaveBar pending />, labels.saveBar.save, labels.saveBar.reset),
  ],
  NotificationQueue: [
    state(
      <NotificationQueue defaultItems={tones.map((tone) => ({ id: tone, message: pier, tone }))} />,
      labels.notificationQueue.label,
      labels.notificationQueue.dismiss(pier),
      ...Object.values(labels.notificationQueue.tones),
    ),
    pressed(
      labels.notificationQueue.dismiss(pier),
      state(
        <NotificationQueue defaultItems={[{ id: "a", message: pier, tone: "info" }]} />,
        labels.notificationQueue.empty,
      ),
    ),
  ],
  ConfirmDialog: [
    state(
      confirm(async () => {}),
      labels.confirmDialog.cancel,
      labels.close,
    ),
    pressed(
      pier,
      state(
        confirm(() => new Promise(() => {})),
        labels.confirmDialog.pending,
      ),
    ),
    pressed(
      pier,
      state(
        confirm(() => Promise.reject(new Error("Offline"))),
        labels.confirmDialog.error,
      ),
    ),
    // The application has not closed this one yet.
    pressed(
      pier,
      state(
        <ConfirmDialog opened title={pier} confirmLabel={pier} onConfirm={quiet}>
          {pier}
        </ConfirmDialog>,
        labels.confirmDialog.complete,
      ),
    ),
  ],
  Callout: tones.map((tone) =>
    state(
      <Callout title={pier} tone={tone}>
        {pier}
      </Callout>,
    ),
  ),
  Figure: [
    state(
      <Figure caption={pier} credit={pier}>
        16
      </Figure>,
    ),
  ],
  TableOfContents: [state(<TableOfContents items={[{ id: "a", label: pier }]} />, labels.tableOfContents.label)],
  ReadingProgress: [state(<ReadingProgress articleId="a" value={40} />, labels.readingProgress.label)],
  CodeBlock: [
    state(
      <CodeBlock source={"16\u202e"} />,
      code.wrap,
      code.copy,
      code.copied,
      code.region,
      code.directionWarning,
      code.copySample(code.region, code.copy),
    ),
  ],
  CodeTabs: [
    state(
      <CodeTabs label={pier} files={[{ filename: "1.0", source: "16" }]} />,
      code.wrap,
      code.copySample("1.0", code.copy),
    ),
  ],
  DiffViewer: [
    state(<DiffViewer source={"-61\n+16"} lineNumbers />, code.wrap, code.copySample(code.region, code.copy)),
  ],
  LogViewer: [
    state(<LogViewer lines={rows} />, code.wrap, log.copy, log.region),
    state(<LogViewer lines={rows} limit={2} />, log.copyVisible, log.range(2, 3)),
  ],
  Chat: [
    state(
      <Chat stream={async function* () {}} />,
      chat.empty,
      chat.prompt,
      chat.placeholder,
      chat.send,
      chat.transcript,
    ),
    state(<Chat session={{ status: "streaming", messages: [question] }} {...actions} />, chat.streaming, chat.stop),
  ],
  Transcript: [
    state(<Transcript messages={[]} />, chat.transcript, chat.empty),
    state(<Transcript messages={[question]} status="sending" />, chat.sending),
    state(
      <Transcript messages={[question, reply]} status="complete" showAuthor {...every} />,
      chat.edit,
      chat.copy,
      chat.copied,
      chat.regenerate,
      chat.interrupted,
    ),
    state(<Transcript messages={[question]} status="stopped" {...every} />, chat.stopped, chat.retry, chat.restore),
    state(<Transcript messages={[question]} status="failed" {...every} />, chat.failed as string),
    state(
      <Transcript messages={[question, say("assistant", waiting)]} status="awaiting" {...every} />,
      chat.tools.awaiting,
      chat.approve,
      chat.deny,
      chat.approveTool(pier, chat.approve),
      chat.denyTool(pier, chat.deny),
    ),
    pressed(
      chat.approveTool(pier, chat.approve),
      state(
        <Transcript messages={[question, say("assistant", waiting)]} status="awaiting" {...every} />,
        chat.approved,
      ),
    ),
    pressed(
      chat.edit,
      state(
        <Transcript messages={[question, reply]} status="complete" {...every} />,
        chat.editReplaces,
        chat.cancel,
        chat.send,
      ),
    ),
  ],
  ChatMessage: [
    state(<ChatMessage message={{ ...question, interrupted: true }} showAuthor />, chat.user, chat.unanswered),
    state(
      <ChatMessage message={reply} showAuthor />,
      chat.assistant,
      chat.reasoning,
      chat.interrupted,
      chat.newTab,
      code.copy,
      ...outcomes.map((status) => chat.tools[status]),
    ),
  ],
  Composer: [
    state(
      <Composer
        {...actions}
        status="idle"
        suggestions={[pier]}
        defaultAttachments={[{ type: "file", id: "a", name: pier }]}
      />,
      chat.prompt,
      chat.placeholder,
      chat.send,
      chat.attachments,
      chat.removeFile(pier),
    ),
    pressed(
      chat.send,
      state(
        <Composer
          onSend={() => new Promise(() => {})}
          onStop={quiet}
          onRetry={quiet}
          status="idle"
          defaultDraft={pier}
        />,
        chat.submitting,
        chat.stop,
      ),
    ),
    state(<Composer {...actions} status="awaiting" />, chat.awaiting),
    state(<Composer {...actions} status="complete" />, chat.complete),
  ],
  CommandPalette: [
    state(
      <CommandPalette shortcut defaultOpened commands={[{ id: "a", label: pier, run: quiet }]} />,
      labels.commandPalette.title,
      labels.commandPalette.search,
      labels.close,
    ),
    state(<CommandPalette defaultOpened pending commands={[]} />, labels.commandPalette.loading),
    state(<CommandPalette defaultOpened defaultQuery="9" commands={[]} />, labels.commandPalette.noMatches),
  ],
  AppShell: [state(<AppShell sidebar={pier}>{pier}</AppShell>, labels.appShell.navigation, labels.appShell.skip)],
  PageHeader: [state(<PageHeader title={pier} description={pier} />)],
  SplitView: [
    state(
      <SplitView label={pier} primary={pier} defaultSize={40}>
        {pier}
      </SplitView>,
      labels.splitView.value(40),
    ),
  ],
  Reveal: [state(<Reveal visible>{pier}</Reveal>)],
  Disclosure: [
    state(
      <Disclosure label={pier} defaultExpanded>
        {pier}
      </Disclosure>,
    ),
  ],
};
