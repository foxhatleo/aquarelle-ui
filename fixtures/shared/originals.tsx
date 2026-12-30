"use client";
import { EmptyState, ScrollRegion, SkipLink, StatusIndicator } from "@aquarelle-ui/react";

import "@aquarelle-ui/react/features.css";

import * as chat from "@aquarelle-ui/react/chat";
import * as code from "@aquarelle-ui/react/code";
import * as data from "@aquarelle-ui/react/data";
import * as editorial from "@aquarelle-ui/react/editorial";
import * as feedback from "@aquarelle-ui/react/feedback";
import * as forms from "@aquarelle-ui/react/forms";
import * as motion from "@aquarelle-ui/react/motion";
import * as workspace from "@aquarelle-ui/react/workspace";
import { Fragment, useState, type ReactElement } from "react";

// Components start with a capital letter, unlike the hooks and values beside them.
type Component =
  | "EmptyState"
  | "ScrollRegion"
  | "SkipLink"
  | "StatusIndicator"
  | Extract<
      | keyof typeof chat
      | keyof typeof code
      | keyof typeof data
      | keyof typeof editorial
      | keyof typeof feedback
      | keyof typeof forms
      | keyof typeof motion
      | keyof typeof workspace,
      Capitalize<string>
    >;
const none = () => {};
const answer = { id: "answer", author: "assistant", parts: [{ type: "text", text: "Low water is at six." }] } as const;

const history = Array.from({ length: 20 }, (_, i) => ({ ...answer, id: String(i) }));
function Decision() {
  const [expanded, expand] = useState(false);
  return (
    <chat.Transcript
      messages={[...history, answer]}
      aria-label="Earlier answers"
      followPaused
      renderPart={(_, message) =>
        message === answer ? (
          <>
            <button type="button" onClick={() => expand(true)}>
              Preview readings
            </button>
            {expanded && <p>{answer.parts[0].text.repeat(100)}</p>}
          </>
        ) : undefined
      }
    />
  );
}

// A new component of a feature entry fails the type check until it is shown here.
const originals: Record<Component, ReactElement> = {
  EmptyState: (
    <EmptyState title="No readings" order={2}>
      Add the first one.
    </EmptyState>
  ),
  ScrollRegion: <ScrollRegion label="Depths">16 cm</ScrollRegion>,
  SkipLink: <SkipLink href="#record">Skip to the record</SkipLink>,
  StatusIndicator: <StatusIndicator tone="success">Verified</StatusIndicator>,
  Chat: <chat.Chat stream={async function* () {}} aria-label="Assistant" />,
  Transcript: <Decision />,
  ChatMessage: <chat.ChatMessage message={{ ...answer, id: "single" }} />,
  Composer: <chat.Composer status="idle" onSend={() => true} onStop={none} onRetry={none} aria-label="Question" />,
  CodeBlock: <code.CodeBlock filename="depth.ts" source="const depth = 16;" />,
  CodeTabs: <code.CodeTabs label="Files" files={[{ filename: "tide.ts", source: "export {};" }]} />,
  DiffViewer: <code.DiffViewer filename="depth.txt" source={"-61\n+16"} />,
  LogViewer: <code.LogViewer lines={["14 rows accepted"]} />,
  DataTable: (
    <data.DataTable
      caption="Samples"
      columns={[{ id: "name", label: "Station", value: (name: string) => name }]}
      rows={["Pier"]}
      getId={(name) => name}
      rowLabel={(name) => "Select " + name}
    />
  ),
  CollectionToolbar: <data.CollectionToolbar label="Find samples" />,
  Callout: <editorial.Callout title="Before sampling">Rinse the probe.</editorial.Callout>,
  Figure: <editorial.Figure caption="Depth at North Jetty">16 cm</editorial.Figure>,
  ReadingProgress: <editorial.ReadingProgress articleId="record" />,
  TableOfContents: <editorial.TableOfContents items={[{ id: "record", label: "Record" }]} />,
  ConfirmDialog: (
    <feedback.ConfirmDialog
      title="Archive?"
      confirmLabel="Archive"
      onConfirm={none}
      renderTrigger={(props) => <button {...props}>Archive record</button>}
    >
      It becomes read-only.
    </feedback.ConfirmDialog>
  ),
  NotificationQueue: (
    <feedback.NotificationQueue defaultItems={[{ id: "saved", message: "Note saved", tone: "success" }]} />
  ),
  AsyncChoice: <forms.AsyncChoice label="Station" load={async () => [{ value: "n", label: "North" }]} />,
  DateField: <forms.DateField label="Date" defaultValue="2027-03-01" />,
  DateRange: <forms.DateRange label="Period" defaultValue={{ start: "2027-03-01", end: "2027-03-02" }} />,
  ErrorSummary: <forms.ErrorSummary errors={[{ id: "record", message: "Enter a depth." }]} />,
  FormSection: (
    <forms.FormSection title="Survey details">
      <input aria-label="Surveyor" />
    </forms.FormSection>
  ),
  SaveBar: <forms.SaveBar status="Unsaved changes" />,
  UploadQueue: <forms.UploadQueue label="Photos" upload={async () => {}} />,
  Disclosure: <motion.Disclosure label="Station record">16 cm at 06:00</motion.Disclosure>,
  Reveal: <motion.Reveal visible>Report saved</motion.Reveal>,
  AppShell: <workspace.AppShell sidebar={<a href="#record">Record</a>}>Readings</workspace.AppShell>,
  CommandPalette: (
    <workspace.CommandPalette
      defaultQuery="estuary"
      filter={false}
      pending={false}
      commands={[{ id: "archive", label: "Archive", run: () => performance.mark("archived") }]}
    />
  ),
  PageHeader: <workspace.PageHeader title="Readings" />,
  SplitView: (
    <workspace.SplitView label="List width" primary="Stations">
      Details
    </workspace.SplitView>
  ),
};

/** Show every component of this package once. */
export function Originals() {
  return (
    <article id="record">
      {Object.entries(originals).map(([name, element]) => (
        <Fragment key={name}>{element}</Fragment>
      ))}
    </article>
  );
}
