import { createRef, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/chat/styles.css";
import "../src/code/styles.css";
import "../src/data/styles.css";
import "../src/editorial/styles.css";
import "../src/feedback/styles.css";
import "../src/motion/styles.css";
import "../src/workspace/styles.css";
import { Chat, ChatMessage, Composer, Transcript } from "../src/chat/index.js";
import { CodeBlock, CodeTabs, DiffViewer, LogViewer } from "../src/code/index.js";
import { CollectionToolbar, DataTable } from "../src/data/index.js";
import { Callout, Figure, ReadingProgress, TableOfContents } from "../src/editorial/index.js";
import {
  ConfirmDialog,
  NotificationQueue,
  type Notice,
  type NotificationHandle,
  type NotificationQueueProps,
} from "../src/feedback/index.js";
import {
  AsyncChoice,
  DateField,
  DateRange,
  ErrorSummary,
  FormSection,
  SaveBar,
  UploadQueue,
} from "../src/forms/index.js";
import { EmptyState, ScrollRegion, SkipLink, StatusIndicator } from "../src/index.js";
import { Disclosure, Reveal } from "../src/motion/index.js";
import type { RootProps } from "../src/state/root.js";
import { AppShell, CommandPalette, PageHeader, SplitView } from "../src/workspace/index.js";
import { originals } from "./originals.js";
import { render, serve } from "./render.js";

interface Contract {
  /** Receives class, style, id, ref and data attributes. */
  root: string;
  /** Receives ARIA attributes. The root by default. Null where nothing on the page can carry a name. */
  named?: string | null;
  /** Receives the ID. The root by default. A field keeps it on the control that labels and error links lead to. */
  id?: string;
  /** Has no name until the caller gives one. */
  unnamed?: true;
  show: (props: RootProps<never>) => ReactNode;
}
const notes: Notice[] = [{ id: "a", message: "Note saved", tone: "success" }];
// Every component of this package accepts root attributes. Start each entry with the name of its component, and add what
// is special about the state. docs/ARCHITECTURE.md describes the same table.
const contracts: Record<string, Contract> = {
  DataTable: {
    root: "div.aq-collection",
    named: "table",
    show: (props) => (
      <DataTable
        caption="Samples"
        columns={[{ id: "name", label: "Station", value: (name: string) => name }]}
        rows={["Pier"]}
        getId={(name) => name}
        rowLabel={(name) => "Select " + name}
        {...props}
      />
    ),
  },
  CollectionToolbar: {
    root: "div.aq-toolbar",
    unnamed: true,
    show: (props) => <CollectionToolbar label="Find stations" {...props} />,
  },
  EmptyState: {
    root: "section.aq-empty",
    show: (props) => (
      <EmptyState title="No readings" order={2} {...props}>
        Add the first one.
      </EmptyState>
    ),
  },
  "ScrollRegion with more to show": {
    root: "div.aq-scroll-region[role=region]",
    show: (props) => (
      <ScrollRegion label="Samples" {...props}>
        <div style={{ width: 3000 }}>Wide</div>
      </ScrollRegion>
    ),
  },
  "ScrollRegion that fits": {
    root: "div.aq-scroll-region:not([role])",
    named: null,
    show: (props) => (
      <ScrollRegion label="Samples" {...props}>
        Short
      </ScrollRegion>
    ),
  },
  SkipLink: {
    root: "a.aq-skip-link",
    show: (props) => (
      <SkipLink href="#hint" {...props}>
        Skip
      </SkipLink>
    ),
  },
  StatusIndicator: {
    root: "span.aq-status[data-tone=success]",
    unnamed: true,
    show: (props) => (
      <StatusIndicator tone="success" {...props}>
        Verified
      </StatusIndicator>
    ),
  },
  DateRange: {
    root: "div.aq-dates[role=group]",
    id: "input[role=spinbutton]",
    show: (props) => <DateRange label="Period" defaultValue={{ start: "2027-03-01", end: "2027-03-02" }} {...props} />,
  },
  DateField: {
    root: "div.aq-dates[role=group]",
    id: "input[role=spinbutton]",
    show: (props) => <DateField label="Date" defaultValue="2027-03-01" {...props} />,
  },
  AsyncChoice: {
    root: "div.aq-options[role=group]",
    id: "input[type=search]",
    show: (props) => <AsyncChoice label="Station" load={async () => [{ value: "n", label: "North" }]} {...props} />,
  },
  UploadQueue: {
    root: "div.aq-uploads",
    named: "input[type=file]",
    id: "input[type=file]",
    show: (props) => <UploadQueue label="Photos" upload={async () => {}} {...props} />,
  },
  FormSection: {
    root: "fieldset.aq-fields",
    show: (props) => (
      <FormSection title="Survey details" {...props}>
        <input aria-label="Name" />
      </FormSection>
    ),
  },
  ErrorSummary: {
    root: "section.aq-errors",
    show: (props) => <ErrorSummary errors={[{ id: "name", message: "Enter a name." }]} {...props} />,
  },
  SaveBar: { root: "div.aq-save", unnamed: true, show: (props) => <SaveBar status="Unsaved changes" {...props} /> },
  NotificationQueue: {
    root: "ol.aq-notices",
    show: (props) => <NotificationQueue defaultItems={notes} {...props} />,
  },
  "NotificationQueue at a corner": {
    root: "ol.aq-notices[data-placement=top-end]",
    show: (props) => <NotificationQueue placement="top-end" defaultItems={notes} {...props} />,
  },
  ConfirmDialog: {
    root: ".mantine-Modal-root",
    named: "section[role=dialog]",
    show: (props) => (
      <ConfirmDialog defaultOpened title="Archive?" confirmLabel="Archive" onConfirm={() => {}} {...props}>
        It becomes read-only.
      </ConfirmDialog>
    ),
  },
  Callout: {
    root: "div.aq-callout",
    unnamed: true,
    show: (props) => (
      <Callout title="Before sampling" {...props}>
        Rinse the probe.
      </Callout>
    ),
  },
  Figure: {
    root: "figure.aq-figure",
    show: (props) => (
      <Figure caption="Depth at North Jetty" {...props}>
        16 cm
      </Figure>
    ),
  },
  TableOfContents: {
    root: "nav.aq-contents",
    show: (props) => <TableOfContents items={[{ id: "notes", label: "Notes" }]} {...props} />,
  },
  ReadingProgress: {
    root: "progress.aq-reading",
    show: (props) => <ReadingProgress articleId="report" {...props} />,
  },
  CodeBlock: {
    root: "div.aq-snippet",
    unnamed: true,
    show: (props) => <CodeBlock filename="depth.ts" source="const depth = 16;" {...props} />,
  },
  DiffViewer: {
    root: "div.aq-snippet",
    unnamed: true,
    show: (props) => <DiffViewer filename="depth.txt" source={"-61\n+16"} {...props} />,
  },
  LogViewer: {
    root: "div.aq-snippet",
    unnamed: true,
    show: (props) => <LogViewer lines={["14 rows accepted"]} {...props} />,
  },
  CodeTabs: {
    root: "div.aq-code-tabs",
    named: "[role=tablist]",
    show: (props) => <CodeTabs label="Files" files={[{ filename: "depth.ts", source: "16" }]} {...props} />,
  },
  "A file in CodeTabs": {
    root: "div.aq-snippet",
    unnamed: true,
    show: (props) => <CodeTabs label="Files" files={[{ filename: "depth.ts", source: "16", ...props }]} />,
  },
  Chat: { root: "section.aq-chat", unnamed: true, show: (props) => <Chat stream={async function* () {}} {...props} /> },
  Transcript: {
    root: "div.aq-history",
    named: "section.aq-transcript",
    show: (props) => <Transcript messages={[]} {...props} />,
  },
  ChatMessage: {
    root: "article.aq-turn",
    show: (props) => (
      <ChatMessage message={{ id: "a", author: "user", parts: [{ type: "text", text: "Which one?" }] }} {...props} />
    ),
  },
  Composer: {
    root: "div.aq-compose",
    unnamed: true,
    show: (props) => <Composer status="idle" onSend={() => true} onStop={() => {}} onRetry={() => {}} {...props} />,
  },
  CommandPalette: {
    root: ".mantine-Modal-root",
    named: "section[role=dialog]",
    show: (props) => (
      <CommandPalette defaultOpened commands={[{ id: "a", label: "Archive", run: () => {} }]} {...props} />
    ),
  },
  AppShell: {
    root: "div.aq-shell",
    unnamed: true,
    show: (props) => (
      <AppShell sidebar={<a href="#map">Map</a>} {...props}>
        Readings
      </AppShell>
    ),
  },
  PageHeader: {
    root: "div.aq-page-head",
    unnamed: true,
    show: (props) => <PageHeader title="Readings" {...props} />,
  },
  SplitView: {
    root: "div.aq-split",
    unnamed: true,
    show: (props) => (
      <SplitView label="List width" primary="Stations" {...props}>
        Readings
      </SplitView>
    ),
  },
  Reveal: {
    root: "div.aq-reveal",
    unnamed: true,
    show: (props) => (
      <Reveal visible {...props}>
        Report saved
      </Reveal>
    ),
  },
  Disclosure: {
    root: "div.aq-disclosure",
    unnamed: true,
    show: (props) => (
      <Disclosure label="Station record" {...props}>
        16 cm at 06:00
      </Disclosure>
    ),
  },
};

test("every component of this package has a contract", () => {
  const names = new Set(Object.keys(contracts).map((entry) => entry.split(" ")[0]));
  expect(originals.filter((name) => !names.has(name))).toEqual([]);
});

test.each(Object.entries(contracts))(
  "%s places the attributes it is given",
  async (_, { root, named = root, id = root, show }) => {
    const ref = createRef<never>();
    const attributes = {
      "data-testid": "placed",
      id: "placed",
      className: "mine",
      style: { scrollMarginTop: "7px" },
      "aria-label": "Given name",
      "aria-describedby": "hint",
      ref,
    };
    await render(
      <main>
        <p id="hint">A hint</p>
        {show(attributes)}
      </main>,
    );
    await vi.waitFor(() => expect(document.querySelector(root)).not.toBeNull());
    const element = document.querySelector<HTMLElement>(root)!;
    expect(element).toHaveClass("mine");
    expect(element).toHaveStyle("scroll-margin-top: 7px");
    expect(Array.from(document.querySelectorAll("[data-testid=placed]"))).toEqual([element]);
    expect(Array.from(document.querySelectorAll("#placed"))).toEqual([document.querySelector(id)]);
    expect(ref.current).toBe(element);
    const target = named === null ? null : document.querySelector(named)!;
    expect(Array.from(document.querySelectorAll("[aria-label='Given name']"))).toEqual(target ? [target] : []);
    expect(target ?? element).toHaveAccessibleDescription("A hint");
    if (target) expect(target).toHaveAccessibleName("Given name");
    expect(await commands.audit()).toEqual([]);
  },
);

test.each(Object.entries(contracts))("%s keeps its own name without one", async (_, contract) => {
  const { root, named = root, unnamed = named === null, show } = contract;
  await render(<main>{show({ "aria-label": undefined })}</main>);
  await vi.waitFor(() => expect(document.querySelector(named ?? root)).not.toBeNull());
  if (!unnamed) expect(document.querySelector(named!)).not.toHaveAccessibleName("");
  expect(await commands.audit()).toEqual([]);
});

test.each(Object.entries(contracts))("%s keeps its defaults when a value is undefined", async (_, contract) => {
  const { root, named, show } = contract;
  // A wrapper that passes on its own optional props does this.
  const unset = {
    "aria-live": undefined,
    "aria-relevant": undefined,
    "aria-describedby": undefined,
    "aria-labelledby": undefined,
  };
  const read = async (props: RootProps<never>) => {
    const { unmount } = await render(<main>{show(props)}</main>);
    await vi.waitFor(() => expect(document.querySelector(named ?? root)).not.toBeNull());
    const { attributes } = document.querySelector(named ?? root)!;
    const found = Array.from(attributes, ({ name }) => name).filter((name) => /^(role|aria-)/.test(name));
    await unmount();
    return found.toSorted();
  };
  expect(await read(unset)).toEqual(await read({}));
});

// The packed consumer checks this too, but a production build does not report attributes that differ.
test.each(Object.entries(contracts))("%s takes over its server markup without a mismatch", async (_, { show }) => {
  const { hydrate } = await serve(<main>{show({ id: "placed", className: "mine" })}</main>);
  const errors = await hydrate();
  expect(errors()).toEqual([]);
});

test("a notification queue shares its element and its handle separately", async () => {
  const element = createRef<HTMLOListElement>();
  const handle = createRef<NotificationHandle>();
  const props: NotificationQueueProps = { ref: element, handleRef: handle };
  await render(<NotificationQueue {...props} />);
  handle.current!.push(notes[0]!);
  await expect.element(page.getByText("Note saved")).toBeVisible();
  expect(element.current).toBe(document.querySelector("ol"));
});

test("a data table keeps its focus handling and its busy state beside given attributes", async () => {
  const ref = createRef<HTMLDivElement>();
  const table = (pending: boolean) => (
    <DataTable
      ref={ref}
      caption="Samples"
      columns={[{ id: "name", label: "Station", value: (name: string) => name }]}
      rows={["Pier"]}
      getId={(name) => name}
      rowLabel={(name) => "Select " + name}
      defaultSelection={["Pier"]}
      renderBulk={(_ids, clear) => <button onClick={clear}>Archive</button>}
      aria-busy={false}
      pending={pending}
    />
  );
  const { rerender } = await render(table(false));
  expect(ref.current).toBe(document.querySelector(".aq-collection"));
  const archive = page.getByRole("button", { name: "Archive" });
  (archive.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("searchbox")).toHaveFocus();
  await rerender(table(true));
  await expect.element(page.getByRole("table", { name: "Samples" })).toHaveAttribute("aria-busy", "true");
});

test("the wrapper of a closed dialog is already on the page", async () => {
  const wrapper = createRef<HTMLDivElement>();
  await render(<CommandPalette commands={[]} ref={wrapper} id="commands" />);
  await vi.waitFor(() => expect(wrapper.current).toBe(document.querySelector("#commands")));
  expect(wrapper.current).not.toBeNull();
});

test("layout and motion keep what they set themselves beside given attributes", async () => {
  await page.viewport(1000, 800);
  const own = { "aria-hidden": false, "data-visible": "yes" } as const;
  await render(
    <>
      <SplitView
        label="List width"
        defaultSize={30}
        primary="Stations"
        style={{ gridTemplateColumns: "1fr", margin: 4 }}
      >
        Readings
      </SplitView>
      <Reveal visible={false} {...own}>
        Report saved
      </Reveal>
    </>,
  );
  const split = document.querySelector<HTMLElement>(".aq-split")!;
  expect(split.style.gridTemplateColumns).toContain("30fr");
  expect(split.style.margin).toBe("4px");
  expect(document.querySelector(".aq-reveal")).toHaveAttribute("aria-hidden", "true");
  expect(document.querySelector(".aq-reveal")).toHaveAttribute("data-visible", "false");
});

test("a field joins a description from outside to its own description and error", async () => {
  const props = { "aria-describedby": "hint", description: "In days", error: "Too short" };
  await render(
    <>
      <p id="hint">A hint</p>
      <DateRange label="Period" {...props} />
      <UploadQueue label="Photos" upload={async () => {}} {...props} />
      <FormSection title="Survey" {...props}>
        Fields
      </FormSection>
    </>,
  );
  await expect.element(page.getByRole("group", { name: "Period" })).toHaveAccessibleDescription("A hint In days");
  expect(document.querySelector("input[type=file]")).toHaveAccessibleDescription("A hint Too short In days");
  await expect.element(page.getByRole("group", { name: "Survey" })).toHaveAccessibleDescription("A hint In days");
});
